"""Run after starting the app, with playwright and its WebKit browser installed:
BASE_URL=http://localhost:3000 python3 tests/mobile_scroll.py
"""
import os
from playwright.sync_api import sync_playwright, expect
from tutorial import practice, locked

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

    def hidden_diagnosis():
        import re
        assert not re.search(r'neumon[ií]|neumococ|pneumon|\bNAC\b', p.locator('body').inner_text(), re.I)
        assert p.evaluate('document.scrollingElement.scrollWidth <= innerWidth')

    p.locator('.cover section').evaluate("el => el.style.paddingBlock = '60vh'")
    check_end(p, '.cover button', long=True)
    p.locator('.cover section').evaluate('el => el.style.removeProperty("padding-block")')
    hidden_diagnosis()
    click('Jugar guardia')
    locked(p)
    practice(p)
    p.reload()
    click('Jugar guardia')
    expect(p.locator('.launch')).to_contain_text('Solo hay una misión')
    click('Elegir sistema')
    expect(p.get_by_text('Próximamente')).to_have_count(4)
    expect(p.locator('.upcoming button')).to_have_count(0)
    click('Respiratorio')
    expect(p.locator('.option')).to_have_count(1)
    hidden_diagnosis()
    click('Una puntada al respirar Inicial')
    expect(p.locator('h1')).to_have_text('Recibir paciente')
    hidden_diagnosis()
    click('Volver al selector')
    click('Caso aleatorio')
    expect(p.locator('h1')).to_have_text('Recibir paciente')
    expect(p.locator('h2')).to_have_text('Una puntada al respirar')
    expect(p.locator('body')).not_to_contain_text('Borrador')
    assert 'revision' not in p.url
    click('Atender')
    if width == 320:
        assert not p.evaluate("document.getAnimations().some(a => a.playState === 'running')")
    click('Saltar')
    click('Cómo jugar')
    click('Saltar')
    hidden_diagnosis()
    click('¿Desde cuándo tiene la fiebre?')
    expect(p.locator('.feedback')).to_contain_text('48 horas')
    click('Explorar')
    click('Pulmones')
    expect(p.locator('.feedback')).to_contain_text('Matidez')
    check_end(p,'.exams button')
    click('Ordenar')
    check_end(p, '.choices button')
    p.get_by_text('Hemograma',exact=False).first.click()
    p.locator('.feedback button').click()
    expect(p.locator('.subpage')).to_contain_text('16,800')
    hidden_diagnosis()
    check_end(p,'.back')
    click('Volver al box')
    # Opening a finished study again must not charge time or resources.
    p.locator('.choices button').filter(has_text='Hemograma').click()
    expect(p.locator('.subpage')).to_contain_text('16,800')
    click('Volver al box')
    p.get_by_text('Rx de tórax').first.click()
    p.locator('.feedback button').click()
    click('Ver radiografía')
    close = p.get_by_title('Cerrar Visor Radiológico')
    expect(close).to_be_visible()
    hidden_diagnosis()
    assert close.evaluate("""el => {
      const r=el.getBoundingClientRect();
      return r.right <= innerWidth && el.contains(document.elementFromPoint(r.left+8,r.top+8))
    }""")
    close.click()
    check_end(p,'.back')
    click('Volver al box')
    click('Conductas')
    check_end(p,'.choices button')
    p.get_by_text('Oxígeno nasal').first.click()
    expect(p.locator('.feedback')).to_contain_text('91 → 96')
    click('Ficha y registro')
    expect(p.locator('.logbook')).to_contain_text('91 → 96')
    expect(p.locator('.logbook')).to_contain_text('48 horas')
    expect(p.locator('.logbook')).to_contain_text('Matidez')
    expect(p.locator('.subpage')).to_contain_text('08:36 · Eficiencia 82/100')
    hidden_diagnosis()
    check_end(p,'.back',long=True)
    click('Volver al box')
    click('Resolver')
    deliver = p.get_by_role('button',name='Confirmar entrega')
    expect(deliver).to_be_disabled()
    click('Infección pulmonar')
    expect(deliver).to_be_disabled()
    click('Tratar la infección')
    click('Volver al box')
    click('Resolver')
    hidden_diagnosis()
    click('Confirmar entrega')
    expect(p.locator('.report > h2')).to_contain_text('Neumonía')
    expect(p.locator('.grade strong')).to_have_text('33%')
    p.get_by_text('Rúbrica completa').click()
    check_end(p, '.report button', long=True)
    click('Reintentar guardia')
    hidden_diagnosis()
    expect(p.locator('.telemetry')).to_contain_text('91')
    click('Ficha y registro')
    expect(p.locator('.logbook li')).to_have_count(1)
    click('Volver al box')
    field = p.get_by_placeholder('Escribe una pregunta…')
    field.fill('¿Desde cuándo tiene fiebre?')
    click('Ordenar')
    click('Hablar')
    expect(field).to_have_value('¿Desde cuándo tiene fiebre?')
    field.focus()
    p.evaluate("""() => {
      const v = window.visualViewport;
      Object.defineProperty(v, 'height', {configurable:true, value:innerHeight - 245});
      v.dispatchEvent(new Event('resize'));
    }""")
    check_end(p, '.choices button')
    for element in [field, p.get_by_role('button', name='Preguntar')]:
        assert element.evaluate("""el => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= visualViewport.height &&
            el.contains(document.elementFromPoint(r.left + r.width/2,r.bottom-3));
        }""")
    click('Preguntar')
    expect(p.locator('.feedback')).to_contain_text('48 horas')
    p.evaluate("delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize'))")
    field.blur()
    check_end(p,'.choices button')
    p.set_viewport_size({'width':width,'height':height-230})
    field.focus()
    check_end(p, '.choices button')
    field.blur()
    p.set_viewport_size({'width':width,'height':height})
    click('Resolver')
    click('Origen cardíaco')
    click('Dar soporte respiratorio')
    click('Confirmar entrega')
    expect(p.locator('.grade strong')).to_have_text('0%')
    expect(p.locator('.report')).to_contain_text('Intento anterior: 33%')
    expect(p.locator('.report')).to_contain_text('Infección pulmonar → Tratar la infección')
    click('Reintentar guardia')
    click('Ordenar')
    click('Conductas')
    for drug, change in [('Ceftriaxona','104 → 88'), ('Paracetamol','7 → 2'), ('Oxígeno nasal','91 → 96')]:
        p.locator('.choices button').filter(has_text=drug).click()
        expect(p.locator('.feedback')).to_contain_text(change)
        hidden_diagnosis()
    click('Resolver')
    p.get_by_label('Hipótesis', exact=True).fill('Infección')
    p.get_by_label('Siguiente paso', exact=True).fill('Reevaluar')
    click('Confirmar entrega')
    expect(p.locator('.grade strong')).to_have_text('100%')
    expect(p.locator('.report')).to_contain_text('Infección → Reevaluar')
    click('Reintentar guardia')
    click('Ordenar')
    click('Conductas')
    p.locator('.choices button').filter(has_text='Alta sin estabilización').click()
    expect(p.locator('.feedback')).to_contain_text('91 → 84')
    hidden_diagnosis()
    print(browser.browser_type.name, width, height, 'OK', flush=True)
    p.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        webkit = playwright.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
        for profile in PROFILES:
            run(webkit, *profile, playwright.devices['iPhone 13'])
        webkit.close()
        desktop = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'))
        run(desktop, 1280, 800, {})
        desktop.close()
