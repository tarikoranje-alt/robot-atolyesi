#!/bin/bash
# Robot Atölyesi uygulamasını uygulama menüsüne ekler.
set -e
D=$(cd "$(dirname "$0")" && pwd)
APPS=~/.local/share/applications
ICONS=~/.local/share/icons/hicolor/scalable/apps
mkdir -p "$APPS" "$ICONS" ~/.local/bin
chmod +x "$D/robot.py"
cp "$D/icon.svg" "$ICONS/dev.tarik.RobotAtolyesi.svg"
ln -sf "$D/robot.py" ~/.local/bin/robot-atolyesi
cat > "$APPS/dev.tarik.RobotAtolyesi.desktop" <<E
[Desktop Entry]
Type=Application
Name=Robot Atölyesi
GenericName=Fizik oyunu
Comment=Motor, piston ve pille kendi robotunu yap
Exec=python3 $D/robot.py
Icon=dev.tarik.RobotAtolyesi
Terminal=false
Categories=Game;
Keywords=robot;motor;fizik;sandbox;makine;
StartupNotify=true
StartupWMClass=dev.tarik.RobotAtolyesi
E
update-desktop-database "$APPS" 2>/dev/null || true
# simge önbelleği tutma: eskiyince yeni simgeleri gizliyor
rm -f ~/.local/share/icons/hicolor/icon-theme.cache; touch ~/.local/share/icons/hicolor
echo "kuruldu: uygulama menüsünde 'Robot Atölyesi'"
