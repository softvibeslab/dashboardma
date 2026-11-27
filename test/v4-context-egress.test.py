import importlib.util
import pathlib
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[1] / 'scripts/v4-context-egress.py'
if SCRIPT.exists():
    spec = importlib.util.spec_from_file_location('v4_egress', SCRIPT)
    egress = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(egress)
else:
    class Missing:
        @staticmethod
        def rules_for(_family, _kind): return []
    egress = Missing()

class PolicyTests(unittest.TestCase):
    def test_outbound_allows_existing_then_only_public_http(self):
        rules = egress.rules_for(4, 'outbound')
        self.assertTrue(rules, 'Container egress policy must exist')
        self.assertEqual(rules[0], ['-m','conntrack','--ctstate','ESTABLISHED,RELATED','-j','RETURN'])
        self.assertIn(['-d','169.254.0.0/16','-j','REJECT'], rules)
        self.assertIn(['-d','10.0.0.0/8','-j','REJECT'], rules)
        self.assertIn(['-d','224.0.0.0/4','-j','REJECT'], rules)
        self.assertEqual(rules[-2], ['-p','tcp','-m','multiport','--dports','80,443','-j','RETURN'])
        self.assertEqual(rules[-1], ['-j','REJECT'])
    def test_ipv6_denies_transition_and_non_global_addresses(self):
        rules = egress.rules_for(6, 'outbound')
        self.assertIn(['!','-d','2000::/3','-j','REJECT'], rules)
        for subnet in ['2001::/23','2001:db8::/32','2002::/16','3fff::/20']:
            self.assertIn(['-d',subnet,'-j','REJECT'], rules)
    def test_ipv6_neighbor_discovery_allows_only_ns_na_with_hop_limit_255(self):
        for kind in ('outbound','input'):
            rules = egress.rules_for(6, kind)
            expected = [['-p','ipv6-icmp','-m','icmp6','--icmpv6-type',t,'-m','hl','--hl-eq','255','-j','RETURN'] for t in ('135','136')]
            self.assertEqual(rules[1:3],expected,'Kernel neighbor discovery must precede local-address rejection')
            actual = [rule for rule in rules if 'ipv6-icmp' in rule]
            self.assertEqual(actual,expected,'No echo, router advertisements, or other ICMPv6 exception')
            self.assertEqual(rules[-1],['-j','REJECT'])
        self.assertFalse(any('ipv6-icmp' in rule for rule in egress.rules_for(4,'outbound')))

    def test_host_control_rejects_new_connections(self):
        self.assertEqual(egress.rules_for(4, 'input'), [['-m','conntrack','--ctstate','ESTABLISHED,RELATED','-j','RETURN'],['-j','REJECT']])


import copy
import tempfile
from types import SimpleNamespace

class FakeFirewall:
    def __init__(self):
        self.tables = {f:{'DOCKER-USER':[['-j','DTRACK-ACCESS']],'INPUT':[['-p','tcp','--dport','22','-j','ACCEPT']],'DTRACK-ACCESS':[['-j','RETURN']]} for f in (4,6)}
        self.mutations = []
        self.fail_once = None
    def __call__(self,args,allowed=(0,)):
        family = 4 if args[0]=='iptables' else 6
        self_check = args[1:3]
        assert self_check == ['-w','10']
        op = args[3];chain = args[4] if len(args)>4 else None
        table = self.tables[family];stdout='';code=0
        if self.fail_once == (family,op,chain):
            self.fail_once=None
            raise RuntimeError('Synthetic firewall failure')
        if op=='-S':
            if chain and chain not in table:code=1
            else:
                names=[chain] if chain else list(table)
                stdout='\n'.join('-N '+n+'\n'+'\n'.join('-A '+n+' '+' '.join(rule) for rule in table[n]) for n in names)
        elif op=='-C':code=0 if chain in table and args[5:] in table[chain] else 1
        else:
            self.mutations.append(args[:])
            if op=='-N':table[chain]=[]
            elif op=='-A':table[chain].append(args[5:])
            elif op=='-I':table[chain].insert(int(args[5])-1,args[6:])
            elif op=='-D':table[chain].remove(args[5:])
            elif op=='-F':table[chain]=[]
            elif op=='-X':del table[chain]
            else:raise AssertionError(op)
        if code not in allowed:raise RuntimeError('Synthetic command failure')
        return SimpleNamespace(returncode=code,stdout=stdout,stderr='')

