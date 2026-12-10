// Sub-Store file script: derive Stash from an existing generated Mihomo file.
// Script URL argument: #base=<Sub-Store file name (not the URL or display name)>
const base = String($arguments.base || '').trim()
if (!base) throw new Error('[Stash] Missing #base=<existing Sub-Store file name>')
const source = await produceArtifact({ type: 'file', name: base })
const config = ProxyUtils.yaml.safeLoad(source)
if (!config || !Array.isArray(config.rules) || !Array.isArray(config['proxy-groups'])) {
  throw new Error('[Stash] Base must be a complete Clash/Mihomo configuration')
}
if (!Array.isArray(config.proxies) || !config.proxies.length) {
  throw new Error('[Stash] Base has no nodes; check Add Proxies in the existing file')
}

// Keep all existing business policies. Restore the mainland IP bypass that
// OpenClash provides outside of its core, without loading another IP ruleset.
const bareIP = 'GEOIP,CN,DIRECT,no-resolve'
const resolvedIP = 'GEOIP,CN,DIRECT'
const rules = config.rules.filter(rule => rule !== bareIP && rule !== resolvedIP)
const lan = rules.indexOf('GEOIP,LAN,DIRECT,no-resolve')
const broad = rules.indexOf('RULE-SET,non_china_tld,🎯 节点选择')
const match = rules.findIndex(rule => /^MATCH,/.test(rule))
if (lan < 0 || broad <= lan || match <= broad) {
  throw new Error('[Stash] Shared routing order changed; review mainland bypass anchors')
}
rules.splice(broad, 0, resolvedIP)
rules.splice(lan + 1, 0, bareIP)
config.rules = rules

// Stash uses Fake IP by default. Use mainland resolvers for actual DNS
// lookups on direct connections; keep the rest of its defaults.
config.dns = { ...(config.dns || {}), nameserver: ['223.5.5.5', '119.29.29.29'] }
config.mode = 'rule'
$content = ProxyUtils.yaml.dump(config)
