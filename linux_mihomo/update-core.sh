#!/usr/bin/env bash
# 检查或更新通过 amd64-v3 deb 安装的 Mihomo，更新后重启当前用户的服务。
# 无参数时更新，--check 仅检查版本，--help 显示用法。成功返回 0，失败返回非零值。
set -Eeuo pipefail
umask 077

mihomo_dir="${MIHOMO_DIR:-$HOME/.config/mihomo}"
repo='https://github.com/MetaCubeX/mihomo'
proxy=${MIHOMO_UPDATE_PROXY-${HTTPS_PROXY:-${https_proxy:-}}}
check_only=false
work_dir=''

# 输出用法和环境变量说明。无参数，成功返回 0。
usage() {
    cat <<'EOF'
用法：./update-core.sh [--check | --help]

默认获取官方最新稳定版，校验并安装 deb，恢复原有网络权限，重启用户服务。
--check  仅检查最新版本，不下载安装包、不安装、不重启。

请以运行 Mihomo 的普通用户执行；安装时会通过 sudo 请求管理员权限。
适用于已安装 amd64-v3 deb 且使用 mihomo.service 的 Linux 主机。
MIHOMO_DIR 指定锁文件和旧内核备份所在目录，默认为 $HOME/.config/mihomo。
优先使用 MIHOMO_UPDATE_PROXY，其次使用 HTTPS_PROXY 或 https_proxy。
未设置代理或代理下载失败时直连。显式设置 MIHOMO_UPDATE_PROXY 为空时只直连。
仅使用直连：MIHOMO_UPDATE_PROXY= ./update-core.sh
EOF
}

case "${1-}" in
    '') ;;
    --check) check_only=true ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; exit 2 ;;
