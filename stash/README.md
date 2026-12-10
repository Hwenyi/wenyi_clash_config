# iOS Stash / Sub-Store 适配

OpenClash 原配置仍使用 `mihomo-override.yaml`，路由器自行负责大陆绕过和 DNS。
Stash 通过 `stash.js` 在 Sub-Store 服务端派生完整配置，不复制业务规则，不需要手机上的覆写、HTTP 脚本或 MitM。

## Sub-Store 设置

1. 保留原有已可用的 Mihomo 文件（包含节点）。记下它在 Sub-Store 中的 name（输出链接 `/api/file/<name>` 中的名称，不一定是显示名）。
2. 新建「普通文件」，名称例如 `stash`，来源选本地文本，填 `{}` 作为占位内容。
3. 添加「脚本操作」，选远程脚本，链接：

   `https://raw.githubusercontent.com/Hwenyi/wenyi_clash_config/main/stash.js#base=yistore`

   将 `yistore` 替换为步骤 1 的真实文件 name（如有特殊字符，先 URL 编码）。不能指向新建的 stash 文件自身。
4. 保存并预览，确认存在 `proxies`、`proxy-groups`、`rules`，以及以下两条 GEOIP 规则。将新文件的输出订阅链接导入 Stash（不是脚本 URL），使用规则模式。

## 与基础配置的差异

- 在 LAN 规则之后加入 `GEOIP,CN,DIRECT,no-resolve`，先保护裸大陆 IP。
- 在明确的业务、国内域名、global / GFWList 规则之后、通用后缀/代理兜底之前加入 `GEOIP,CN,DIRECT`，处理仍未命中的大陆解析 IP。
- 使用国内 DNS 223.5.5.5 与 119.29.29.29；保留 Stash 默认 Fake IP 行为。
- 不新增 App 专属组，不改节点、业务策略组或原 OpenClash 文件。之后基础配置更新时自动继承。
- 这是内核级分流，不等同于 OpenClash 防火墙层绕过；已明确匹配到特殊业务的域名保留原策略。实际 iOS 连接与内存占用需验证。

参考：[Stash 规则类型](https://stash.wiki/rules/rule-types)、[Stash DNS](https://stash.wiki/features/dns-server)、[Sub-Store 文件脚本](https://sub-store-org.github.io/doc/file/scripts)。
