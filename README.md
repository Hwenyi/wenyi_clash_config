# wenyi_clash_config

个人 Mihomo / OpenClash 分流配置，使用 **Sub-Store 组合订阅 + 纯分流覆写模板** 生成最终配置。

## 文件

- `mihomo-override.yaml`：包含 `profile.store-selected`、`proxy-groups`、`rule-providers`、`rules` 的分流覆写模板，不是独立节点订阅。
- `rules/claude.list`：Claude 专属域名补充及旧订阅兼容规则。
- `rules/gemini-extra.list`：补充 Gemini、AI Studio、NotebookLM、Jules、Antigravity、Cloud Code 等 Google AI 端点。
- `rules/longbridge.list`：长桥桌面端、官方服务、HTTP API、行情与交易 WebSocket 域名。
- `rules/remote-control.list`：Parsec、RustDesk、网易 UU 远程的服务域名规则；已知 P2P / 信令端口规则在主配置中。

## OpenClash 精简版（Lite）

在 Sub-Store「文件」中新建 `openclash-lite`，类型选 Mihomo 配置，来源选现有组合订阅（如 `whole`），启用「添加节点」。文件操作使用下面的远程 YAML 覆写，预览后把最终文件链接交给 OpenClash。

```text
https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/mihomo-lite.yaml#noCache
```

- 精简版继承主模板的策略组、地区筛选、手动选择和测速地址。自动测速间隔 900 秒、容差 100 ms，按需测速。
- 沿用主模板的业务优先级，内嵌仓库中 Claude、Gemini、长桥和远程控制清单，以及精选域名和 IP 段。IP 归属、进程和长尾域名的匹配覆盖会减少。未命中流量进入「漏网之鱼」，建议保留其默认的「节点选择」。改为直连时，通用海外站点也可能直连。
- 国内绕过沿用 OpenClash 设置。精简模板自身无需远程规则集、ASN 或 GeoIP/GeoSite 数据库。插件仍可能注入大陆域名表、路由表和 DNS 规则。断网冷启动还需本地内核、最终含节点配置及插件所需资源。
- Stash 继续使用完整版模板配合 `stash.js`。

### 维护精简版

修改主模板、四份自定义清单或 `scripts/build-lite.rb` 中的精选映射后，运行 `ruby scripts/build-lite.rb`（仅需 Ruby 标准库），审阅并一起提交生成的 `mihomo-lite.yaml`。生成过程离线运行。新增业务规则集时，在脚本里按主模板的 provider 名选择要保留的域名、网段或本地清单。第三方规则更新由维护者筛选后重新生成。

## 配置边界：只管分流，不接管运行环境

本模板只包含四个顶层区块：

- `profile.store-selected`：持久化策略组选择，重启后保留用户手动选择。
- `proxy-groups`：策略组。
- `rule-providers`：远程域名 / IP 规则集。
- `rules`：规则匹配顺序和策略组指向。

模板不包含也不覆盖以下配置：

- `dns`、Fake-IP、Fake-IP Filter、nameserver、fallback、nameserver-policy。
- DNS 劫持、DNS 分流、DNS 上游、Hosts。
- `tun`、`sniffer`、端口监听、mixed-port、allow-lan。
- `mode`、`log-level`、IPv6、Fake-IP 持久化（`profile.store-fake-ip`）。
- QUIC、TCP 并发、指纹、进程匹配等运行参数。

除 `profile.store-selected` 仅用于保存策略组选择外，其余运行环境功能全部交给 OpenClash 自身设置和 Meta 内核管理。本模板不会写入第二套 DNS / Fake-IP / 嗅探配置，避免与 OpenClash 的插件设置重复或互相覆盖。

## Sub-Store 使用流程

1. 在 Sub-Store 中准备一个源订阅或组合订阅，包含所需的机场节点和自建甲骨文节点。
2. 在 3X-UI 中为自建甲骨文节点统一使用 `Oracle-` 名称前缀。刷新 Sub-Store 上游订阅后，确认最终 YAML 的 `proxies[].name` 保留该前缀。
3. 在 Sub-Store 的「文件」中创建 Mihomo 配置，**Source 选择包含机场和甲骨文节点的 Collection，并启用 `Add Proxies`（添加节点）**，确保集合里的节点实际写入最终配置的 `proxies:` 区块；然后使用远程覆写。
4. 远程覆写 URL：

   `https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/mihomo-override.yaml`



