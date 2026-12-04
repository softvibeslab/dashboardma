function secretsKey(value){
  if(!String(value||'').trim())return null;
  const key=Buffer.from(String(value).trim(),'base64');
  if(key.length!==32||key.toString('base64')!==String(value).trim())throw Error('V4_SECRETS_KEY debe ser base64 de 32 bytes.');
  return key;
}
/** Resolve an explicit environment projection; never read files or scan the host. */
export function resolveV4Runtime(env = {}) {
  const owns = name => Object.prototype.hasOwnProperty.call(env, name);
  const own = (name, fallback) => owns(name) ? env[name] : fallback;
  const enabled = own('V4_INHERIT_V3', '') === 'true';
  const sources = [];
  const select = (suffix, fallback = '') => {
    const current = `V4_${suffix}`, previous = `V3_${suffix}`;
    // Presence matters: an explicit empty V4 value must never reactivate V3.
    if (owns(current)) return env[current];
    if (enabled && owns(previous)) {
      sources.push(previous);
      return env[previous];
    }
    return fallback;
  };
  return {
    usersFile: select('IDENTITY_ROLES_FILE'),
    teamDirectoryFile: own('V4_TEAM_DIRECTORY_FILE', ''),
    azureConnectionsFile: own('V4_AZURE_CONNECTIONS_FILE', ''),
    contextExtractorSocket: own('V4_CONTEXT_EXTRACTOR_SOCKET', ''),
    contextUrlDeniedHosts: own('V4_CONTEXT_URL_DENIED_HOSTS', '').split(',').map(h=>h.trim()).filter(Boolean),
    // Allowlist de administración (E2): `tid:oid` de SSO o id de identidad V4, separados por coma.
    adminAllowlist: own('V4_ADMIN_ALLOWLIST', '').split(',').map(v=>v.trim()).filter(Boolean),
    // Lectores de la organización (ADR-014): tenant corporativo y dominios de correo; sin ellos, solo identidades V4.
    orgAccess: {tenantId: own('V4_ORG_TENANT_ID', '').trim(), domains: own('V4_ORG_EMAIL_DOMAINS', '').split(',').map(d=>d.trim().toLowerCase().replace(/^@/,'')).filter(Boolean)},
    // Llave de cifrado de tokens Azure (ADR-015): base64 de 32 bytes; vacía = función apagada; mal formada = error de configuración.
    secretsKey: secretsKey(own('V4_SECRETS_KEY', '')),
    authMode: own('V4_AUTH_MODE', 'sso'),
    sessionSecret: own('SESSION_SECRET', ''),
    publicOrigin: select('PUBLIC_ORIGIN'),
    dataDir: own('V4_DATA_DIR', undefined),
    basePath: own('V4_BASE_PATH', '/dashboard/onboarding-v4'),
    host: own('V4_LISTEN_HOST', '127.0.0.1'),
    port: Number(own('V4_PORT', 4194)),
    azureEnv: {
      V2_AZURE_PAT: select('AZURE_PAT'),
      V2_AZURE_IMPORT_POLICY: select('AZURE_IMPORT_POLICY', 'ids'),
      V2_AZURE_ALLOWED_IDS: select('AZURE_ALLOWED_IDS'),
      V2_AZURE_ALLOWED_PROJECT: select('AZURE_ALLOWED_PROJECT')
    },
    documentary: {
      model: select('HERMES_MODEL'),
      socketPath: select('HERMES_BROKER_SOCKET'),
      key: select('HERMES_BROKER_KEY'),
      approved: select('HERMES_AUTHORIZED') === 'true'
    },
    chat: {enabled: own('V4_HERMES_PROFILE_ENABLED','') === 'true',socketPath: own('V4_HERMES_PROFILE_SOCKET',''),key: own('V4_HERMES_PROFILE_KEY',''),catalogFile: own('V4_KNOWLEDGE_CATALOG_FILE','')},
    inheritance: {enabled, sources}
  };
}
