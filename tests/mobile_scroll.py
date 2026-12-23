"""Run after starting the app, with playwright and its WebKit browser installed:
BASE_URL=http://localhost:3000 python3 tests/mobile_scroll.py
"""
import os
from playwright.sync_api import sync_playwright, expect
from tutorial import practice, selector

PROFILES = [(320, 568), (360, 760), (375, 667), (390, 844), (430, 932)]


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
    p.get_by_role('button',name='Jugar como invitado').first.click()
    def click(label):
        p.get_by_role('button', name=label, exact=True).first.click()

    def hidden_diagnosis():
        import re
        assert not re.search(r'neumon[ií]|neumococ|pneumon|\bNAC\b', p.locator('body').inner_text(), re.I)
        assert p.evaluate('document.scrollingElement.scrollWidth <= innerWidth')

    assert p.locator('.hub-hero h1').bounding_box()['width'] >= min(width * .6, 350)
    assert p.locator('.hub-hero .primary').bounding_box()['width'] >= min(width * .6, 350)
    p.locator('.hub-hero').evaluate("el => el.style.paddingBlock = '60vh'")
    check_end(p, '.progress-link', long=True)
    p.locator('.hub-hero').evaluate('el => el.style.removeProperty("padding-block")')
    hidden_diagnosis()
    click('Jugar guardia')
    selector(p)
    practice(p)
    p.reload()
    click('Jugar guardia')
    expect(p.locator('.launch')).not_to_contain_text('Solo hay una misión')
    click('Elegir sistema')
    expect(p.get_by_text('Próximamente')).to_have_count(1)
    expect(p.locator('.upcoming button')).to_have_count(0)
    click('Respiratorio')
    expect(p.locator('.option')).to_have_count(7)
    hidden_diagnosis()
    click('Una puntada al respirar Inicial')
    expect(p.locator('h1')).to_have_text('Recibir paciente')
    hidden_diagnosis()
    click('Volver al selector')
    click('Elegir sistema')
    click('Respiratorio')
    click('Una puntada al respirar Inicial')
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
    click('Estudios')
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
    expect(p.locator('.study-media,.study-empty')).to_have_count(0)
    p.locator('.feedback button').click()
    expect(p.locator('.subpage')).to_contain_text('Consolidación alveolar lobar en lóbulo inferior derecho')
    expect(p.locator('.study-media figcaption span')).to_have_text('RX · Imagen simulada')
    click('Ampliar imagen')
    click('Ampliar')
    expect(p.get_by_role('dialog')).to_contain_text('3×')
    click('Cerrar imagen')
    hidden_diagnosis()
    check_end(p,'.back')
    click('Volver al box')
    click('Decidir')
    expect(p.locator('body')).to_contain_text('Las conductas registradas se acumulan')
    expect(p.get_by_role('button',name='Finalizar guardia')).to_be_in_viewport()
    hypothesis=p.get_by_label('Hipótesis',exact=True)
    hypothesis.fill('En estudio')
    p.set_viewport_size({'width':width,'height':height-220})
    hypothesis.scroll_into_view_if_needed()
    expect(hypothesis).to_be_in_viewport(ratio=1)
    hypothesis.blur()
    p.set_viewport_size({'width':width,'height':height})
    click('Infección pulmonar')
    click('Explorar')
    click('Ir a Decidir')
    expect(p.get_by_label('Hipótesis',exact=True)).to_have_value('Infección pulmonar')
    oxygen = p.locator('.treatment').filter(has_text='Oxígeno nasal')
    oxygen.locator('strong').click()

    expect(p.locator('.submission li')).to_have_count(0)
    expect(p.locator('.telemetry')).to_contain_text('91')
    oxygen.locator('button').click()
    expect(oxygen).to_contain_text('Conducta registrada')
    expect(p.locator('.feedback')).to_contain_text('91 → 96')
    expect(oxygen.locator('button')).to_have_count(0)
    oxygen.evaluate('el => el.click()')
    expect(p.locator('.submission li')).to_have_count(1)
    click('Estudios')
    click('Decidir')
    expect(p.locator('body')).to_contain_text('Las conductas registradas se acumulan')
    expect(p.locator('.submission')).to_contain_text('Oxígeno nasal')
    expect(p.get_by_label('Hipótesis',exact=True)).to_have_value('Infección pulmonar')
    check_end(p,'.submission li')
    click('Ficha y registro')
    expect(p.locator('.logbook')).to_contain_text('91 → 96')
    expect(p.locator('.logbook')).to_contain_text('48 horas')
    expect(p.locator('.logbook')).to_contain_text('Matidez')
    expect(p.locator('.subpage')).to_contain_text('08:36 · Eficiencia 82/100')
    hidden_diagnosis()
    check_end(p,'.back',long=True)
    click('Volver al box')
    hidden_diagnosis()
    p.locator('.treatment').filter(has_text='Paracetamol').locator('strong').click()
    expect(p.locator('.submission li')).to_have_count(1)
    click('Finalizar guardia')
    expect(p.locator('.learning')).to_contain_text('Neumonía')
    expect(p.locator('.grade strong')).to_have_text('33%')
    expect(p.locator('.grade')).to_contain_text('1 de 3 criterios cumplidos')
    expect(p.locator('.report')).to_contain_text('Hipótesis · No se califica')
    p.get_by_text('Ver detalles').click()
    check_end(p, '.report button', long=True)
    click('Reintentar esta guardia')
    hidden_diagnosis()
    expect(p.locator('.telemetry')).to_contain_text('91')
    click('Ficha y registro')
    expect(p.locator('.logbook li')).to_have_count(1)
    click('Volver al box')
    field = p.get_by_placeholder('Escribe una pregunta…')
    field.fill('¿Desde cuándo tiene fiebre?')
    click('Estudios')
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
    # A study, a typed hypothesis and an unconfirmed selection earn nothing.
    p.route('**/api/chat',lambda r:r.fulfill(json={'reply':'Aplicada','actionDetected':'oxygen_therapy','vitalUpdates':{'oxygenSat':96}}))
    field.fill('Indico oxígeno')
    click('Preguntar')
    expect(p.locator('.feedback')).to_contain_text('no lo sé con seguridad')
    expect(p.locator('.telemetry')).to_contain_text('91')
    click('Estudios')
    p.locator('.choices button').filter(has_text='Hemograma').click()
    click('Decidir')
    expect(p.locator('body')).to_contain_text('Las conductas registradas se acumulan')
    p.get_by_label('Hipótesis',exact=True).fill('Oxígeno y paracetamol')
    p.locator('.treatment').filter(has_text='Oxígeno nasal').locator('strong').click()
    click('Finalizar guardia')
    expect(p.get_by_role('dialog')).to_contain_text('No registraste ninguna conducta')
    click('Volver a decidir')
    expect(p.locator('.submission li')).to_have_count(0)
    click('Finalizar guardia')
    click('Entregar igual')
    expect(p.locator('.report h1')).to_have_text('Sin responder')
    expect(p.locator('.grade strong')).to_have_text('0%')
    expect(p.locator('.report')).to_contain_text('Intento anterior · Oxígeno nasal')
    click('Reintentar esta guardia')
    click('Decidir')
    expect(p.locator('body')).to_contain_text('Las conductas registradas se acumulan')
    for drug, change in [('Ceftriaxona','104 → 88'), ('Paracetamol','7 → 2'), ('Oxígeno nasal','91 → 96')]:
        p.locator('.treatment').filter(has_text=drug).locator('button').click()
        expect(p.locator('.feedback')).to_contain_text(change)
        hidden_diagnosis()
    expect(p.locator('.submission li')).to_have_count(3)
    p.get_by_label('Hipótesis', exact=True).fill('Infección')
    click('Finalizar guardia')
    expect(p.locator('.grade strong')).to_have_text('100%')
    expect(p.locator('.grade')).to_contain_text('3 de 3 criterios cumplidos')
    click('Reintentar esta guardia')
    click('Decidir')
    expect(p.locator('body')).to_contain_text('Las conductas registradas se acumulan')
    click('Origen cardíaco')
    p.locator('.treatment').filter(has_text='Alta').locator('button').click()
    expect(p.locator('.feedback')).to_contain_text('91 → 84')
    hidden_diagnosis()
    click('Finalizar guardia')
    expect(p.locator('.report h1')).to_have_text('No acertada')
    expect(p.locator('.grade')).to_contain_text('0 de 3 criterios cumplidos')
    expect(p.locator('.report')).to_contain_text('Alta a domicilio')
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
