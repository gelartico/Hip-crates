"""Run after starting the app, with playwright and its WebKit browser installed:
BASE_URL=http://localhost:3000 python3 tests/mobile_scroll.py
"""
import os
from playwright.sync_api import sync_playwright, expect

PROFILES = [(320, 568), (375, 667), (390, 844), (430, 932)]


def check_end(page, selector, *, long=False):
    """Only move the document. Locator.scroll_into_view would mask nested traps."""
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(80)
    page.evaluate("window.scrollBy(0, document.scrollingElement.scrollHeight)")
    page.wait_for_timeout(120)
    result = page.locator(selector).last.evaluate("""el => {
      const doc = document.scrollingElement;
      const r = el.getBoundingClientRect();
      const y = r.bottom - 3;
      const hit = document.elementFromPoint(r.left + r.width/2, y);
      return {
        scrolled: doc.scrollTop, width: doc.scrollWidth, viewport: doc.clientWidth,
        bottom: r.bottom, height: visualViewport.height + visualViewport.offsetTop,
        visible: el.contains(hit), locked: getComputedStyle(doc).overflowY === 'hidden',
        nested: [...document.querySelectorAll('main, main *')].filter(n =>
          n.clientHeight && n.scrollHeight > n.clientHeight + 1 &&
          /auto|scroll/.test(getComputedStyle(n).overflowY)).map(n => n.className)
      };
    }""")
    assert not result['locked'] and not result['nested'], (selector, result)
    assert result['width'] <= result['viewport'], (selector, result)
    assert result['bottom'] <= result['height'] and result['visible'], (selector, result)
    if long:
        assert result['scrolled'] > 0, (selector, result)


def run(browser, width, height, profile):
    p = browser.new_page(**{**profile, 'viewport':{'width':width,'height':height},
                             'screen':{'width':width,'height':height}}, reduced_motion='reduce' if width == 320 else 'no-preference')
    p.set_default_timeout(4000)
    p.goto(os.getenv('BASE_URL', 'http://localhost:3000'), wait_until='domcontentloaded')
    def click(label):
        p.get_by_role('button', name=label, exact=True).first.click()

    # Stress a long reception, even on the largest profile, without altering case data.
    p.locator('.reception section').evaluate("el => el.style.paddingBlock = '60vh'")
    check_end(p, '.reception .shift-actions button', long=True)
    p.locator('.reception section').evaluate('el => el.style.removeProperty("padding-block")')
    click('Otros módulos')
    p.get_by_title('Cerrar', exact=True).first.click()
    check_end(p, '.reception .shift-actions button')
    click('Empezar guardia')
    if width == 320:
        assert not p.evaluate("document.getAnimations().some(a => a.playState === 'running')")
    click('Saltar')
    click('Cómo jugar')
    click('Siguiente')
    click('Siguiente')
    click('Entendido')
    click('Entrevista')
    field = p.get_by_placeholder('Escribe una pregunta…')
    for _ in range(4):
        field.fill('¿Desde cuándo tiene fiebre?')
        click('Preguntar')
        expect(field).to_be_enabled()
    check_end(p, '.entry-body', long=True)

    # Simulate an overlay keyboard without shrinking the layout viewport.
    field.fill('Pregunta pendiente')
    p.evaluate("""() => {
      const v = window.visualViewport;
      Object.defineProperty(v, 'height', {configurable:true, value:innerHeight - 245});
      v.dispatchEvent(new Event('resize'));
    }""")
    check_end(p, '.suggestions button', long=True)
    for element in [field, p.get_by_role('button', name='Preguntar')]:
        assert element.evaluate("""el => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= visualViewport.height &&
            el.contains(document.elementFromPoint(r.left + r.width/2,r.bottom-3));
        }""")
    p.evaluate("delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize'))")
    field.blur()
    click('Estudios')
    order = p.get_by_placeholder('Solicitar estudio…').filter(visible=True)
    order.fill('Hemograma')
    click('Conducta')
    click('Estudios')
    expect(order).to_have_value('Hemograma')
    order.press('Enter')
    expect(p.locator('.study-state strong').first).to_have_text('Listo')
    click('Rx Tórax')
    close = p.get_by_title('Cerrar Visor Radiológico')
    expect(close).to_be_visible()
    assert close.evaluate('''el => {
      const r=el.getBoundingClientRect();
      return r.right <= innerWidth && el.contains(document.elementFromPoint(r.left+8,r.top+8))
    }''')
    close.click()
    check_end(p, '.order-view:not([hidden]) h4', long=True)
    click('Conducta')
    check_end(p, '.order-view:not([hidden]) h4')
    p.set_viewport_size({'width':width,'height':height-230})
    plan = p.get_by_placeholder('Indicar fármaco o medida…')
    plan.focus()
    check_end(p, '.order-view:not([hidden]) h4', long=True)
    plan.blur()
    p.set_viewport_size({'width':width,'height':height})
    click('Entrevista')
    expect(field).to_have_value('Pregunta pendiente')
    click('Entregar mi caso')
    click('Seguir atendiendo')
    check_end(p, '.entry.event', long=True)
    click('Conducta')
    click('Administrar')
    expect(p.locator('.entry.event b').last).to_have_text('Conducta')
    click('Entregar mi caso')
    click('Confirmar entrega')
    expect(p.locator('.outcome strong')).to_have_text('33%')
    p.locator('.decisions summary').click()
    check_end(p, '.review section:last-child p:last-child', long=True)
    click('Reintentar caso')
    click('Empezar guardia')
    expect(p.locator('.entry')).to_have_count(1)
    print('WebKit', width, height, 'OK', flush=True)
    p.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        webkit = playwright.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
        for profile in PROFILES:
            run(webkit, *profile, playwright.devices['iPhone 13'])
        webkit.close()
