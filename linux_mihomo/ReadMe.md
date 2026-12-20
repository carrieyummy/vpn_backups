# Mihomo + MetaCubeXD 面板使用说明

本目录用于在 Linux 机器、软路由或远程主机上复用 Mihomo 配置，配合 MetaCubeXD 面板管理节点选择、自动测速和兜底策略，让 OpenAI、ChatGPT 等国外 AI 工具稳定走适合的海外节点。

## 1. 目录约定

以下以当前 `linux_mihomo/` 目录为准。这个 `vpn_backups` 项目可以下载到 Linux 机器上的任意位置；下面用 `PROJECT_DIR` 表示实际下载后的项目根目录：

```bash
cd "$PROJECT_DIR/linux_mihomo"
```

<table>
  <thead>
    <tr><th>文件夹</th><th>文件夹</th><th>含义</th></tr>
  </thead>
  <tbody>
    <tr><td>./</td><td><code>mihomo/</code></td><td>要备份的 Mihomo 配置模板目录。<code>config.yaml</code> 是配置模板；同步后会成为实际运行配置。</td></tr>
    <tr><td rowspan="3"><code>./mihomo/</code></td><td><code>providers/</code></td><td>运行时订阅节点文件目录。该目录仅保留 <code>.gitkeep</code>，实际 provider 文件可能包含订阅内容，不提交到仓库。</td></tr>
    <tr><td><code>mihomo/ui-metacubexd/</code></td><td>MetaCubeXD 静态面板目录；运行 <code>install-ui.sh</code> 后生成或更新。</td></tr>
    <tr><td><code>mihomo/mihomo-config-web/</code></td><td>一套 Mihomo 配置网页编辑器的源码、静态资源和使用说明。</td></tr>
    <tr><td>./</td><td><code>mihomo-config-editor/</code></td><td>Mihomo 配置网页编辑器的源码、静态资源和部署说明。</td></tr>
    <tr><td><code>./mihomo-config-editor/</code></td><td><code>backups/</code></td><td>配置编辑器创建的备份目录；只跟踪 <code>.gitkeep</code>，实际备份文件不应提交。</td></tr>
    <tr><td>./</td><td><code>linux_setting/</code></td><td>Linux 网络与代理设置相关的参考截图。</td></tr>
    <tr><td>./</td><td><code>bashrc/</code></td><td>可按需合并到用户 <code>.bashrc</code> 的 Shell 配置片段。</td></tr>
    <tr><td>./</td><td><code>.codex/</code></td><td>本项目的 Codex 本地环境模板；其中 <code>.env</code> 仅使用占位符，不能填写真实运行值。</td></tr>
  </tbody>
</table>

根目录中的 `install-ui.sh` 用于安装或更新 MetaCubeXD，`mihomo-linux-amd64-v3-v1.19.28.deb` 是已验证的 Mihomo 安装包，`untested_install-mihomo.sh` 是备用安装脚本。

Mihomo 实际运行时读取的用户配置目录是：

```bash
$HOME/.config/mihomo
```

首次部署时，把项目里的 `mihomo/` 同步到实际运行目录。以下命令会覆盖已有的 `config.yaml`，更新前请先在仓库外备份运行配置。同步后按第 8.1 节填写占位符并准备本地节点文件，再启动服务。

```bash
mkdir -p "$HOME/.config/mihomo"
cp -a ./mihomo/. "$HOME/.config/mihomo/"
```

同步后，实际生效的配置文件应位于：

```bash
$HOME/.config/mihomo/config.yaml
```

## 2. 下载与安装 Mihomo

