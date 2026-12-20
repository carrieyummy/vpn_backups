# Clash 系 VPN 客户端覆写脚本说明

| 客户端 | 覆写脚本 | 日常选择 |
| --- | --- | --- |
| macOS、Windows 的 Clash Verge，Android 的 FlClash | `clash_win_apk.js` | 在 `AI` 中选择 `AI自动兜底` |
| iPad、iPhone 的 Clash Mi | `Script_Clash_Mi.js` | 在首页第一个组 `节点选择` 中选择 `AI自动兜底` |

通用版读取订阅的内联节点。只有 `proxy-providers` 的订阅保持原样。混合订阅保留 provider 设置，AI 候选只取内联节点。Clash Mi 专用版沿用独立的分组和检测逻辑。

## 在 Clash Verge 中使用

1. 打开 Clash Verge 。
2. 进入 `订阅` 或 `Profiles` 页面。
3. 右击全局扩展脚本 -> 编辑文件，把 `clash_win_apk.js` 全文粘贴进去并保存。
4. 回到代理页面，确认出现 `AI` 和 `AI自动兜底`。只有存在对应节点时才会生成地区组。
5. 在 `AI` 组中选择 `AI自动兜底`，或按需要指定地区自动组。

## 在 Android FlClash 中使用

1. 点击 `配置` -> 某个订阅 -> `更多` -> `覆写`。
2. 点击 `前往配置脚本` -> 覆写模式 `脚本` -> `添加` -> 把 `clash_win_apk.js` 全文粘贴进去并保存 -> 选择这个脚本
3. 在 `代理选项卡` 看到覆写后的新分组 -> 在 `AI` 组中选择 `AI自动兜底`。

不同版本的 VPN 客户端菜单名称可能略有不同，但本质都是把 `clash_win_apk.js` 作为订阅解析后的 JavaScript 覆写脚本执行。

## 在 iPad、iPhone Clash Mi 中使用

1. 在 Clash Mi 中打开订阅或配置的覆写脚本设置。
2. 新建或编辑 JavaScript 覆写脚本，把 `Script_Clash_Mi.js` 全文粘贴进去并保存。
3. 将该脚本应用到当前订阅，然后重新更新订阅或重新加载配置。
4. 回到首页，确认第一个代理组为 `节点选择`。
5. 在 `节点选择` 中选择 `AI自动兜底` 作为日常默认策略；需要固定地区或节点时，也可以在这里改选 `新加坡自动`、`日本自动`、`美国自动` 或具体节点。

Clash Mi 的菜单名称会随版本变化，但应始终使用 `Script_Clash_Mi.js`，不要使用通用版 `clash_win_apk.js`。该专用脚本会确保 `节点选择` 位于第一个代理组，以适配 Clash Mi 首页的展示方式。

## 通用版的代理组与检测

`clash_win_apk.js` 按名称排除流量和到期提示，AI 候选还会排除中国大陆、香港、澳门和台湾。`AI` 手选组默认使用 `AI自动兜底`，也可选某个地区自动组或 `AI自动`。普通的 `自动选择` 不参与 AI 兜底。

`AI自动兜底` 按下列顺序选择可用组，跳过没有匹配节点的组。

```text
新加坡自动 → 韩国自动 → 日本自动 → 美国自动 → 其他国家自动 → AI自动
```

`其他国家自动` 收录未匹配前四个地区的 AI 候选，`AI自动` 包含全部 AI 候选。无可用候选时拒绝连接。检测要求 ChatGPT 页面在 8 秒内返回 HTTP 200，无法据此判断登录和对话是否可用。

| 脚本参数 | 默认值 | 作用 |
| --- | --- | --- |
| `autoTestInterval` | 60 秒 | 通用自动测速 |
| `aiTestInterval` | 30 秒 | AI 和地区自动测速 |
| `fallbackInterval` | 10 秒 | 兜底组复查 |
| `autoTolerance` | 500 毫秒 | 自动测速组的切换容差 |

订阅中已有的有效检测间隔和已设置的容差（含 0）会保留。修改 `countryAutoGroups` 可以调整地区顺序。重新加载订阅后，新连接使用当前选择。

## 规则与 DNS

- 通用版将 `forceDirectDomains` 中的 B 站、Outlook、Teams、Microsoft 登录及网络检测等域名优先设为直连。`forceDirectCidrs` 默认留空，添加地址后会影响该地址的所有端口。
- `forceProxyDomains` 中的 OpenAI、ChatGPT、Grok 等域名走 `AI`，跟随该组的手选结果。其余可解析的代理策略（含子规则中的策略）改为 `AI自动兜底`。`DIRECT`、`REJECT`、`REJECT-DROP`、`PASS`、`PASS-RULE`、`COMPATIBLE` 和子规则入口保持原样。
- 已有 DNS 配置且未明确禁用时，脚本为直连域名和检测域名添加定向解析策略。已有的非空节点 DNS 设置会保留。
- Clash Mi 专用版将需要代理的规则交给 `节点选择`。其兜底顺序仍为新加坡、日本、美国、AI 自动组，默认测速和兜底周期均为 60 秒。

## 生成本地版 `Script.local.js`

用 VS Code 打开 [`vpn_backups.code-workspace`](../vpn_backups.code-workspace)，在工作区中按以下步骤生成通用版脚本。需要本机已安装 Node.js。

1. 首次使用时，在资源管理器中将 `clash_overrides/clash_private.example.json` 复制为 `local/clash.private.json`。已有私有文件时直接编辑，避免覆盖。
2. 在 `forceProxyDomains` 数组里填写域名。若旧版 `Script.local.js` 有手写的 START/END 区块，先将其中的域名移入私有 JSON。
3. 在“运行和调试”中选择 **生成本地私有 Clash 脚本**，按 F5。脚本会从 `clash_win_apk.js` 生成并覆盖 `clash_overrides/Script.local.js`。将生成的完整内容粘贴到客户端，更新后重新运行。

`local/` 仅跟踪 `.gitkeep`，私有 JSON 和本地脚本由 Git 忽略，不要强制提交。

## 生成本地版 `Script.local.js` 的提示词

`Script.local.js` 是在 `clash_win_apk.js` 基础上维护的本地版本，仅限本机使用。若沿用手动维护 START/END 区块的方式，可让本机工具按以下提示同步。

```text
请以 `clash_overrides/clash_win_apk.js` 为上游源文件，生成并写入
`clash_overrides/Script.local.js`。

要求：
1. 完整同步 `clash_win_apk.js` 的最新功能、结构、注释和配置；除个人自定义域名区块外，两者应保持一致。
2. 保留现有 `Script.local.js` 中由 START 和 END 标记界定的个人自定义域名区块，不能删除、改写、移动或在回复中展示其中的域名。
3. 若本地文件尚不存在该区块，则在与 `forceProxyDomains` 相关的位置创建清晰的 START/END 标记，并仅在该区块中添加由用户另行提供的自定义域名。
4. 个人域名只能存在于本机私有文件中，绝不能写入 `clash_win_apk.js`、README、提交信息或任何共享文件。
5. 不要写入真实订阅 URL、IP 地址、代理地址、密钥或其他私密运行值；需要时使用占位符。
6. 只修改 `clash_overrides/Script.local.js`，不要修改 `clash_win_apk.js`。
7. 完成后检查 JavaScript 语法，并简要说明是否成功保留了本地区块；不要输出本地区块的具体内容。
```
