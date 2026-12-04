#!/usr/bin/env python3
"""Source-scoped Docker egress policy for V4; never flushes shared host chains."""
import argparse
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import tempfile

SCHEMA = 'onboarding.v4.context-egress.v1'
RECEIPTS = Path('/var/lib/dashboardma-v4-egress')
NAME = re.compile(r'^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$')
IPV4_DENIED = ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8',
    '169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24',
    '192.88.99.0/24','192.168.0.0/16','198.18.0.0/15','198.51.100.0/24',
    '203.0.113.0/24','224.0.0.0/4','240.0.0.0/4']
IPV6_DENIED = ['2001::/23','2001:db8::/32','2002::/16','3fff::/20']


def rules_for(family, kind):
    if family not in (4, 6) or kind not in ('outbound', 'input'):
        raise ValueError('Invalid policy family or chain')
    rules = [['-m','conntrack','--ctstate','ESTABLISHED,RELATED','-j','RETURN']]
    # Docker IPv6 still needs kernel neighbor discovery to reach its gateway.
    # Hop limit 255 confines this exception to the directly connected link.
    if family == 6:
        rules += [['-p','ipv6-icmp','-m','icmp6','--icmpv6-type',message_type,'-m','hl','--hl-eq','255','-j','RETURN'] for message_type in ('135','136')]
    if kind == 'outbound':
        if family == 6:
            rules.append(['!','-d','2000::/3','-j','REJECT'])
        rules += [['-d', subnet, '-j', 'REJECT'] for subnet in (IPV4_DENIED if family == 4 else IPV6_DENIED)]
        rules.append(['-p','tcp','-m','multiport','--dports','80,443','-j','RETURN'])
    rules.append(['-j','REJECT'])
    return rules


def policy_hash():
    value = {str(f): {k: rules_for(f, k) for k in ('outbound','input')} for f in (4, 6)}
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def owner_hash(name):
    if not NAME.fullmatch(name):
        raise ValueError('Invalid container name')
    return hashlib.sha256(name.encode()).hexdigest()[:10]


def chain_name(name, kind):
    return 'V4CX_' + owner_hash(name) + '_' + policy_hash()[:6] + ('_O' if kind == 'outbound' else '_I')


def default_receipt(name):
    return RECEIPTS / (owner_hash(name) + '.json')


def run(args, allowed=(0,)):
    result = subprocess.run(args, capture_output=True, text=True, timeout=30)
    if result.returncode not in allowed:
        raise RuntimeError('Command failed: ' + shlex.join(args) + '\n' + result.stderr.strip()[:1000])
    return result


def inspect_container(container, runner=run):
    if not NAME.fullmatch(container):
        raise ValueError('Use an exact Docker container name or ID')
    template = '{"id":{{json .Id}},"name":{{json .Name}},"running":{{json .State.Running}},"networks":{{json .NetworkSettings.Networks}}}'
    data = json.loads(runner(['docker','inspect','--format',template,container]).stdout)
    name = data['name'].lstrip('/')
    owner_hash(name)
    if not data.get('running') or not re.fullmatch(r'[a-f0-9]{64}', data.get('id', '')):
        raise ValueError('Container must be running with a verifiable identity')
    addresses = {4: set(), 6: set()}
    for network in data.get('networks', {}).values():
        for field in ('IPAddress','GlobalIPv6Address'):
            if network.get(field):
                address = ipaddress.ip_address(network[field])
                if address.is_loopback or address.is_unspecified or address.is_multicast:
                    raise ValueError('Unexpected Docker source address')
                addresses[address.version].add(str(address))
    if not any(addresses.values()):
        raise ValueError('Container has no isolated Docker network addresses')
    return {'schema':SCHEMA,'containerName':name,'containerId':data['id'],'policyHash':policy_hash(),
            'addresses':{str(f):sorted(addresses[f]) for f in (4,6)}}