Mihomo 项目主页：[MetaCubeX/mihomo](https://github.com/MetaCubeX/mihomo)。


当前实际验证过的安装方式，是使用本目录中的 Debian 安装包：

- `mihomo-linux-amd64-v3-v1.19.28.deb`（正式版 `1.19.28`，GOAMD64=v3，需 CPU 支持 AVX2 等指令集）

该安装包适用于 amd64 / x86_64 Linux。建议优先使用这个包安装，避免直接使用未测试脚本。

```bash
cd /path/to/vpn_backups/linux_mihomo

# 安装已验证过的 deb 包
sudo apt install ./mihomo-linux-amd64-v3-v1.19.28.deb

# 如果 apt 无法直接安装本地包，可改用 dpkg
sudo dpkg -i ./mihomo-linux-amd64-v3-v1.19.28.deb
sudo apt-get install -f
```

`untested_install-mihomo.sh` 是未实际使用过的备用脚本。它会从 Mihomo 官方 GitHub Releases 下载版本并安装到 `/usr/bin/mihomo`，目前仅作为参考，不建议作为默认安装方式。

如需自行测试该脚本：

```bash
cd /path/to/vpn_backups/linux_mihomo
chmod +x ./untested_install-mihomo.sh

# 默认安装 GitHub Releases 最新版本
./untested_install-mihomo.sh

# 安装指定版本，例如：
./untested_install-mihomo.sh --version v1.19.27
```

### 更新已安装的 Mihomo 内核

已使用 amd64-v3 deb 安装 Mihomo 并配置用户服务的 Linux 主机，可在 VS Code 打开 [`vpn_backups.code-workspace`](../vpn_backups.code-workspace)，从“终端 → 运行任务”选择以下任务。

- **检查 Mihomo 内核版本** 调用 `update-core.sh --check`，只比较版本，不安装或重启。
- **更新 Mihomo 内核并重启用户服务** 在有新版时校验安装包，将旧内核和权限信息备份到 `~/.config/mihomo/backups/`，通过 `sudo` 安装，恢复原有网络权限并重启服务。代理连接会短暂中断。

以运行 Mihomo 的普通用户执行。可在启动 VS Code 前通过 `MIHOMO_DIR` 指定运行目录，通过 `MIHOMO_UPDATE_PROXY` 指定下载代理。未设置时依次使用 `HTTPS_PROXY`、`https_proxy`，代理不可用时尝试直连。将 `MIHOMO_UPDATE_PROXY` 设为空可强制直连。

## 3. 自启动服务

`mihomo-linux-amd64-v3-v1.19.28.deb` 包含系统级 systemd 服务文件：

```text
/usr/lib/systemd/system/mihomo.service
/usr/lib/systemd/system/mihomo@.service
```

默认启动命令是：

```ini
ExecStart=/usr/bin/mihomo -d /etc/mihomo
```

安装包提供服务文件不代表已经开启自启动。系统级服务的常用命令如下：

```bash
# 查看状态
systemctl status mihomo.service

# 开启自启动并立即启动
sudo systemctl enable --now mihomo.service

# 关闭自启动并停止
sudo systemctl disable --now mihomo.service
```

不要直接修改 `/usr/lib/systemd/system/mihomo.service`，升级 mihomo 包时该文件可能被覆盖。需要修改系统级自启动服务时，使用 override：

```bash
sudo systemctl edit mihomo.service
```

如果要让系统级服务读取某个普通用户的 Mihomo 配置，建议明确指定运行用户，并使用 `%h` 引用该用户的 home 目录。把 `<linux-user>` 替换成实际 Linux 用户名：

```ini
[Service]
User=<linux-user>
ExecStart=
ExecStart=/bin/sh -c 'exec /usr/bin/mihomo -d %h/.config/mihomo -secret "$$(cat %h/.config/mihomo/secret)"'
```

保存后重新加载并重启：

```bash
sudo systemctl daemon-reload
sudo systemctl restart mihomo.service
systemctl status mihomo.service
```

如果使用的是当前这套 user service，不需要修改系统级服务；对应文件是 `$HOME/.config/systemd/user/mihomo.service`，管理命令使用 `systemctl --user ...`。

## 4. 管理面板密钥

管理面板登录密钥不写在 `config.yaml` 中，单独保存在：

```bash
$HOME/.config/mihomo/secret
```

该文件只放一行密钥文本，不需要 YAML 格式，例如：

```text
your-secret
```

修改密钥后设置文件权限并重启服务：

```bash
chmod 600 "$HOME/.config/mihomo/secret"
systemctl --user daemon-reload
systemctl --user restart mihomo.service
```

当前 user service 会在启动时读取该文件，并通过 `mihomo -secret` 覆盖 `config.yaml` 中的空 `secret`。注意：这种方式可以避免密钥明文留在 `config.yaml`，但 `-secret` 启动参数仍可能被同机用户从进程参数中看到。

如果是第一次配置 user service，`$HOME/.config/systemd/user/mihomo.service` 中的启动命令应包含：

```ini
ExecStart=/bin/sh -c 'exec /usr/bin/mihomo -d %h/.config/mihomo -secret "$$(cat %h/.config/mihomo/secret)"'
```

## 5. 基本管理

```bash
# 查看状态
systemctl --user status mihomo.service

# 修改配置文件以后先reload再重启
systemctl --user daemon-reload

# 重启
systemctl --user restart mihomo.service

# 停止
systemctl --user stop mihomo.service

# 开启自启
systemctl --user enable mihomo.service

# 关闭自启
systemctl --user disable mihomo.service
```

### 5.1 Mihomo 配置编辑器

`mihomo-config-editor/` 是一个局域网内使用的 `config.yaml` 网页编辑器。它使用 `${HOME}/.config/mihomo/secret` 中的密钥登录，并读取或更新实际运行目录中的 `${HOME}/.config/mihomo/config.yaml`。默认只监听本机回环地址。局域网访问需在部署时指定 `--host <MIHOMO_LAN_IP>`，再使用以下地址。

```text
http://<MIHOMO_LAN_IP>:9091
```

页面提供以下操作：

- 以表单维护 `lan-allowed-ips` 和已有 `proxy-providers` 的 URL。
- 切换到完整 YAML 编辑模式，保存前先校验 YAML 格式。
- 刷新配置，或在确认后重启 Mihomo 内核服务。

下图为表单编辑效果。图片中的订阅地址、配置哈希和具体内网 IP 已脱敏。

![Mihomo 配置编辑器表单编辑效果](../img/mihomo-config-editor.png)

部署文件、服务管理命令及端口检查见 [`mihomo-config-editor/ReadMe.md`](./mihomo-config-editor/ReadMe.md)。真实订阅地址和密钥只保留在运行时私密文件中，不要填写到仓库中的文档、截图或配置模板。

## 6. TUN 权限说明

**使用 ChatGPT、Codex 无需开启 TUN**

当前 `config.yaml` 已为 Codex 所需的 OpenAI 相关域名配置代理规则。因此，只要 Mihomo 服务正常运行，Codex 即可通过该规则访问网络，**无需开启 TUN，也无需执行本节的 `setcap` 授权命令**。

本章节的方案说明如何给 `mihomo` 授予 TUN 所需能力，以便用户级服务正常使用 TUN。

```bash
# 授予能力
sudo setcap cap_net_admin,cap_net_bind_service+ep /usr/bin/mihomo

# 重启服务
systemctl --user restart mihomo.service
```

验证：

```bash
getcap /usr/bin/mihomo
# 期望输出:
# /usr/bin/mihomo = cap_net_bind_service,cap_net_admin+ep

systemctl --user status mihomo.service
journalctl --user -u mihomo.service -f
```

如果需要撤销能力（恢复默认安全策略）：

```bash
sudo setcap -r /usr/bin/mihomo

# 验证能力已撤销；正常情况下不应再输出 cap_net_admin / cap_net_bind_service
getcap /usr/bin/mihomo
```

撤销后需要确认配置文件里没有开启 TUN：

```yaml
tun:
  enable: false
```

如果实际使用的 `~/.config/mihomo/config.yaml` 仍然是 `tun.enable: true`，撤销能力后重启服务可能会失败。确认 TUN 已关闭后，再重启服务：

```bash
systemctl --user restart mihomo.service
systemctl --user status mihomo.service
```

## 7. MetaCubeXD 面板安装

`install-ui.sh` 用于从 `https://github.com/metacubex/metacubexd` 的 `gh-pages` 分支下载已构建的静态面板。每次安装时，脚本都会把面板的 `config.js` 写为使用当前访问地址，避免上游默认空值导致远程浏览器连接到自身的 `127.0.0.1:9090`。

脚本默认安装到本项目的 `./mihomo/ui-metacubexd/`，不需要把脚本复制到 `~/.config/mihomo` 再运行。

如果 `./mihomo/ui-metacubexd/` 已存在，脚本默认会先备份成类似 `ui-metacubexd.bak.20260627-xxxxxx` 的目录，再安装新版。

```bash
cd /path/to/vpn_backups/linux_mihomo

# 默认安装，已存在旧面板时会先备份
chmod +x ./install-ui.sh
./install-ui.sh

# 不保留旧面板备份，直接替换
./install-ui.sh --no-backup
```

下载完成后，把项目里的 `mihomo/` 同步到 Mihomo 实际运行目录：

```bash
cp -a ./mihomo/. "$HOME/.config/mihomo/"
systemctl --user restart mihomo.service
```

如果你想直接把 UI 下载到实际运行目录，也可以这样运行：

```bash
MIHOMO_DIR="$HOME/.config/mihomo" ./install-ui.sh
```

### 7.1 MetaCubeXD 默认后端地址

MetaCubeXD 静态面板的默认后端地址配置在：

```text
./mihomo/ui-metacubexd/config.js
```

安装脚本会写入：

```js
 defaultBackendURL: window.location.origin
```

这个配置会在浏览器打开面板时自动使用当前访问地址作为 Mihomo 后端。例如你访问 `http://<MIHOMO_LAN_IP>:9090/ui/`，`window.location.origin` 会自动得到 `http://<MIHOMO_LAN_IP>:9090`。

上游 `gh-pages` 分支的 `config.js` 默认值为空字符串。当前 MetaCubeXD 会把空值和未设置该字段都视为未指定后端，并回退到 `http://127.0.0.1:9090`；这指向的是浏览器所在设备，而不是运行 Mihomo 的机器。因此不要用上游原始 `config.js` 覆盖这里的版本；若手动覆盖，重新运行 `install-ui.sh` 即可恢复上述配置。

当前配置里：

```yaml
external-controller: 0.0.0.0:9090
external-ui: ui-metacubexd
```

表示 Mihomo 在本机所有网卡监听 `9090` 端口，并使用 `ui-metacubexd` 作为外部 UI 目录。因此在其他设备浏览器访问时，通常使用：

```text
http://<mihomo所在机器的IP>:9090/ui/
```

## 8. 配置策略与节点优先级

本项目的 `./mihomo/config.yaml` 是一个模板配置，设计目标是稳定地按用途选择节点、在多个订阅中选择节点、避免手动切换。订阅 URL 属于隐私信息，项目里的配置只保留占位符，实际订阅链接应只写在 Mihomo 实际运行目录：

```bash
$HOME/.config/mihomo/config.yaml
```

### 8.1 监听地址与隐私占位符

模板里还包含局域网访问控制占位符。把项目配置同步到实际运行目录后，在 `$HOME/.config/mihomo/config.yaml` 中替换这些值，不要把真实内网 IP 或订阅 token 提交回仓库：

```yaml
bind-address: "*"
lan-allowed-ips:
  - 127.0.0.1/32
  - "<MIHOMO_LAN_IP>/32"
  # - "<LAN_CLIENT_IP_2>/32"
  - "<LAN_CLIENT_IP>/32"

proxy-providers:
  良心云:
    url: "<LIANGXINYUN_SUBSCRIPTION_URL>"
  魔戒:
    url: "<MOJIE_SUBSCRIPTION_URL>"
```

- `<MIHOMO_LAN_IP>`：运行 Mihomo 的 Linux 机器内网 IP。
- `<LAN_CLIENT_IP>`：允许使用本机代理端口的客户端地址。`<LAN_CLIENT_IP_2>` 是注释中的备用示例，需要时替换后取消注释。无局域网客户端时可删除客户端条目。
- `<LIANGXINYUN_SUBSCRIPTION_URL>` / `<MOJIE_SUBSCRIPTION_URL>`：实际订阅链接。

`bind-address: "*"` 监听所有本机地址，`lan-allowed-ips` 限制代理端口的访问来源。管理面板使用第 4 节的独立密钥。

模板还引用了 5 个 `type: file` 的 XDL 节点文件。在 `~/.config/mihomo/xdl_vpn/` 下按 `proxy-providers` 的 `path` 准备 `linux-sg-proxy_1.yaml` 至 `linux-sg-proxy_4.yaml` 和 `us-aws.yaml`。每个文件需提供 `proxies` 列表。节点文件、订阅缓存和密钥仅存放在运行目录。请同时准备 `providers/` 目录以及规则所需的 Geo 数据。

没有 XDL 文件时，在运行副本中删除 5 个 XDL provider、`XDL-节点`、`XDL-自动` 和 `良心云-XDL-自动`，同时从 `节点选择`、`自动选择` 和 `全部节点` 中移除对这些组的引用。

如果只在运行 Mihomo 的同一台 Linux 机器上使用代理，可以把应用代理地址写成 `127.0.0.1:7890`。如果局域网内其他机器要使用这台机器的代理，则应用代理地址应写成 `http://<MIHOMO_LAN_IP>:7890`，并把对应客户端 IP 加到 `lan-allowed-ips`。

不建议在脚本或文档里写死 `/home/<某个用户名>` 这样的路径。普通 shell 脚本使用 `$HOME` 或 `${HOME}`，systemd user service 使用 `%h`，这样换用户名后仍然可用。

### 8.2 Linux 桌面与远程插件代理

如果 Cursor 远程 extensionHost 或 Codex 相关插件没有继承宿主代理，可能会直连并反复 reconnect。优先在 shell 环境里显式设置代理变量；必要时再在 Linux 图形界面里设置系统网络代理。

Linux shell、Codex 插件使用的代理环境变量配置：

- [`linux_mihomo/.codex/.env`](./.codex/.env)
- [`bashrc/.bashrc`](./bashrc/.bashrc)

上述模板及远程同步使用的 [`proxy_setting.sh`](./mihomo-config-editor/static/proxy_setting.sh) 均通过 `NO_PROXY` / `no_proxy` 包含 `localhost,127.0.0.1,::1,10.0.0.0/8,192.168.0.0/16`，让回环地址和这两个私网网段绕过环境变量指定的代理。更新模板后，需重新合并本机配置或在配置编辑器中重新同步远程主机，再启动需要使用代理的终端或应用。

Linux 图形界面代理设置：

![Linux 网络代理手动设置](./linux_setting/linux-network-proxy-manual-settings.png)

其中 HTTP 代理和 HTTPS 代理使用 `127.0.0.1`、端口 `7890`。如果需要填写 Socks 主机，`mixed-port: 7890` 也可以使用 `127.0.0.1`、端口 `7890`；如果不使用 Socks，可以留空。

节点的日常切换是在 MetaCubeXD 图形界面里完成的，不需要手动改 YAML 里的 `proxy-groups`。确认 Mihomo 服务和 UI 都已启动后，在浏览器打开：

```text
http://<mihomo所在机器的IP>:9090/ui/
```

进入 MetaCubeXD 的 `代理` / `Proxies` 页面，找到策略组 `节点选择`，默认使用 `自动选择`。需要优先使用良心云的新加坡节点时，可改选 `良心云-兜底`。

配置里有：

```yaml
profile:
  store-selected: true
```

所以在 MetaCubeXD 里选过的策略会被记住，服务重启后通常仍沿用上次选择。

### 8.3 顶层选择

`节点选择` 是 MetaCubeXD 里需要操作的主要策略组。规则里的 OpenAI / ChatGPT 相关域名，以及最后的 `MATCH` 兜底流量，都会走 `节点选择`：

```yaml
- DOMAIN-SUFFIX,openai.com,节点选择
- DOMAIN-SUFFIX,chatgpt.com,节点选择
- DOMAIN-SUFFIX,oaistatic.com,节点选择
- DOMAIN-SUFFIX,oaiusercontent.com,节点选择
- MATCH,节点选择
```

首次启动默认使用 `自动选择`。可按用途切换策略。

| 策略组 | 选择范围 |
| --- | --- |
| `自动选择` | 比较 `良心云-自动`、`魔戒-自动` 和 `XDL-自动` 的检测结果 |
| `良心云-XDL-自动` | 直接在良心云和 5 个 XDL 来源中测速 |
| `良心云-兜底`、`魔戒-兜底` | 在同一家订阅中按地区顺序回退 |
| `故障转移` | 按顺序使用两家远程订阅的节点，不包含 XDL |
| `全部节点` | 手选来源、节点或 `DIRECT` |

### 8.4 兜底组优先级

`良心云-兜底` 按 `良心云-自动-新加坡` → `良心云-自动-日本` → `良心云-自动-美国` → `良心云-自动` 的顺序检查。`魔戒-兜底` 对魔戒订阅使用相同的地区顺序。各地区组按延迟自动选择可用节点。切换结果用于新连接。

### 8.5 节点筛选与健康检查

两家远程订阅在 provider 层按名称排除大陆、港澳台和订阅提示。XDL 在自动组中应用相同的过滤条件，`XDL-节点` 仍可手选原始节点。受控自动组和故障转移组使用 `REJECT` 兜底。

检测目标为 ChatGPT 页面，期望 HTTP 200，超时 8 秒。检测成功只说明页面可达，无法确认登录或对话功能。可通过以下 YAML 锚点统一调整参数。

| 锚点 | 默认值 | 用途 |
| --- | --- | --- |
| `ai_test_interval` | 30 秒 | provider 和直接检测节点的组 |
| `ai_parent_test_interval` | 10 秒 | `自动选择` 及两家订阅的地区兜底组复查子组 |
| `auto_tolerance` | 500 毫秒 | 所有 `url-test` 组的切换容差 |

## 9. 订阅更新说明

配置文件：`~/.config/mihomo/config.yaml`  
订阅提供者键名：`良心云`、`魔戒`

### 9.1 情况 1：订阅链接不变（只是节点内容更新）

当前已配置自动更新（`interval: 21600`，即每 6 小时自动拉取）。  
如果要立即更新，执行：

```bash
systemctl --user restart mihomo.service
```

### 9.2 情况 2：订阅链接变更（更换新 URL）

1. 修改 Mihomo 实际运行目录里的配置文件：

```bash
nano "$HOME/.config/mihomo/config.yaml"
```

需要更新以下字段：

- `proxy-providers.良心云.url`
- `proxy-providers.魔戒.url`

1. 校验配置：

```bash
mihomo -t -d "$HOME/.config/mihomo" -f "$HOME/.config/mihomo/config.yaml"
```

1. 重启服务：

```bash
# 修改配置文件以后先reload再重启
systemctl --user daemon-reload

systemctl --user restart mihomo.service
```

### 9.3 情况 3：增加一个订阅

在运行副本的 `proxy-providers` 中，放在定义好锚点的 `良心云` 之后。以下配置与其他 provider 同级，订阅每 6 小时刷新一次，节点检测沿用第 8.5 节的设置。

```yaml
  新订阅:
    type: http
    url: "<NEW_SUBSCRIPTION_URL>"
    path: ./providers/new-subscription.yaml
    interval: 21600
    exclude-filter: *ai_exclude_filter
    health-check: *ai_provider_health_check
```

在运行目录中替换 `<NEW_SUBSCRIPTION_URL>`。如果需要指定 `User-Agent`，可参考 `魔戒` 的 `header`。

1. 在 `proxy-groups` 中复制 `魔戒-节点`、`魔戒-自动`、`魔戒-故障转移`，将副本的组名和 `use` 中的 `魔戒` 改为 `新订阅`。如需按地区兜底，一并复制三个地区组和 `魔戒-兜底`，同步替换组内引用。
2. 在 `节点选择.proxies` 中追加需要手选的组，在 `全部节点.proxies` 中追加 `新订阅-节点`。
3. 要参加跨来源测速，在 `自动选择.proxies` 中追加 `新订阅-自动`。要参加跨来源故障转移，在 `故障转移.use` 中追加 provider 名 `新订阅`。

### 9.4 情况 4：减少一个订阅

以删除 `魔戒` 为例。

1. 从 `节点选择`、`全部节点`、`自动选择` 的 `proxies` 中删除所有 `魔戒-` 开头的引用，从 `故障转移.use` 中删除 `魔戒`。
2. 从 `proxy-groups` 删除 `魔戒-节点`、`魔戒-自动`、三个 `魔戒-自动-地区` 组、`魔戒-兜底` 和 `魔戒-故障转移`。
3. 从 `proxy-providers` 删除 `魔戒`。检查其余组的 `use` 和 `proxies`，确保没有悬空引用。

删除其他来源时，先将仍在使用的 YAML 锚点移到首次引用之前。例如，`良心云` 定义了共用过滤条件和健康检查参数，其地区组还定义了国家筛选条件。

### 9.5 修改后校验并重启

不管是增加、删除还是改订阅链接，修改后都建议先校验：

```bash
mihomo -t -d "$HOME/.config/mihomo" -f "$HOME/.config/mihomo/config.yaml"
```

校验通过后再重启：

```bash
systemctl --user daemon-reload
systemctl --user restart mihomo.service
```
