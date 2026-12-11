"""Drive the PillPath WebView on the Android emulator over Chrome devtools (adb forward to port 9334)."""
import json, subprocess, sys, time, urllib.request
import websocket

ADB = r"V:\android-sdk\platform-tools\adb.exe"
DEV = "emulator-5554"


def adb(*args, check=True):
    return subprocess.run([ADB, "-s", DEV, *args], capture_output=True, text=True, check=check).stdout


def connect(port=9334):
    pid = adb("shell", "pidof", "ai.pillpath").strip()
    adb("forward", f"tcp:{port}", f"localabstract:webview_devtools_remote_{pid}")
    pages = [t for t in json.load(urllib.request.urlopen(f"http://localhost:{port}/json")) if t["type"] == "page"]
    return websocket.create_connection(pages[0]["webSocketDebuggerUrl"], timeout=120, suppress_origin=True)


_ws = None
_id = 0


def js(expr):
    global _ws, _id
    if _ws is None:
        _ws = connect()
    _id += 1
    _ws.send(json.dumps({"id": _id, "method": "Runtime.evaluate", "params": {"expression": expr, "awaitPromise": True, "returnByValue": True}}))
    while True:
        m = json.loads(_ws.recv())
        if m.get("id") == _id:
            r = m["result"]
            if "exceptionDetails" in r:
                raise RuntimeError(r["exceptionDetails"])
            return r.get("result", {}).get("value")


def center(selector_js):
    """selector_js: JS expression returning an Element. Returns device-pixel centre (x, y)."""
    r = js(f"(() => {{ const e = {selector_js}; e.scrollIntoView({{block:'nearest'}}); const b = e.getBoundingClientRect(); return [b.x + b.width/2, b.y + b.height/2, devicePixelRatio]; }})()")
    x, y, dpr = r
    return int(x * dpr), int(y * dpr + top())


_top = None


def top():
    global _top
    if _top is None:
        # the WebView sits between the status bar and the 3-button navigation bar (48 dp)
        h = js("innerHeight * devicePixelRatio")
        screen_h = int(adb("shell", "wm", "size").split(":")[-1].strip().split("x")[1])
        nav = 63 * 420 // 160  # 3-button nav bar ~48dp
        _top = max(0, screen_h - nav - int(h))
    return _top


def by_text(text, tag="*"):
    t = json.dumps(text)
    return f"[...document.querySelectorAll('{tag}')].filter(e => e.offsetParent && e.textContent.trim().startsWith({t})).sort((a,b)=>a.textContent.length-b.textContent.length)[0]"


def tap_text(text, tag="*"):
    x, y = center(by_text(text, tag))
    adb("shell", "input", "tap", str(x), str(y))


def tap(x, y):
    adb("shell", "input", "tap", str(x), str(y))


def swipe(y1, y2, ms=900, x=540):
    adb("shell", "input", "swipe", str(x), str(y1), str(x), str(y2), str(ms))


def shot(path):
    with open(path, "wb") as f:
        f.write(subprocess.run([ADB, "-s", DEV, "exec-out", "screencap", "-p"], capture_output=True, check=True).stdout)


if __name__ == "__main__":
    print(js(sys.argv[1]))