class LifecycleTests(unittest.TestCase):
    def setUp(self):
        self.directory=tempfile.TemporaryDirectory();self.addCleanup(self.directory.cleanup)
        self.file=pathlib.Path(self.directory.name)/'receipt.json'
        self.fake=FakeFirewall();self.api=egress.Firewall(self.fake)
        self.receipt={'schema':egress.SCHEMA,'containerName':'synthetic-v4','containerId':'a'*64,'policyHash':egress.policy_hash(),'addresses':{'4':['10.0.1.21'],'6':['fde1:53a7:c8b1::15']}}
        self.before=copy.deepcopy(self.fake.tables)
    def test_apply_is_idempotent_and_remove_restores_only_own_rules(self):
        self.api.apply(self.receipt,self.file)
        changed=len(self.fake.mutations)
        self.api.apply(self.receipt,self.file)
        self.assertEqual(len(self.fake.mutations),changed)
        for f in (4,6):
            self.assertEqual(self.fake.tables[f]['DOCKER-USER'][-1],['-j','DTRACK-ACCESS'])
            self.assertEqual(self.fake.tables[f]['INPUT'][-1],self.before[f]['INPUT'][0])
        self.api.remove(egress.read_receipt(self.file),self.file)
        self.assertEqual(self.fake.tables,self.before)
        self.assertFalse(self.file.exists())
    def test_new_container_address_replaces_only_prior_owned_hooks(self):
        self.api.apply(self.receipt,self.file)
        changed={**self.receipt,'containerId':'b'*64,'addresses':{'4':['10.0.1.42'],'6':[]}}
        self.api.apply(changed,self.file)
        self.assertEqual(self.fake.tables[6],self.before[6])
        rules=self.fake.tables[4]['DOCKER-USER']
        self.assertFalse(any('10.0.1.21/32' in rule for rule in rules))
        self.assertTrue(any('10.0.1.42/32' in rule for rule in rules))
        self.assertEqual(egress.read_receipt(self.file),changed)
    def test_missing_docker_chain_fails_before_any_mutation(self):
        del self.fake.tables[6]['DOCKER-USER']
        with self.assertRaisesRegex(RuntimeError,'required existing chain'):self.api.apply(self.receipt,self.file)
        self.assertEqual(self.fake.mutations,[])
    def test_partial_family_failure_removes_only_new_own_rules(self):
        self.fake.fail_once=(6,'-I','DOCKER-USER')
        with self.assertRaisesRegex(RuntimeError,'Synthetic firewall failure'):self.api.apply(self.receipt,self.file)
        self.assertEqual(self.fake.tables,self.before)
        self.assertFalse(self.file.exists())
    def test_tampered_owned_chain_is_never_flushed(self):
        self.api.apply(self.receipt,self.file)
        chain=egress.chain_name('synthetic-v4','outbound')
        self.fake.tables[4][chain].insert(0,['-j','ACCEPT'])
        before=copy.deepcopy(self.fake.tables)
        with self.assertRaisesRegex(RuntimeError,'unexpected rules'):self.api.remove(self.receipt,self.file)
        self.assertEqual(self.fake.tables,before)
    def test_forged_receipt_cannot_target_other_chains_or_arguments(self):
        for changed in [{'containerName':'INPUT;whoami'},{'policyHash':'0'*64},{'addresses':{'4':['10.0.1.21 -j ACCEPT'],'6':[]}}]:
            with self.assertRaises(ValueError):egress.validate_receipt({**self.receipt,**changed})
        self.assertEqual(self.fake.mutations,[])

if __name__ == '__main__': unittest.main()
