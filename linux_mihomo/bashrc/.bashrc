# Template only: configure real values locally; do not commit them.
# 解决codex插件reconnect且必须开tun的问题
# Cursor 的远程 extensionHost 是以 --useHostProxy=false 启动的，所以它没有继承宿主代理设置。Codex 又没有自己的代理环境变量，于是就直连了 所以只能通过配置环境变量解决
# 同时配置大小写和 ALL_PROXY，更稳一点

export HTTP_PROXY="http://<MIHOMO_LAN_IP>:<MIHOMO_MIXED_PORT>"
export HTTPS_PROXY="http://<MIHOMO_LAN_IP>:<MIHOMO_MIXED_PORT>"
export ALL_PROXY="socks5://<MIHOMO_LAN_IP>:<MIHOMO_MIXED_PORT>"

export http_proxy="http://<MIHOMO_LAN_IP>:<MIHOMO_MIXED_PORT>"
export https_proxy="http://<MIHOMO_LAN_IP>:<MIHOMO_MIXED_PORT>"
export all_proxy="socks5://<MIHOMO_LAN_IP>:<MIHOMO_MIXED_PORT>"

export NO_PROXY="localhost,127.0.0.1,::1,10.0.0.0/8,192.168.0.0/16"
export no_proxy="localhost,127.0.0.1,::1,10.0.0.0/8,192.168.0.0/16"