def validate_receipt(value):
    if not isinstance(value, dict) or set(value) != {'schema','containerName','containerId','policyHash','addresses'}:
        raise ValueError('Invalid egress receipt')
    owner_hash(value['containerName'])
    if value['schema'] != SCHEMA or value['policyHash'] != policy_hash() or not re.fullmatch(r'[a-f0-9]{64}',value['containerId']):
        raise ValueError('Receipt identity or policy version does not match this script')
    if set(value['addresses']) != {'4','6'}:
        raise ValueError('Invalid receipt address families')
    for family, values in value['addresses'].items():
        if not isinstance(values,list) or len(values)>50 or len(values)!=len(set(values)):
            raise ValueError('Invalid receipt addresses')
        for address_text in values:
            address = ipaddress.ip_address(address_text)
            if address.version != int(family) or str(address) != address_text:
                raise ValueError('Invalid receipt address')
    return value


def read_receipt(file):
    if file.is_symlink():
        raise ValueError('Receipt must not be a symbolic link')
    if not file.exists():
        return None
    if not file.is_file() or file.stat().st_size > 16384:
        raise ValueError('Invalid receipt file')
    return validate_receipt(json.loads(file.read_text()))


def write_receipt(file, value):
    if file.is_symlink():
        raise ValueError('Receipt must not be a symbolic link')
    file.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, temporary = tempfile.mkstemp(prefix=file.name+'.', suffix='.pending', dir=file.parent)
    try:
        os.fchmod(fd,0o600)
        with os.fdopen(fd,'w') as stream:
            json.dump(value,stream,indent=2)
            stream.write('\n');stream.flush();os.fsync(stream.fileno())
        os.replace(temporary,file)
    finally:
        Path(temporary).unlink(missing_ok=True)


