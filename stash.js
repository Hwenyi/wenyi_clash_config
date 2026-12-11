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

// Reproduce the mainland-IP bypass normally provided by the OpenClash plugin.
// Keep explicit application/domain policies ahead of the resolved-IP fallback.
const directIP = 'GEOIP,CN,DIRECT,no-resolve'
const resolvedIP = 'GEOIP,CN,DIRECT'
const rules = config.rules.filter(rule => rule !== directIP && rule !== resolvedIP)

const lan = rules.indexOf('GEOIP,LAN,DIRECT,no-resolve')
const broadProxy = rules.indexOf('RULE-SET,global_non_ip,🎯 节点选择')
if (lan < 0 || broadProxy <= lan) {
  throw new Error('[Stash] Cannot find expected LAN / global proxy rule anchors. Check the shared override template.')
}

rules.splice(broadProxy, 0, resolvedIP)
rules.splice(lan + 1, 0, directIP)
config.rules = rules

$content = ProxyUtils.yaml.safeDump(config)
