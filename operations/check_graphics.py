"""Check WebGL recovery and room lighting selection using a local Chromium tab."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# The fixture renderer uses an offscreen canvas. Keep a reference in the
# test tab only, without adding a testing interface to the viewer.
TRACK = """
const get = HTMLCanvasElement.prototype.getContext;
const contexts = new Set();
HTMLCanvasElement.prototype.getContext = function(...args) {
  const gl = get.apply(this, args);
  if (args[0] === 'webgl2' && gl) contexts.add(gl);
  return gl;
};
window.lose = id => {
  const gl = [...contexts].find(c => id ? c.canvas.id === id : !c.canvas.isConnected);
  const ext = gl.getExtension('WEBGL_lose_context');
  if (!ext) throw Error('WEBGL_lose_context is required');
  window.recover = () => ext.restoreContext();
  ext.loseContext();
};
"""


def check(page, base):
    page.add_init_script(TRACK)
    page.goto(base + '/operations/?lang=en&role=desk#meeting')
    page.wait_for_selector('#mtScene')
    page.click('#mtCompare')
    delta = page.inner_text('#mtDelta')
    page.evaluate("lose('mtScene')")
    page.wait_for_selector('#mtPlanView')
    assert page.is_visible('#mtWipe') and page.inner_text('#mtDelta') == delta
    page.click('#mtBack')
    page.click('#meetingOpen')
    page.wait_for_selector('#mtPlan:disabled')
    assert page.is_visible('#mtPlanView')
    page.evaluate('recover()')
    page.click('#mtPlan')
    page.wait_for_selector('#mtScene')
    assert page.inner_text('#mtDelta') == delta

    page.goto(base + '/lighting/twin.html?lang=en&space=52#inside')
    page.wait_for_selector('.stage[data-renderer="webgl"]')
    page.click('#sunTraceOpen')
    page.select_option('#traceBlind', '.12')
    page.wait_for_function("parseFloat(document.querySelector('#roomNow').textContent) > 100")
    power = page.inner_text('#roomNow')
    page.evaluate('lose()')
    page.wait_for_selector('.stage[data-renderer="canvas"]')
    assert page.inner_text('#roomNow') == power
    page.evaluate('recover()')
    page.wait_for_selector('.stage[data-renderer="webgl"]')
    assert page.inner_text('#roomNow') == power

    page.goto(base + '/lighting/twin.html?lang=en&space=45&lamp=42&sun=1#inside')
    page.wait_for_selector('#traceFixture')
    assert page.input_value('#room') == '45'
    assert page.locator('#traceFixture option').count() == 84
    assert page.input_value('#traceFixture') == '42'
    desktop = page.viewport_size
    page.set_viewport_size({'width': 390, 'height': 844})
    page.select_option('#traceFixture', '84')
    page.wait_for_function("document.querySelector('#traceLamp').textContent.startsWith('L84 ')")
    page.set_viewport_size({'width': 844, 'height': 390})
    selected = page.locator('#traceLights button[aria-pressed=true]')
    selected.wait_for()
    page.wait_for_function("""() => {
        const chart = document.querySelector('#traceLights')
        const light = chart.querySelector('[aria-pressed=true]')
        if (!light || light.dataset.index !== '83') return false
        const a = chart.getBoundingClientRect(), b = light.getBoundingClientRect()
        return b.left >= a.left - 1 && b.right <= a.right + 1
    }""")
    page.select_option('#room', '52')
    page.wait_for_function("document.querySelector('#traceFixture').length === 7")
    assert 1 <= int(page.input_value('#traceFixture')) <= 7
    page.set_viewport_size(desktop)

    page.goto(base + '/campus/fleet.html?lang=en#estate')
    page.wait_for_selector('#estate[data-engine="3d"]')
    page.click('#esFloor')
    page.click('#esAction')
    zone = page.inner_text('#esName')
    page.evaluate("lose('esScene')")
    page.wait_for_selector('#estate[data-engine="2d"]')
    assert page.inner_text('#esName') == zone
    page.click('#esAction')
    assert page.evaluate("restored.has('B-02-09')")


if __name__ == '__main__':
    handler = partial(Handler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch()
        try:
            check(browser.new_page(), f'http://127.0.0.1:{server.server_port}')
        finally:
            browser.close()
            server.shutdown()
    print('Meeting, lighting and campus state survived context loss.')