esac
if (( $# > 1 )); then usage >&2; exit 2; fi
if (( EUID == 0 )); then
    echo '请使用当前普通用户执行，不要在脚本前加 sudo。' >&2
    exit 1
fi

# 退出时删除本次下载的临时目录。无参数，返回清理操作的退出状态。
cleanup() {
    if [[ -n "$work_dir" ]]; then rm -rf -- "$work_dir"; fi
}
trap cleanup EXIT
trap 'printf "更新失败（第 %s 行），请检查上方错误。\n" "$LINENO" >&2' ERR

for command in curl python3 dpkg dpkg-query flock; do
    command -v "$command" >/dev/null || {
        printf '缺少命令：%s\n' "$command" >&2
        exit 1
    }
done
mkdir -p -- "$mihomo_dir"
exec 9>"$mihomo_dir/.update-core.lock"
flock -n 9 || { echo '另一个更新任务正在运行。' >&2; exit 1; }
work_dir=$(mktemp -d "${TMPDIR:-/tmp}/mihomo-update.XXXXXXXX")

# 下载 HTTPS 资源，代理失败时尝试直连。
# 参数 1 为 HTTPS URL，参数 2 为本地目标文件路径。返回最终下载的退出状态。
download() {
    local url=$1 destination=$2
    local options=(--fail --location --silent --show-error --retry 2
        --connect-timeout 15 --max-time 180 --proto '=https' --proto-redir '=https')
    if [[ -n "$proxy" ]]; then
        if curl "${options[@]}" --proxy "$proxy" --noproxy '' \
            --output "$destination" "$url"; then
            return 0
        fi
        echo '代理下载失败，尝试直连……' >&2
    fi
    curl "${options[@]}" --proxy '' --noproxy '*' --output "$destination" "$url"
}

[[ $(dpkg --print-architecture) == amd64 ]] || {
    echo '此脚本仅适用于支持 amd64-v3 的 Linux 主机。' >&2
    exit 1
}
installed_version=$(dpkg-query -W -f='${Version}' mihomo)
echo '正在获取官方最新稳定版……'
download "$repo/releases/latest/download/version.txt" "$work_dir/version.txt"
latest_version=$(tr -d '\r\n' < "$work_dir/version.txt")
[[ "$latest_version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || {
    printf '官方版本信息无效：%s\n' "$latest_version" >&2
    exit 1
}
printf '已安装版本：%s\n最新稳定版：%s\n' "$installed_version" "$latest_version"
if dpkg --compare-versions "${installed_version#v}" ge "${latest_version#v}"; then
    echo '已安装最新版或更新版本，无需更新。'
    exit 0
fi
if "$check_only"; then
    echo '有新版可用。直接执行本脚本即可更新。'
    exit 0
fi

for command in sudo apt dpkg-deb sha256sum getcap setcap systemctl; do
    command -v "$command" >/dev/null || {
        printf '缺少命令：%s\n' "$command" >&2
        exit 1
    }
done
# 在安装前确认当前用户可以管理这项服务。
systemctl --user cat mihomo.service >/dev/null

# 与仓库提供的 amd64-v3 安装包保持一致，dpkg 的 amd64 标识不保证 CPU 支持 v3。
package="mihomo-linux-amd64-v3-${latest_version}.deb"
download "$repo/releases/expanded_assets/$latest_version" "$work_dir/assets.html"
digest=$(python3 - "$work_dir/assets.html" "$package" <<'PY'
import sys
from html.parser import HTMLParser
from pathlib import Path

class DigestParser(HTMLParser):
    """从发布页提取命令行第二个参数指定的安装包摘要，未匹配时 digest 为 None。"""

    digest = None

    def handle_starttag(self, tag, attrs):
        """按标签名字符串 tag 和属性键值对列表 attrs 匹配目标摘要，无返回值。"""
        attrs = dict(attrs)
        if tag == 'clipboard-copy' and attrs.get('aria-label') == (
            'Copy to clipboard digest for ' + sys.argv[2]
        ):
            self.digest = attrs.get('value', '')

parser = DigestParser()
parser.feed(Path(sys.argv[1]).read_text(encoding='utf-8'))
digest = parser.digest or ''
if not digest.startswith('sha256:'):
    sys.exit('未找到该安装包的官方 SHA256，停止更新。')
digest = digest[len('sha256:'):]
if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
    sys.exit('官方 SHA256 格式异常，停止更新。')
print(digest)
PY
)
printf '正在下载：%s\n' "$package"
download "$repo/releases/download/$latest_version/$package" "$work_dir/$package"
printf '%s  %s\n' "$digest" "$work_dir/$package" | sha256sum --check --status
[[ $(dpkg-deb -f "$work_dir/$package" Package) == mihomo ]]
[[ $(dpkg-deb -f "$work_dir/$package" Architecture) == amd64 ]]
package_version=$(dpkg-deb -f "$work_dir/$package" Version)
dpkg --compare-versions "${package_version#v}" eq "${latest_version#v}"

capabilities=$(getcap /usr/bin/mihomo | sed -E 's|^[^ ]+[[:space:]]+(=[[:space:]]+)?||')
mkdir -p -- "$mihomo_dir/backups"
backup_dir=$(mktemp -d "$mihomo_dir/backups/core-$(date +%Y%m%d-%H%M%S).XXXXXX")
cp --preserve=mode,timestamps /usr/bin/mihomo "$backup_dir/mihomo"
printf '%s\n' "$installed_version" > "$backup_dir/package-version.txt"
printf '%s\n' "$capabilities" > "$backup_dir/capabilities.txt"
printf '旧核心备份：%s\n' "$backup_dir"

sudo -v
sudo apt install -y "$work_dir/$package"
if [[ -n "$capabilities" ]]; then
    sudo setcap "$capabilities" /usr/bin/mihomo
fi
echo '正在重启 Mihomo，代理连接会短暂中断……'
systemctl --user restart mihomo.service
# 等待片刻，避免把刚启动就退出的服务误报为成功。
sleep 2
if ! systemctl --user is-active --quiet mihomo.service; then
    echo '服务未正常运行，请查看：journalctl --user -u mihomo.service -n 50' >&2
    exit 1
fi
dpkg --compare-versions "$(dpkg-query -W -f='${Version}' mihomo)" eq "$package_version"
/usr/bin/mihomo -v
echo '更新完成，刷新面板即可查看新版本。'
