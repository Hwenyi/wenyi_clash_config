# iOS Stash / Sub-Store 适配

本方案不通过 `produceArtifact({ type: 'file', name: ... })` 查找另一个文件，也不要求用户猜测 Sub-Store 文件名。脚本直接处理当前 Mihomo Config 文件已经生成的内容：`$content` / `$files[0]`。

## 正确创建方式

1. 在 Sub-Store「文件」中新建 **Mihomo 配置**，不是普通文件。
2. 来源选择原来 OpenClash 使用的同一个机场/节点组合订阅（包含机场节点和 Oracle 节点）。
3. 在 Mihomo 配置自身的覆写/模板位置，填入现有业务规则模板：
   `https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/mihomo-override.yaml#noCache`
   这条 YAML URL 是覆写模板，不是脚本操作。不要把它添加到「脚本操作」列表。
4. 确认生成配置包含 `proxies`、`proxy-groups` 和 `rules`，且节点已加入（按原配置流程启用 Add Proxies）。
5. 在该 Mihomo 配置的「操作」页，只添加一个远程脚本操作：
   `https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/stash.js#noCache`
   启用脚本操作和该脚本。无需 `base` 参数。
6. 预览生成结果。确认节点、策略组、原业务规则完整，并且 LAN 规则后面紧接两条 `GEOIP,CN,DIRECT...` 规则。然后把这个 Mihomo 配置文件的输出链接导入 Stash。

## 脚本做什么

- 读取当前 Mihomo Config 生成产物，不再通过 `produceArtifact` 按文件名二次查找。
- 保留原有节点、策略组和业务分流。
- 在 LAN 规则之后添加 `GEOIP,CN,DIRECT,no-resolve` 与 `GEOIP,CN,DIRECT`，模拟 OpenClash 插件层大陆 IP 绕过。
- 不设置 DNS、Fake-IP 或 mode，保持 Stash 自身默认行为。
- 规则重复执行时会先清除旧的两条规则再插入，避免重复。

官方依据：
- [文件脚本：`$content` / `$files` 与 `produceArtifact`](https://sub-store-org.github.io/doc/file/scripts)
- [文件概览：Mihomo Config 可由订阅/组合订阅生成，并可追加脚本操作](https://sub-store-org.github.io/doc/file/overview)
- [使用覆写生成 Mihomo 配置](https://zhetengsha.eu.org/blog/posts/2228)
