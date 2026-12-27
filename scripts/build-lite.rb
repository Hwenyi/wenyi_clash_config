# frozen_string_literal: true

require 'yaml'

Dir.chdir(File.expand_path('..', __dir__))
source = File.read('mihomo-override.yaml')
template = YAML.safe_load(source, aliases: true)
groups = template.fetch('proxy-groups')

# The full template must also work on its own. Check that its catch-all
# excludes exactly the standalone region and Oracle name filters.
groups_by_name = groups.to_h { |group| [group.fetch('name'), group] }
other = groups_by_name.fetch('🌐 其他')
region_filters = groups_by_name.fetch('🌐 手动切换').fetch('proxies').map { |name| groups_by_name.dig(name, 'filter') }.compact
expected_exclusion = '(?i)' + region_filters.map { |filter| filter.delete_prefix('(?i)') }.join('|')
abort 'Update the 其他 exclude-filter to match the region and Oracle filters' unless other.fetch('exclude-filter') == expected_exclusion

# Keep the main template's routing order and target groups. Each entry below
# replaces a provider in place, so renaming a group needs only one edit.
suffixes = {
  private_domain: %w[localhost local lan home.arpa home router localhost.localdomain router.asus.com tplogin.cn tplinkwifi.net miwifi.com pi.hole],
  anthropic: %w[ant.dev anthropic.team claude.new],
  openai: %w[
    openai.com chatgpt.com chat.com oaiusercontent.com oaistatic.com
    sora.com ai.com chatgpt.livekit.cloud openaicom.imgix.net openaiapi-site.azureedge.net openai-api.arkoselabs.com
    chat.openai.com.cdn.cloudflare.net
  ],
  copilot: %w[copilot.microsoft.com copilot.cloud.microsoft sydney.bing.com edgeservices.bing.com githubcopilot.com],
  github: %w[
    github.com github.io github.dev github.blog github.community githubapp.com
    githubassets.com githubusercontent.com githubstatus.com githubpreview.dev
    ghcr.io git.io dependabot.com github-cloud.s3.amazonaws.com
  ],
  homebrew: %w[brew.sh homebrew.bintray.com],
  ai_domain: %w[
    perplexity.ai poe.com x.ai grok.com mistral.ai huggingface.co huggingface.space
    replicate.com cohere.com cursor.com cursor.sh cursorapi.com windsurf.com
    codeium.com openrouter.ai deepmind.google midjourney.com character.ai
  ],
  telegram: %w[
    t.me telegram.org telegram.me telegram.dog telegram.space telegramdownload.com
    telegra.ph telesco.pe tdesktop.com tg.dev tx.me cdn-telegram.org
  ],
  apple_cdn_domainset: %w[
    mzstatic.com cdn-apple.com appldnld.apple.com swcdn.apple.com
    mesu.apple.com swdownload.apple.com iosapps.itunes.apple.com
  ],
  apple_cn_non_ip: %w[apple.cn apple.com.cn cn.apple.com cn.ls.apple.com cn-ssl.ls.apple.com gs-loc-cn.apple.com],
  icloud_domain: %w[icloud.com.cn icloud.com icloud-content.com icloud.net icloud.cn],
  microsoft_cdn_non_ip: %w[
    windowsupdate.com officecdn.microsoft.com dl.delivery.mp.microsoft.com
    download.microsoft.com b.c2r.ts.cdn.office.net f.c2r.ts.cdn.office.net
    res.cdn.office.net res-1.cdn.office.net res-2.cdn.office.net
  ],
  apple_services: %w[apple.com apple.co apple.news itunes.com appstore.com me.com apple-dns.net aaplimg.com],
  microsoft_non_ip: %w[
    microsoft.com microsoftonline.com microsoft.net microsoft365.com office.com
    office.net office365.com live.com live.net outlook.com onedrive.com
    windows.net windows.com azure.com aka.ms 1drv.ms skype.com
  ],
  stream_non_ip: %w[
    youtube.com youtu.be youtube-nocookie.com googlevideo.com ytimg.com
    youtubei.googleapis.com youtube.googleapis.com youtubekids.com
    netflix.com netflix.net nflxvideo.net nflximg.net nflximg.com nflxso.net nflxext.com
    disneyplus.com disney-plus.net dssott.com bamgrid.com hulu.com huluim.com
    max.com hbomax.com primevideo.com amazonvideo.com aiv-cdn.net
    spotify.com scdn.co spotifycdn.com spotifycdn.net twitch.tv twitchcdn.net
    ttvnw.net jtvnw.net tiktok.com tiktokv.com tiktokcdn.com byteoversea.com
    crunchyroll.com dmm.com abema.tv
  ],
  game: %w[
    steampowered.com steamcommunity.com steamstatic.com steamcontent.com
    steamserver.net steamgames.com steam-chat.com valve.net epicgames.com
    unrealengine.com gog.com gog-statics.com ea.com origin.com battle.net
    blizzard.com riotgames.com playstation.com playstation.net nintendo.com
    nintendo.net xbox.com xboxlive.com ubisoft.com
  ],
  download_domainset: %w[
    docker.io docker.com dockerusercontent.com gcr.io k8s.io npmjs.org
    pypi.org pythonhosted.org crates.io rustup.rs nodejs.org debian.org
    archive.ubuntu.com releases.ubuntu.com download.jetbrains.com
  ],
  direct_non_ip: %w[doi.org acm.org oup.com ieee.org springer.com nature.com springernature.com]
}

