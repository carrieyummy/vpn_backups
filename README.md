# vpn_backups

用于备份和复用 VPN 工具 Mihomo / Clash 相关配置的个人项目。核心目标是让电脑或手机能够稳定访问国外 AI 工具，并让 VPN 客户端自动选择非中国节点，减少手动切换节点的成本。

## 项目目标

<font color="#d73a49"><strong>

<ul>
<li>让 OpenAI、ChatGPT 等国外 AI 服务默认走可用的海外节点。</li>
<li>通用覆写和 Linux 自动组按名称排除大陆及港澳台节点，按地区兜底时优先选择新加坡。</li>
<li>提供多种自动测速分组、fallback 兜底分组和按地区筛选的 AI 节点池，支持 Clash 覆写脚本与 Linux Mihomo 配置。</li>
<li>通过自动测速、故障转移和兜底策略，让客户端在节点异常时自动切换。</li>
<li>保留不同平台的配置和脚本，方便重装系统、迁移设备或快速恢复环境。</li>
<li>让局域网内已加入白名单的设备可通过浏览器管理 Mihomo 配置，无需登录运行 Mihomo 的 Linux 主机。</li>
</ul>
</strong></font>

## 目录说明

| 目录                                     | 用途                                         | 详细说明                                                        |
| ---------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- |
| [`clash_overrides/`](./clash_overrides/) | Clash 系客户端的 JavaScript 覆写脚本         | 查看 [`clash_overrides/README.md`](./clash_overrides/README.md) |
| [`local/`](./local/) | 通过 [工作区](./vpn_backups.code-workspace) 读取本地私有域名配置，仅备份空目录占位文件 | 查看 [本地脚本生成说明](./clash_overrides/README.md#生成本地版-scriptlocaljs) |
| [`linux_mihomo/`](./linux_mihomo/)       | Linux 上运行 Mihomo 的配置、安装包和辅助脚本 | 查看 [`linux_mihomo/ReadMe.md`](./linux_mihomo/ReadMe.md)       |

> 根目录只做项目入口和使用导航。具体安装、配置、调整方式请点击上面的子目录 README 查看。

## 效果图

### Linux：MetaCubeXD

局域网内可访问：`http://<MIHOMO_LAN_IP>:9090/ui/#/overview`。

- 登录后可查看实时流量、内存和连接情况、手动切换代理。

![MetaCubeXD 概览效果图](./img/ui-metacubexd-overview.png)

![MetaCubeXD 节点选择效果图](./img/ui-metacubexd.png)

### Linux：Mihomo 配置编辑器

默认仅本机可访问。按[编辑器说明](./linux_mihomo/mihomo-config-editor/ReadMe.md)指定内网监听地址后，可通过 `http://<MIHOMO_LAN_IP>:9091` 访问。

- 维护 Mihomo 白名单、订阅 URL、远程主机代理环境变量和本机mihomo的 yaml 配置文件。
- 需使用访问凭据登录。
- 编辑器的使用说明见 [`linux_mihomo/ReadMe.md`](./linux_mihomo/ReadMe.md#51-mihomo-配置编辑器)。
- 截图中的订阅地址、配置哈希和具体内网 IP 已脱敏。

![Mihomo 配置编辑器表单编辑效果](./img/mihomo-config-editor.png)

### Clash Verge

![Clash Verge 代理组效果图](./img/clash_verge.png)

### Clash Mi

![Clash Mi 代理组效果图](./img/clash_mi.png)

### FlClash

![FlClash 代理组效果图](./img/FlClash.jpg)

## 如何选择

如果你使用的是桌面或移动端 Clash 系客户端：

- 进入 [`clash_overrides/`](./clash_overrides/)。
- Clash Verge 和 FlClash 使用 `clash_win_apk.js`，Clash Mi 使用 `Script_Clash_Mi.js`。
- 让客户端生成面向 AI 访问的自动选择、自动兜底策略组。

如果你使用的是 Linux 机器、软路由或远程主机：

- 进入 [`linux_mihomo/`](./linux_mihomo/)。
- 按其中说明安装 Mihomo、同步模板、替换白名单和订阅占位符，并在运行目录准备 XDL 节点文件和 Geo 数据。
- 启动用户级服务后，在 MetaCubeXD 的 `节点选择` 中使用默认的 `自动选择`，或按需切换到地区兜底组。

## 使用前准备

本项目只保存配置模板、脚本和安装辅助文件，不提供代理节点本身。你需要先准备自己的订阅链接或节点信息。

真实订阅链接只写入本机实际运行目录中的配置文件，没有提交到 Git 仓库。公开仓库中应保留占位符或脱敏配置，避免泄露账号、订阅地址和流量信息。

## 典型工作流

1. 克隆或复制本项目到目标设备。
2. 根据使用场景进入对应子目录。
3. 阅读对应 README，并按步骤安装或导入配置。
4. 在客户端面板中确认自动选择或兜底策略组。
5. 打开 ChatGPT、OpenAI API 或其他国外 AI 工具验证访问是否正常。

## 注意事项

- 节点命名会影响自动分组效果。订阅中的节点名称最好包含国家或地区关键词。脚本已经尽量适配所有的关键词，如有遗漏，请用 AI 工具自行修改。
- 自动选择不等于永久固定节点，客户端会根据测速和可用性切换。
- 如果某些国内服务、Microsoft 服务或办公软件异常，优先检查直连规则和 DNS 配置。
- 修改配置后通常需要重新加载订阅、重启 Mihomo，或在客户端中重新应用配置。

## License

本项目使用 [`LICENSE`](./LICENSE) 中声明的许可证。
