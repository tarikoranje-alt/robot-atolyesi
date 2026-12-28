#!/usr/bin/env python3
"""Robot Atölyesi: 2B fizik kum havuzu (GTK4 + WebKit penceresi). Oyun web/ klasöründe.

Makineler ~/Robotlarim/<ad>.json olarak saklanır; silinenler çöp kutusuna gider.
Test: RB_DATA=klasör (kayıtlar oraya), RB_SHOT=x.png, RB_JS='...', RB_JS_DELAY=sn
"""
import json
import os
import sys

import gi

gi.require_version("Gdk", "4.0")
gi.require_version("Gtk", "4.0")
gi.require_version("WebKit", "6.0")
from gi.repository import Gdk, Gio, GLib, Gtk, WebKit  # noqa: E402

APP_ID = "dev.tarik.RobotAtolyesi"
WEB = os.path.join(os.path.dirname(os.path.realpath(__file__)), "web")
TESTD = os.environ.get("RB_DATA")
KLASOR = TESTD or os.path.join(os.path.expanduser("~"), "Robotlarim")
OTO = os.path.join(TESTD or os.path.join(GLib.get_user_data_dir(), "robot-atolyesi"), ".oto.json" if TESTD else "oto.json")
SHOT = os.environ.get("RB_SHOT")


def oku(yol):
    try:
        with open(yol, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def yaz(yol, veri):
    try:
        os.makedirs(os.path.dirname(yol), exist_ok=True)
        with open(yol + ".tmp", "w", encoding="utf-8") as f:
            json.dump(veri, f, ensure_ascii=False)
        os.replace(yol + ".tmp", yol)
        return True
    except OSError as e:
        print("kaydedilemedi:", e, file=sys.stderr)
        return False


def makine_yolu(ad):
    ad = "".join(" " if c in "/\\" or ord(c) < 32 else c for c in str(ad)).lstrip(".").strip()
    return os.path.join(KLASOR, ad[:60] + ".json") if ad else None


def makineler():
    d = {}
    try:
        for x in os.listdir(KLASOR):
            if x.endswith(".json") and not x.startswith("."):
                v = oku(os.path.join(KLASOR, x))
                if isinstance(v, dict) and isinstance(v.get("model"), dict):
                    d[x[:-5]] = v
    except OSError:
        pass
    return d


class App(Gtk.Application):
    def __init__(self):
        super().__init__(application_id=APP_ID, flags=Gio.ApplicationFlags.NON_UNIQUE if TESTD else Gio.ApplicationFlags.DEFAULT_FLAGS)
        self.win = None

    def do_activate(self):
        if self.win:
            self.win.present()
            return
        self.win = Gtk.ApplicationWindow(application=self, title="Robot Atölyesi")
        self.win.set_default_size(1240, 800)
        self.win.set_icon_name(APP_ID)
        ucm = WebKit.UserContentManager()
        ucm.register_script_message_handler("robot", None)
        ucm.connect("script-message-received::robot", self._mesaj)
        bas = (f"window.ROBOT_MASAUSTU=true;window.ROBOT_KAYIT={json.dumps(makineler())};"
               f"window.ROBOT_OTO={json.dumps(oku(OTO))};")
        ucm.add_script(WebKit.UserScript.new(bas, WebKit.UserContentInjectedFrames.TOP_FRAME,
                                             WebKit.UserScriptInjectionTime.START, None, None))
        self.view = WebKit.WebView(user_content_manager=ucm)
        self.view.get_settings().set_enable_back_forward_navigation_gestures(False)
        bg = Gdk.RGBA()
        bg.parse("#ffffff")
        self.view.set_background_color(bg)
        self.view.connect("context-menu", lambda *a: True)
        self.view.load_uri("file://" + os.path.join(WEB, "index.html"))
        self.win.set_child(self.view)
        self.win.connect("close-request", self._kapaniyor)
        if SHOT:
            GLib.timeout_add(2500, self._test_js)
        self.win.present()

    def _mesaj(self, _ucm, value):
        try:
            m = json.loads(value.to_string())
            op = m.get("op")
        except (ValueError, AttributeError):
            return
        if op == "oto":
            yaz(OTO, m.get("veri"))
        elif op == "baslik":
            self.win.set_title(m.get("metin") or "Robot Atölyesi")
        elif op in ("kaydet", "sil"):
            yol = makine_yolu(m.get("ad", ""))
            if not yol:
                return
            if op == "kaydet":
                if not yaz(yol, m.get("veri")):
                    self._js("document.querySelector('#tost').textContent='Kaydedilemedi! Disk dolu olabilir.'")
            elif os.path.exists(yol):
                try:
                    Gio.File.new_for_path(yol).trash(None)
                except GLib.Error as e:
                    print("silinemedi:", e.message, file=sys.stderr)

    def _js(self, s, geri=None):
        self.view.evaluate_javascript(s, -1, None, None, None, geri)

    def _kapaniyor(self, *_):
        # son değişikliği de kaydet, sonra kapan
        self._js("ROBOT.otoSimdi()", lambda *a: GLib.timeout_add(80, self.quit))
        GLib.timeout_add(1500, self.quit)
        return True

    def _test_js(self):
        def bitti(v, r):
            try:
                print("JS", v.evaluate_javascript_finish(r).to_string(), flush=True)
            except GLib.Error as e:
                print("JS HATA", e.message, flush=True)
            GLib.timeout_add(int(float(os.environ.get("RB_JS_DELAY", "1")) * 1000), self._shot)
        self._js(os.environ.get("RB_JS", "1"), bitti)

    def _shot(self):
        def bitti(v, r):
            v.get_snapshot_finish(r).save_to_png(SHOT)
            print("SHOT", SHOT, flush=True)
            self.win.close()
        self.view.get_snapshot(WebKit.SnapshotRegion.VISIBLE, WebKit.SnapshotOptions.NONE, None, bitti)


if __name__ == "__main__":
    sys.exit(App().run(sys.argv[:1]))
