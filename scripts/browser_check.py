"""Walks the built site in a real browser. Usage: py scripts/browser_check.py http://localhost:8788"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1]
shots = Path("media/shots")
shots.mkdir(parents=True, exist_ok=True)
failed = []


def check(name, ok):
    print("ok  " if ok else "FAIL", name)
    if not ok:
        failed.append(name)


def shows(page, text):
    try:
        page.get_by_text(text).first.wait_for(timeout=3000)
        return True
    except Exception:
        return False


# The browser's own speech is replaced, so the check also runs on a computer without sound.
FAKE = """
window.__spoken = [];
Object.defineProperty(window, 'speechSynthesis', {value: {cancel() {}, getVoices: () => [], speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), window.__slow || 30); }}});
window.SpeechSynthesisUtterance = function (text) { this.text = text; };
window.SpeechRecognition = window.webkitSpeechRecognition = class {
  start() { window.__ear = this; }
  stop() { this.onend(); }
  abort() { this.onend(); }
};
window.say = (text) => { const e = window.__ear; window.__ear = null; e.onresult({results: [{isFinal: true, 0: {transcript: text}}]}); e.onend(); };
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script(FAKE)
    page.goto(base)

    def say(text):
        page.get_by_role("button", name="Tap to talk").click()
        page.wait_for_timeout(60)
        page.evaluate("t => say(t)", text)

    check("without a key the start page says it is not for students", shows(page, "not for students"))
    page.screenshot(path=shots / "1-start.png", full_page=True)
    page.get_by_role("button", name="Start talking").click()
    check("without a key the talk says it is not for students", shows(page, "not for students"))
    say("Good morning Margaret, my name is Asha. May I come in?")
    page.locator("li.margaret").first.wait_for()
    check("Margaret answers a spoken line", page.locator("li.margaret").count() == 1)
    page.get_by_role("button", name="Tap to talk").wait_for()
    check("her answer is read aloud", page.evaluate("__spoken.length") == 1)
    page.get_by_role("button", name="Show trainer view").click()
    check("trainer view names what was noticed", page.get_by_text("asked permission").count() == 1)
    page.screenshot(path=shots / "2-talk.png", full_page=True)

    page.get_by_role("button", name="Tap to talk").click()
    page.wait_for_timeout(60)
    page.evaluate("__ear.onerror({error: 'not-allowed'}); __ear.onend(); __ear = null")
    check("a blocked microphone is explained", "microphone is blocked" in page.locator("#heard").inner_text())

    page.get_by_role("button", name="Type instead").click()
    page.get_by_label("Say it in writing").fill("<img src=x onerror=alert(1)> Hurry up, you have to shower now")
    page.get_by_role("button", name="Send").dblclick()
    page.locator("li.margaret").nth(1).wait_for()
    check("a double click sends once", page.locator("li.student").count() == 2)
    check("typed markup stays text", page.locator("li img").count() == 0)
    page.get_by_role("button", name="Tap to talk").wait_for()

    check("the keyboard stays on the button after a turn", page.evaluate("document.activeElement.id") == "send")
    mic = page.get_by_role("button", name="Tap to talk")
    mic.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    check("the keyboard stays on the microphone button", page.evaluate("document.activeElement.id") == "mic")
    page.get_by_label("Say it in writing").fill("Take your time, Margaret")
    page.get_by_role("button", name="Send").click()
    page.locator("li.margaret").nth(2).wait_for()
    check("typing works while the microphone is open", page.get_by_text("Take your time, Margaret").count() == 1)
    mic.wait_for()
    check("whose turn it is gets announced", page.locator("#live").inner_text() == "Your turn")
    page.evaluate("__ear = null")

    say("I can't do this, I'm crying")
    page.get_by_text("Let's stop here for now").wait_for()
    check("distress stops the role play", page.locator("li.margaret").count() == 0)
    check("the trainer message is spoken", "trainer" in page.evaluate("__spoken.at(-1)"))
    page.screenshot(path=shots / "3-paused.png", full_page=True)
    page.get_by_role("button", name="End here").click()
    text = page.locator("main").inner_text()
    check("feedback covers the three areas", all(a in text for a in ("Communication", "Consent", "Dignity")))
    check("distressed words are not quoted", "crying" not in text)
    page.screenshot(path=shots / "4-feedback.png", full_page=True)

    page.get_by_role("button", name="Practise again").click()
    page.get_by_role("button", name="Start talking").click()
    check("a new talk starts empty", page.locator("li").count() == 0)
    page.route("**/api/turn", lambda r: r.abort())
    say("Hello Margaret")
    page.get_by_text("simpler built-in lines").wait_for()
    page.locator("li.margaret").first.wait_for()
    check("a lost connection does not stop the practice", page.locator("li.margaret").count() == 1)
    page.get_by_role("button", name="Tap to talk").wait_for()
    say("I'm having a panic attack")
    page.get_by_text("Let's stop here for now").wait_for()
    page.get_by_role("button", name="go back to Margaret").click()
    page.evaluate("__spoken.length = 0")
    page.get_by_role("button", name="I need a break").click()
    check("the break button speaks the trainer message", "trainer" in page.evaluate("__spoken.at(-1) || ''"))
    page.get_by_role("button", name="End here").click()
    check("the feedback sends a student who stopped to the trainer", page.get_by_text("please still talk to your trainer").count() == 1)
    check("distress is caught without a connection", True)

    # A real session: the server has a model. The answers are faked here, so no model is called.
    real = browser.new_page(viewport={"width": 390, "height": 844})
    real.on("pageerror", lambda e: errors.append(str(e)))
    real.add_init_script(FAKE)
    real.route("**/api/mode", lambda r: r.fulfill(json={"model": True}))
    real.route("**/api/turn", lambda r: r.abort())
    real.goto(base)

    def write(text):
        real.get_by_label("Say it in writing").fill(text)
        real.get_by_role("button", name="Send").click()

    def lines(who):
        return real.locator(f"li.{who}").count()

    check("with a model there is no demo warning", "not for students" not in real.locator("main").inner_text())
    real.get_by_role("button", name="Start talking").click()
    real.get_by_role("button", name="Type instead").click()
    write("Hello Margaret")
    check("a lost connection pauses the talk and says so", shows(real, "connection to the model is lost"))
    check("Margaret does not answer and the line is kept", lines("margaret") == 0 and lines("student") == 1 and shows(real, "Hello Margaret"))
    check("nothing new can be said while paused", real.get_by_label("Say it in writing").count() == 0 and real.get_by_role("button", name="Tap to talk").count() == 0)
    real.screenshot(path=shots / "5-lost.png", full_page=True)

    # The server is there but its model is not.
    real.unroute("**/api/turn")
    real.route("**/api/turn", lambda r: r.fulfill(json={"session": r.request.post_data_json["session"], "reply": None, "offline": False, "lost": True}))
    real.get_by_role("button", name="Try again").click()
    real.locator("#retry[aria-disabled=false]").wait_for()
    check("trying again while it is still down keeps one line", lines("margaret") == 0 and lines("student") == 1)
    real.unroute("**/api/turn")

    # The model is back: the server's own answer, marked as coming from a model.
    def answered(route):
        route.fulfill(json={**route.fetch().json(), "offline": False})

    real.route("**/api/turn", answered)
    real.get_by_role("button", name="Try again").click()
    real.locator("li.margaret").first.wait_for()
    check("try again sends the kept line once", lines("student") == 1 and lines("margaret") == 1)

    real.route("**/api/turn", lambda r: r.abort())
    write("Shall we sit for a minute?")
    real.get_by_role("button", name="Try again").wait_for()
    real.get_by_role("button", name="I need a break").click()
    check("a break works while the connection is lost", shows(real, "Let's stop here for now"))
    real.get_by_role("button", name="go back to Margaret").click()
    real.get_by_role("button", name="Finish").click()
    check("a line that was never heard is not marked", "Shall we sit" not in real.locator("main").inner_text())

    wide = page.evaluate("document.documentElement.scrollWidth > innerWidth")
    check("no sideways scroll on a phone", not wide)
    real = [e for e in errors if "ERR_FAILED" not in e]
    check(f"no console errors {real}", not real)
    browser.close()
sys.exit(1 if failed else 0)
