# iOS Stash / Sub-Store 适配

本方案复用现有组合订阅（例如内部名称 `whole`），不创建第二个组合订阅，也不把 YAML 模板塞进组合订阅。

## Sub-Store 文件设置

新建一个「Mihomo 配置」文件：

1. **来源**选择「远程」，URL 填：
   `https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/mihomo-override.yaml#noCache`
   该 YAML 是现有业务策略模板（proxy-groups / rule-providers / rules），不是节点订阅。
2. **操作**页只添加一个远程「脚本操作」：
   `https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/stash.js#collection=whole`
   把 `whole` 换成现有组合订阅的内部名称（截图中显示为 whole；若内部 name 不同，以订阅编辑页的 name 为准）。
3. 启用「文件操作」总开关和脚本操作。不要额外添加「从订阅添加节点」操作，因为脚本已经通过 `produceArtifact` 读取并注入组合订阅节点。
4. 预览生成结果，确认 `proxies`、`proxy-groups`、`rule-providers`、`rules` 均存在，节点数量非零。

## 工作原理

- 当前 Mihomo Config 的远程来源提供现有 YAML 策略模板。
- 文件脚本通过 `produceArtifact({type:'collection', name, platform:'ClashMeta', produceType:'internal'})` 读取原有组合订阅节点。
- 脚本将节点写入模板的 `proxies`，不复制或另建组合订阅。
- 在专用业务规则之后、「全球直连」之前依次加入 `common_software`、`domestic_non_ip`、`direct_domain` 三份直连规则集，覆盖国内软件和域名。
- 在 LAN 规则后插入 `GEOIP,CN,DIRECT,no-resolve`，在明确业务/域名规则之后、通用代理规则之前插入 `GEOIP,CN,DIRECT`。
- 不修改 DNS、Fake-IP、Stash 默认模式，也不新增富途/微信等专属策略组。

官方文档：
- [文件概览](https://sub-store-org.github.io/doc/file/overview)
- [文件脚本](https://sub-store-org.github.io/doc/file/scripts)
- [脚本生成 Mihomo 配置示例](https://zhetengsha.eu.org/blog/posts/1234)