如果甲骨文策略组为空或缺少节点，先检查 Sub-Store 生成的最终 YAML。节点未出现在 `proxies:` 时，检查文件所选的 Collection 是否包含该节点，以及是否启用了 `Add Proxies`。节点已出现时，确认 `proxies[].name` 保留 `Oracle-` 前缀，并刷新远程覆写和客户端配置。

5. 使用 Sub-Store 生成的**最终配置文件 URL**导入 OpenClash。不要把本仓库的覆写文件 URL 直接当作完整订阅导入。

策略组使用 Mihomo 的 `include-all: true` 读取 Sub-Store 最终配置中的节点。甲骨文组按 `Oracle-` 前缀筛选，忽略大小写。全局自动选择、全部节点、各国家自动测速子组及国家选择组按同一前缀排除这些节点。

## 全局模式与测速

OpenClash 完整版和 Lite 显式定义 `GLOBAL`，默认入口为「🎯 节点选择」。全局模式下选择业务组会让全部流量使用该组的出口。按业务分流请用规则模式。具体节点可从地区组、「🌐 全部节点」或甲骨文组选择。Stash 脚本会移除此专用入口。

自动测速组按需每 900 秒检查，超时 3000 ms，容差 100 ms，失败阈值 10。失败阈值提高可能延后故障切换。这些参数不能限制客户端手动发起的多轮测速。

## 国家节点筛选

每个国家只有一个对用户展示的选择组，名称就是国家本身（例如 `🇭🇰 香港`、`🇯🇵 日本`），不再使用「自动 / 手动」后缀。每个国家组内部有一个带对应国旗的「自动选择」入口，由独立的隐藏 `url-test` 子组测速；同时通过 `include-all` 列出该国全部节点，允许直接手动覆盖。通过 `default-selected` 明确把自动入口设为默认项；手动选择具体节点后不会被自动测速抢回。`profile.store-selected: true` 会保存选择，重启后继续使用。甲骨文不参与这次国家组改造。美国除国家名、旗帜、US/USA 外，还识别洛杉矶、圣何塞、圣克拉拉、旧金山、芝加哥、达拉斯、西雅图、波特兰、纽约、阿什本、弗吉尼亚等常见机房地名，也识别德州、佛州、休斯敦等订阅常用写法。

荷兰单独成组，识别荷兰国旗、中文和英文名称、NL 地区码，以及阿姆斯特丹、鹿特丹和海牙等城市名。

「🌐 其他」供手动选择所有未命中独立地区预设的非 Oracle 节点。土耳其、尼日利亚及后续新增地区直接适用，只有编号或通用名称的节点也可以从这里选择。新增地区或修改地区筛选时，同步更新「其他」的排除正则。Lite 构建会校验两者是否一致。

筛选正则使用 Go / RE2 兼容语法，不使用 Lookahead / Lookbehind。

## AI 分流优先级

1. **Claude**：MetaCubeX Anthropic 域名规则、Claude 专属补充及 `IP-ASN,399358`（Anthropic, PBC）；IP 归属由 Mihomo 的 ASN 数据库识别。
2. **Gemini**：blackmatrix7 Gemini 规则 + 本仓库维护的 Google AI / Antigravity 补充规则，整合 VPSDance/ai-proxy-rules 的 Google AI provider（Gemini、AI Studio、NotebookLM、Jules、Antigravity、Cloud Code、Labs、Flow、Opal、Stitch 等端点）。
3. **AI**：OpenAI、ChatGPT、Copilot，以及 clash-rules-cn / Sukka 的综合 AI 规则。

Claude 复用 [MetaCubeX 的 Anthropic 域名规则](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/anthropic.list)。`rules/claude.list` 为已有订阅保留原路径，并补充 Claude 专属 CDN、身份验证及 MCP 协议站点。共享仓库、包管理器、字体/CDN 和第三方遥测服务按常规规则分流。自定义 MCP 服务的域名由其运营者决定，仅能按实际域名分流。