class Firewall:
    def __init__(self, runner=run):
        self.runner = runner

    def command(self, family, args, allowed=(0,)):
        return self.runner(['iptables' if family==4 else 'ip6tables','-w','10',*args],allowed)

    def exists(self, family, chain):
        return self.command(family,['-S',chain],(0,1)).returncode == 0

    def matches(self, family, chain, rule):
        return self.command(family,['-C',chain,*rule],(0,1)).returncode == 0

    def verify_chain(self, family, name, kind):
        chain = chain_name(name,kind)
        result = self.command(family,['-S',chain])
        count = sum(line.startswith('-A '+chain+' ') for line in result.stdout.splitlines())
        desired = rules_for(family,kind)
        if count != len(desired) or not all(self.matches(family,chain,rule) for rule in desired):
            raise RuntimeError('Owned chain has unexpected rules; refusing to alter it: '+chain)

    def hook(self, name, address, kind):
        ip = ipaddress.ip_address(address)
        return ['-s',str(ip)+'/'+str(ip.max_prefixlen),'-m','comment','--comment',
                'v4-context:'+owner_hash(name),'-j',chain_name(name,kind)]

    def delete_hook(self, family, name, address, kind):
        parent = 'DOCKER-USER' if kind=='outbound' else 'INPUT'
        if self.exists(family,parent):
            hook = self.hook(name,address,kind)
            while self.matches(family,parent,hook):
                self.command(family,['-D',parent,*hook])

    def delete_chain(self, family, name, kind):
        chain = chain_name(name,kind)
        if self.exists(family,chain):
            self.verify_chain(family,name,kind)
            all_rules = self.command(family,['-S']).stdout.splitlines()
            if any(any(tokens[index] in ('-j','-g') and tokens[index+1] == chain for index in range(len(tokens)-1)) for tokens in (shlex.split(line) for line in all_rules)):
                raise RuntimeError('Owned chain still has a reference; refusing to flush: '+chain)
            self.command(family,['-F',chain])
            self.command(family,['-X',chain])

    def apply(self, current, file):
        validate_receipt(current)
        previous = read_receipt(file)
        name = current['containerName']
        if previous and previous['containerName'] != name:
            raise ValueError('Receipt belongs to another container')
        # Check both families and all existing owned chains before changing any rule.
        for family in (4,6):
            if current['addresses'][str(family)]:
                for parent in ('DOCKER-USER','INPUT'):
                    if not self.exists(family,parent):
                        raise RuntimeError(f'{family}: required existing chain {parent} is absent')
                for kind in ('outbound','input'):
                    if self.exists(family,chain_name(name,kind)):
                        self.verify_chain(family,name,kind)
        created, inserted = [], []
        try:
            for family in (4,6):
                addresses = current['addresses'][str(family)]
                if not addresses: continue
                for kind in ('outbound','input'):
                    chain = chain_name(name,kind)
                    if not self.exists(family,chain):
                        self.command(family,['-N',chain]);created.append((family,chain))
                        for rule in rules_for(family,kind):
                            self.command(family,['-A',chain,*rule])
                    parent = 'DOCKER-USER' if kind=='outbound' else 'INPUT'
                    for address in addresses:
                        hook = self.hook(name,address,kind)
                        if not self.matches(family,parent,hook):
                            self.command(family,['-I',parent,'1',*hook]);inserted.append((family,parent,hook))
            # Record the union first, so an interrupted cleanup remains safely removable.
            union = {**current,'addresses':{str(f):sorted(set(current['addresses'][str(f)])|set((previous or current)['addresses'][str(f)])) for f in (4,6)}}
            write_receipt(file,union)
        except Exception:
            for family,parent,hook in reversed(inserted):
                self.command(family,['-D',parent,*hook])
            for family,chain in reversed(created):
                self.command(family,['-F',chain]);self.command(family,['-X',chain])
            raise
        if previous:
            for family in (4,6):
                for address in set(previous['addresses'][str(family)])-set(current['addresses'][str(family)]):
                    for kind in ('outbound','input'):self.delete_hook(family,name,address,kind)
                if not current['addresses'][str(family)]:
                    for kind in ('outbound','input'):self.delete_chain(family,name,kind)
        write_receipt(file,current)
        return current

    def remove(self, receipt, file):
        validate_receipt(receipt)
        name = receipt['containerName']
        # Refuse a tampered owned chain before removing any protection.
        for family in (4,6):
            for kind in ('outbound','input'):
                if self.exists(family,chain_name(name,kind)):self.verify_chain(family,name,kind)
        for family in (4,6):
            for address in receipt['addresses'][str(family)]:
                for kind in ('outbound','input'):self.delete_hook(family,name,address,kind)
            for kind in ('outbound','input'):self.delete_chain(family,name,kind)
        file.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=('apply','remove'))
    parser.add_argument('target',help='Exact Docker container name, or receipt JSON path for remove')
    parser.add_argument('--receipt',type=Path,help='Private receipt path; default /var/lib/dashboardma-v4-egress/<name hash>.json')
    parser.add_argument('--dry-run',action='store_true',help='Read identity/receipt and print policy without changing firewall or files')
    args = parser.parse_args()
    os.umask(0o077)
    if args.action == 'apply':
        value = inspect_container(args.target)
        file = args.receipt or default_receipt(value['containerName'])
    else:
        file = args.receipt or (Path(args.target) if '/' in args.target or args.target.endswith('.json') else default_receipt(args.target))
        value = read_receipt(file)
        if value is None:
            print(json.dumps({'removed':True,'alreadyAbsent':True,'receipt':str(file)}));return
    if args.dry_run:
        print(json.dumps({'receipt':str(file),'identity':value,'rules':{str(f):{k:rules_for(f,k) for k in ('outbound','input')} for f in (4,6)}},indent=2));return
    if os.geteuid()!=0:raise PermissionError('Run firewall mutations as root')
    if args.action=='apply':Firewall().apply(value,file)
    else:Firewall().remove(value,file)
    print(json.dumps({('applied' if args.action=='apply' else 'removed'):True,'receipt':str(file),'containerName':value['containerName'],'containerId':value['containerId'],'addresses':value['addresses'],'policyHash':value['policyHash']}))


if __name__=='__main__':
    try:main()
    except (ValueError,RuntimeError,PermissionError,OSError,subprocess.SubprocessError) as error:
        raise SystemExit(str(error))
