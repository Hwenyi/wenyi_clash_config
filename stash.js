// Sub-Store file script for the Stash-specific Mihomo config.
// Attach this to a Mihomo Config file AFTER its source and override are configured.
// The current generated config is passed in $content / $files; no produceArtifact lookup is needed.
const input = $content ?? ($files && $files[0])
if (typeof input !== 'string' || !input.trim()) {
  throw new Error('[Stash] No input config. Create a Mihomo Config file with its source and override first.')
}

const config = ProxyUtils.yaml.safeLoad(input)
if (!config || typeof config !== 'object' || !Array.isArray(config.rules)) {
  throw new Error('[Stash] Input is not a generated Mihomo config with a rules array.')
}
if (!Array.isArray(config.proxies) || config.proxies.length === 0) {
  throw new Error('[Stash] No proxies found. Check the Mihomo Config source and Add Proxies operation.')
}
if (!Array.isArray(config['proxy-groups']) || config['proxy-groups'].length === 0) {
  throw new Error('[Stash] No proxy-groups found. Check that the override template was applied.')
}

// Reproduce the mainland-IP bypass normally provided by the OpenClash plugin.
// Put both rules immediately after LAN rules, before app/domain policies.
const directIP = 'GEOIP,CN,DIRECT,no-resolve'
const directResolvedIP = 'GEOIP,CN,DIRECT'
const rules = config.rules.filter(rule => rule !== directIP && rule !== directResolvedIP)
const lan = rules.indexOf('GEOIP,LAN,DIRECT,no-resolve')
if (lan < 0) {
  throw new Error('[Stash] Cannot find the LAN rule anchor; check the selected override template.')
}
rules.splice(lan + 1, 0, directIP, directResolvedIP)
config.rules = rules

// Keep Stash's own DNS, Fake-IP and mode defaults untouched.
$content = ProxyUtils.yaml.safeDump(config)