networks = {
  lan_reserved_ip: %w[
    0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16
    172.16.0.0/12 192.168.0.0/16 192.0.0.0/24 192.0.2.0/24 198.18.0.0/15
    198.51.100.0/24 203.0.113.0/24 224.0.0.0/3 ::/127 fc00::/7 fe80::/10 ff00::/8
  ],
  telegram: %w[
    149.154.160.0/20 91.108.4.0/22 91.108.8.0/22 91.108.12.0/22 91.108.16.0/22
    91.108.20.0/22 91.108.56.0/22 2001:67c:4e8::/48 2001:b28:f23c::/47
    2001:b28:f23f::/48 2a0a:f280::/29
  ]
}

# Read local lists directly so an offline build tracks edits to this checkout.
local_lists = %i[claude gemini_extra longbridge remote_control]
rules = []
template.fetch('rules').each do |rule|
  next if rule.start_with?('IP-ASN,', 'GEOIP,', 'GEOSITE,')

  unless rule.start_with?('RULE-SET,')
    rules << rule
    next
  end

  _, name, policy = rule.split(',')
  key = name.to_sym
  if local_lists.include?(key)
    file = File.basename(template.fetch('rule-providers').fetch(name).fetch('path'))
    File.foreach(File.join('rules', file)) do |line|
      entry = line.strip
      next if entry.empty? || entry.start_with?('#')
      abort "Unsupported rule in #{file}: #{entry}" unless entry.match?(/\ADOMAIN(?:-SUFFIX|-KEYWORD)?,[^,]+\z/)

      rules << "#{entry},#{policy}"
    end
  end
  suffixes.fetch(key, []).each { |domain| rules << "DOMAIN-SUFFIX,#{domain},#{policy}" }
  networks.fetch(key, []).each do |cidr|
    type = cidr.include?(':') ? 'IP-CIDR6' : 'IP-CIDR'
    rules << "#{type},#{cidr},#{policy},no-resolve"
  end
end

rules.uniq!
names = groups.map { |group| group.fetch('name') }
targets = rules.map { |rule| rule.delete_suffix(',no-resolve').split(',').last }
references = groups.flat_map { |group| group.fetch('proxies', []) }
unknown = (targets + references).uniq - names - %w[DIRECT REJECT]
abort "Unknown policies: #{unknown.join(', ')}" unless unknown.empty?
abort 'Missing final MATCH' unless rules.last.start_with?('MATCH,')
abort 'External rule dependency' if rules.any? { |rule| rule.match?(/\b(RULE-SET|IP-ASN|GEOIP|GEOSITE),/) }
# GLOBAL is selected by Mihomo itself in global mode.
missing = names - targets - references - ['GLOBAL']
abort "Unreferenced groups: #{missing.join(', ')}" unless missing.empty?

lite = template.slice('profile', 'proxy-groups').merge('rules' => rules)
output = "# Generated by scripts/build-lite.rb from mihomo-override.yaml.\n" + YAML.dump(lite, line_width: -1)
abort 'YAML round-trip failed' unless YAML.safe_load(output) == lite
File.write('mihomo-lite.yaml', output)
puts "#{groups.size} groups, #{rules.size} rules, #{output.bytesize} bytes"
