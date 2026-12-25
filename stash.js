// Sub-Store file script: generate a Stash-ready Mihomo config from the existing template + collection.
// Configure this Mihomo Config file with sourceType=remote and the mihomo-override.yaml URL.
// The existing node collection is read directly; no duplicate collection or file-name lookup is needed.
const template = $content ?? ($files && $files[0])
if (typeof template !== 'string' || !template.trim()) {
  throw new Error('[Stash] Missing YAML template. Set this Mihomo Config source to the remote mihomo-override.yaml template.')
}

const collectionName = String($arguments.collection || '').trim()
if (!collectionName) {
  throw new Error('[Stash] Missing collection name. Add #collection=<existing Sub-Store collection name> to the script URL.')
}

const config = ProxyUtils.yaml.safeLoad(template)
if (!config || typeof config !== 'object' || !Array.isArray(config.rules)) {
  throw new Error('[Stash] The remote template is not a YAML config with a rules array.')
}
if (!Array.isArray(config['proxy-groups']) || config['proxy-groups'].length === 0) {
  throw new Error('[Stash] The template has no proxy-groups. Check mihomo-override.yaml.')
}

// GLOBAL is a Mihomo mode selector. Keep Stash's own global mode behavior.
config['proxy-groups'] = config['proxy-groups'].filter(group => group.name !== 'GLOBAL')

// Read the user's EXISTING collection and convert its nodes to Mihomo's internal format.
const proxies = await produceArtifact({
  type: 'collection',
  name: collectionName,
  platform: 'ClashMeta',
  produceType: 'internal'
})
if (!Array.isArray(proxies) || proxies.length === 0) {
  throw new Error('[Stash] The selected collection returned no Mihomo nodes. Check its internal name and source subscriptions.')
}

// The shared override is a policy template, not a node subscription.
// Inject the existing collection's nodes into its proxies field.
config.proxies = [
  ...(Array.isArray(config.proxies) ? config.proxies : []),
  ...proxies
]

// OpenClash handles mainland bypass on the router. Stash needs domain rules
// even for domestic apps whose servers resolve to overseas addresses.
const mainlandProviders = {
  common_software: {
    behavior: 'domain',
    format: 'yaml',
    url: 'https://raw.githubusercontent.com/mcxiaochenn/clash-rules-cn/rules/common-software.yaml',
    path: './rule_set/clash-rules-cn/common-software.yaml'
  },
  domestic_non_ip: {
    behavior: 'classical',
    format: 'text',
    url: 'https://ruleset.skk.moe/Clash/non_ip/domestic.txt',
    path: './rule_set/sukka/domestic.txt'
  },
  direct_domain: {
    behavior: 'domain',
    format: 'yaml',
    url: 'https://raw.githubusercontent.com/mcxiaochenn/clash-rules-cn/rules/direct-domain.yaml',
    path: './rule_set/clash-rules-cn/direct-domain.yaml'
  }
}
const mainlandRules = []
for (const [name, provider] of Object.entries(mainlandProviders)) {
  config['rule-providers'][name] = {
    type: 'http',
    interval: 86400,
    proxy: '🎯 节点选择',
    ...provider
  }
  mainlandRules.push('RULE-SET,' + name + ',DIRECT')
}

const directIP = 'GEOIP,CN,DIRECT,no-resolve'
const resolvedIP = 'GEOIP,CN,DIRECT'
// A cached template may already contain the mainland rules.
const managedRules = new Set([directIP, resolvedIP, ...mainlandRules])
const rules = config.rules.filter(rule => !managedRules.has(rule))

const lan = rules.indexOf('GEOIP,LAN,DIRECT,no-resolve')
const globalDirect = rules.indexOf('RULE-SET,direct_non_ip,🌍 全球直连')
const broadProxy = rules.indexOf('RULE-SET,global_non_ip,🎯 节点选择')
if (lan < 0 || globalDirect <= lan || broadProxy <= globalDirect) {
  throw new Error('[Stash] Cannot find expected LAN / global direct / global proxy rule anchors. Check the shared override template.')
}

rules.splice(broadProxy, 0, resolvedIP)
rules.splice(globalDirect, 0, ...mainlandRules)
rules.splice(lan + 1, 0, directIP)
config.rules = rules

$content = ProxyUtils.yaml.safeDump(config)
