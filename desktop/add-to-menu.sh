#!/bin/sh
# 把《地底邮差》加进当前用户的应用菜单；加 --remove 参数则移除
here=$(cd "$(dirname "$0")" && pwd)
f="${XDG_DATA_HOME:-$HOME/.local/share}/applications/deep-courier.desktop"
if [ "$1" = "--remove" ]; then rm -f "$f"; echo "已从应用菜单移除"; exit 0; fi
mkdir -p "$(dirname "$f")"
cat > "$f" <<END
[Desktop Entry]
Type=Application
Name=地底邮差
Name[en]=Deep Courier
Comment=寄往井底的信
Exec="$here/DeepCourier"
Icon=$here/icon.png
Terminal=false
Categories=Game;
StartupWMClass=DeepCourier
END
echo "已加入应用菜单：$f"
