"""Record the PillPath demo scenes on the Android emulator (airplane mode on). Output: video/public/clips/*.webm"""
import sys, time
import emu

OUT = r"V:\pillpath\video\public\clips"
LEAD = 5  # host recorder lags a few seconds; trimmed in the edit


def start(name):
    emu.adb("emu", "screenrecord", "start", "--time-limit", "60", "--fps", "30", fr"{OUT}\{name}.webm")
    time.sleep(LEAD)


def stop():
    time.sleep(3)
    emu.adb("emu", "screenrecord", "stop")
    time.sleep(3)


def home(hash_="#/"):
    emu.adb("shell", "input", "keyevent", "111")  # escape: closes the keyboard if open
    emu.js(f"location.hash='{hash_}'")
    time.sleep(1)
    emu.js("scrollTo(0,0)")
    time.sleep(1)


def today():
    home(); start("today")
    emu.swipe(1900, 1100, 1600); time.sleep(2.5)
    emu.swipe(1900, 1100, 1600); time.sleep(2.5)
    emu.swipe(1900, 1100, 1600); time.sleep(2)
    stop()


def finding():
    home()
    emu.js("(() => { const e = " + emu.by_text("Strong effectGrapefruit") + "; scrollTo(0, e.getBoundingClientRect().top + scrollY - 260); })()")
    time.sleep(1.5)
    start("finding")
    emu.tap_text("Strong effectGrapefruit"); time.sleep(4)
    emu.swipe(1900, 1000, 1800); time.sleep(2.5)
    emu.swipe(1900, 1000, 1800); time.sleep(2)
    stop()


def doctors():
    home(); start("doctors")
    emu.tap_text("Doctors", "a"); time.sleep(3)
    emu.tap_text("Dr. Ken Patel"); time.sleep(3.5)
    emu.swipe(1900, 1000, 1800); time.sleep(2.5)
    emu.swipe(1900, 1000, 1800); time.sleep(2)
    stop()


def canhave():
    home(); start("canhave")
    emu.tap_text("Can he", "a"); time.sleep(2.5)
    emu.tap_text("St. John's wort", "button"); time.sleep(4)
    emu.swipe(1900, 1100, 1800); time.sleep(2.5)
    emu.swipe(1900, 1100, 1800); time.sleep(2)
    stop()


def map_():
    home(); start("map")
    emu.tap_text("Map", "a"); time.sleep(4)
    x, y = emu.center("[...document.querySelectorAll('svg text')].find(t => t.textContent.trim() === 'sertraline')")
    emu.tap(x, y); time.sleep(4)
    stop()


def boot():
    emu.adb("shell", "am", "force-stop", "ai.pillpath"); time.sleep(1)
    emu.adb("emu", "screenrecord", "start", "--time-limit", "60", "--fps", "30", fr"{OUT}\boot.webm")
    time.sleep(2)
    emu.adb("shell", "am", "start", "-n", "ai.pillpath/.MainActivity")
    time.sleep(22)
    stop()
    emu._ws = None


if __name__ == "__main__":
    for n in sys.argv[1:]:
        {"today": today, "finding": finding, "doctors": doctors, "canhave": canhave, "map": map_, "boot": boot}[n]()
        print("recorded", n, flush=True)