GitHub 网页、API、SSH、Release 下载及 GHCR 复用 blackmatrix7 的 GitHub 规则。`formulae.brew.sh` 复用 [MetaCubeX 的 Homebrew 规则](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/homebrew.list)。两份规则都进入 `⌨️ GitHub` 策略组。

### Claude IP 匹配（AS399358）

Claude 的 IP 级补充匹配恢复为：

```yaml
IP-ASN,399358,Claude,no-resolve
```

AS399358 的注册主体为 Anthropic, PBC。此前通过 BGP 路由公告核实，`2607:6bc0:11::/48` 的 Origin ASN 为 AS399358，ROA 状态有效。恢复 ASN 匹配后，Mihomo 会按目标 IP 的 ASN 归属匹配 Anthropic 公告的地址，而不是依赖手工维护的 CIDR 列表。

因此，`rules/claude.list` 只维护域名规则；Claude 的 IP 级匹配单独放在主 `rules:` 中，避免将 `IP-ASN` 混入域名 Provider。该规则需要可用的 ASN 数据库（`ASN.mmdb`），OpenClash 小闪存模式可将相关数据放在内存中。
## 长桥证券分流

`💹 长桥证券` 使用独立域名规则，将长桥桌面端及其服务域名统一送入可手动选择的策略组。域名清单依据 [V2Fly Domain List Community 的 Longbridge 列表](https://github.com/v2fly/domain-list-community/blob/master/data/longbridge)，覆盖 `longbridge.cloud`、`longbridge.cn`、`longbridge.com`、`longbridge.global`、`longbridge.hk`、`longbridge.sg`、`longbridgeapp.com`、`longbridgehk.com`、`longportapp.com`、`lbctrl.com`、`lbkrs.com`、`wbrks.com`。

长桥官方 OpenAPI 文档列出的 HTTP API、行情 WebSocket、交易 WebSocket 端点包括 `openapi.longbridge.com`、`openapi-quote.longbridge.com`、`openapi-trade.longbridge.com`、`openapi.longbridge.cn`、`openapi-quote.longbridge.cn`、`openapi-trade.longbridge.cn`；这些主机均由 `longbridge.com` / `longbridge.cn` 后缀规则覆盖，见[官方接入点文档](https://open.longbridge.com/docs/getting-started)及[官方 WebSocket 端点文档](https://open.longbridge.com/docs/socket/hosts)。

该策略组默认使用 `🎯 节点选择`，可单独切换到任一国家组、甲骨文圣何塞、全部节点或 DIRECT。规则使用域名匹配，不依赖 `PROCESS-NAME`：OpenClash 部署在路由器上时，无法可靠识别其他 LAN 设备内部的桌面进程。

## 远程控制

`🖥️ 远程控制` 是统一的 Mihomo `select` 策略组，默认选择 `DIRECT`，也可以手动切换到 `🎯 节点选择`。Parsec、RustDesk 和网易 UU 远程（GameViewer）的已知服务流量统一进入该组。

`rules/remote-control.list` 覆盖：

- **Parsec**：`parsec.app`、`parsecusercontent.com`、`builds.parsecgaming.com`。
- **RustDesk**：`rustdesk.com` 官方域名后缀，覆盖默认 Rendezvous / API 等官方服务域名。
- **网易 UU 远程**：已知服务域名 `uuyc.163.com`、`*.nrd.nie.163.com`、`nrd-ugc.fp.ps.netease.com`。不把整个 `163.com` 或 `netease.com` 域名空间加入，避免影响其他网易服务。

主配置中的端口规则：

- **Parsec**：UDP 3478（STUN）、本机 UDP 源端口 9000（Client Port）及 8000–8010（Host Start Port 范围）。
- **RustDesk**：TCP 21115–21117（NAT 检测、Rendezvous / 信令、Relay）和 UDP 21116（Rendezvous）。

本仓库的 OpenClash 运行在家中路由器上，只有家中 Mac mini 经过该路由器。因此不添加 `PROCESS-NAME` 规则：路由器无法识别 Mac 内部的 `GameViewer`、RustDesk 或 Parsec 进程。UU 远程及 RustDesk 的实际 P2P 媒体流量可能使用动态端口和对端 IP，不能仅凭服务域名完整识别；大陆对端 IP 由 OpenClash「绕过中国大陆」功能处理。这里不把所有 UDP 或整台 Mac 的流量强制送入远程控制组，以免误伤其他应用。若实际连接日志显示某条远控 P2P 流量仍进入代理，再按观测到的目标 IP / 端口补充窄规则。

Parsec 修改 Network 端口后需重启客户端，并确认 `Currently using` 已切换到配置端口。RustDesk 普通桌面客户端主要使用上述默认端口；WebSocket 端口 21118 / 21119 不纳入本次桌面客户端规则。

## OpenClash「绕过中国大陆」

使用 OpenClash 时请开启「绕过中国大陆」。插件负责大陆 IP 绕过及相应的 Fake-IP 过滤。共享模板保留局域网、私有地址、Apple 和 Microsoft CDN 等专用策略。国内服务使用境外 IP 时，仍按模板中的业务规则和兜底策略路由。

[Stash 生成脚本](stash.js) 单独添加国内常见软件、国内域名和大陆 IP 直连规则。更新时请同时刷新模板和脚本，详见 [Stash 使用说明](stash/README.md)。

如果某个 Claude 域名恰好被 OpenClash 的大陆绕过提前放行、导致它没有进入 Mihomo 规则引擎，可以把该域名加入 OpenClash「绕过中国大陆 IPv4 黑名单」，使它重新进入内核，再由本模板的 Claude 规则处理。黑名单中的域名 / IP 会正常进入 Clash 按规则分流，参见 [OpenClash 设置说明](https://github.com/Aethersailor/Custom_OpenClash_Rules/wiki/OpenClash-%E8%AE%BE%E7%BD%AE%E6%96%B9%E6%A1%88)。

## 规则来源

- [clash-rules-cn](https://github.com/mcxiaochenn/clash-rules-cn)：国内直连、常见软件、AI、私有域名等聚合规则。
- [Sukka Ruleset](https://ruleset.skk.moe/)：AI、Apple、Microsoft、流媒体、国内直连、全球直连、通用代理、下载等规则。
- [blackmatrix7/ios_rule_script](https://github.com/blackmatrix7/ios_rule_script)：Gemini / OpenAI / Copilot、Telegram、Apple、Microsoft、Game、GitHub 等应用规则。
- [V2Fly Domain List Community](https://github.com/v2fly/domain-list-community/blob/master/data/longbridge)：提供长桥官方域名与站点资源域名清单。
- [VPSDance/ai-proxy-rules](https://github.com/VPSDance/ai-proxy-rules)：Google AI provider 提供 Gemini、AI Studio、NotebookLM、Jules、Antigravity、Cloud Code、Labs、Flow、Opal、Stitch 等域名规则。本仓库将 Google AI 域名规则整合进 Gemini 补充列表，不使用其 `PROCESS-NAME` 规则。

## 关于旧模板中的节点 URL

旧版 `Merge.yaml` 曾把两个订阅 URL 直接写在公开仓库中。新版已移除这层硬编码，节点统一由 Sub-Store 的源订阅提供。若旧 URL 仍有效，建议视为已公开暴露并在对应服务商处轮换订阅链接。


## 节点选择与其他分组

- 除 `🌍 全球直连` 外，所有面向流量的业务策略组及 `🐟 漏网之鱼` 均提供完整出口选项：15 个国家和地区预设、其他、甲骨文圣何塞、全部节点、手动切换、节点选择、自动选择及 DIRECT。苹果服务、微软服务继续以 DIRECT 为默认出口；其余业务组沿用节点选择作为默认出口。

- `♻️ 自动选择`：仅对香港、日本、台湾、新加坡、韩国的非 Oracle 候选测速。其他地区可从国家组或全部节点选择。
- `🌐 手动切换`：按地区选择出口。独立地区组默认走自己的自动测速子组，「其他」直接提供剩余节点供手动选择。
- `☁️ 甲骨文圣何塞`：选择名称以 `Oracle-` 开头的自建节点，匹配时忽略大小写。
- `💹 长桥证券`：按长桥专属域名规则分流，默认走节点选择，可切换任意国家组。
- `🖥️ 远程控制`：统一承接 Parsec、RustDesk、网易 UU 远程的已知服务流量，默认 DIRECT，也可手动切换节点。
- `🎬 流媒体`：统一承接 Sukka 聚合流媒体规则，覆盖 YouTube、YouTube Music、Netflix、Disney+、Spotify、TikTok、Twitch 等数十种服务。直接复用 Sukka 的 `stream.txt` / `stream-ip.txt`，不再单独维护 YouTube / Netflix 规则集，也不拆分独立策略组。
- `🌍 全球直连`：对应 Sukka 的 `direct.txt`，是“指定不代理”的规则集合，不代表所有海外网站都直连。它包含本地域名 / 路由器域名、部分 PT 站点、学术与文献站点，以及少量进程规则；默认走 `DIRECT`，也允许手动切到代理。
  - 这组的价值是给这些特定目标保留一个统一的手动出口：平时直连，遇到特定网络环境直连失败时可以临时切代理。
  - 你已经有更靠前的局域网和私有地址直连规则；这些规则会先命中，不会依赖「全球直连」组。
  - Sukka 的 `direct.txt` 还包含 `PROCESS-NAME` 条目。OpenClash 运行在路由器上时，通常无法识别其他 LAN 设备内部的应用进程；这部分不能当作手机 / 电脑应用级分流，域名规则才是主要作用。
- Apple / Microsoft CDN 等指定规则直接指向 `DIRECT`。
 
## 共享模板的规则维护

同类规则优先引用 Sukka 原版。Apple 和 Microsoft 先匹配 CDN 等直连例外，再匹配 Sukka 服务规则，由 blackmatrix7 补充其余服务。Claude 和 Gemini 专属规则仍优先于综合 AI，NotebookLM 的本地补充统一放在 `rules/gemini-extra.list`。上游之间允许少量重叠，避免维护裁剪后的副本。

## 漏网之鱼的工作原理

完整版和 Stash 的通用代理只引用 [Sukka global.txt](https://ruleset.skk.moe/Clash/non_ip/global.txt)。原来仅由 GFWList、非中国顶级域名或 proxy-domain 命中的流量现在进入漏网之鱼。默认出口不变，若手动将漏网之鱼切到直连，这部分流量也会直连。

`🐟 漏网之鱼` 不是额外的域名清单，而是最后一条 `MATCH` 规则。前面所有规则都没有命中的连接，才会落到这里。默认走 `🎯 节点选择`，也可以手动切成 DIRECT。它的作用是给未知流量一个明确、可控的兜底出口，避免流量因为没有匹配规则而行为不确定。

「全球直连」与「漏网之鱼」不是一回事：前者只处理 Sukka `direct.txt` 中明确列出的目标；后者处理所有前置规则都没有匹配到的剩余流量。前者是一个有限清单，后者是最后的兜底规则。


## OpenClash DNS / Fake-IP 设置

OpenClash 的运行模式、DNS 劫持、Dnsmasq 转发、DNS 分流、嗅探、QUIC 禁用和大陆 IP 绕过，均由 OpenClash 插件设置管理。使用本模板时，不需要在模板中再配置一遍，也不需要为了本模板额外开启 Fake-IP Filter、Nameserver-Policy 或自定义上游 DNS。

如果你已经在 OpenClash 中配置好 DNS 和嗅探，保持现有设置即可。模板没有 `dns` / `sniffer` / `tun` 区块，不会主动覆盖这些选项。


## 策略组图标

- 仅 Claude 和 Gemini 保留 Lobe Icons 彩色 PNG 图标，以补充其策略组名称。
  - Claude：`https://unpkg.com/@lobehub/icons-static-png@latest/dark/claude-color.png`
  - Gemini：`https://unpkg.com/@lobehub/icons-static-png@latest/dark/gemini-color.png`
- 其他策略组不设置 `icon` URL，避免远程图标与策略组名称中已有的 Emoji 重复显示。
