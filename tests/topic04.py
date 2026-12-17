"""Run against npm run build -- --mode revision served on BASE_URL."""
import os
import re
from playwright.sync_api import sync_playwright, expect
from mobile_scroll import check_end

cases = [
    ('¿Cuándo empezó?', 'en casa', 'Rx de tórax', 'Consolidación', 'Ceftriaxona y azitromicina', 'NAC'),
    ('¿Cuándo ingresó?', 'cuatro días', 'Revisar antecedentes', '90 días', 'Monoterapia bactericida IV', 'NAH'),
    ('¿Desde cuándo está intubada?', '96 horas', 'Aspirado endotraqueal', 'UFC/mL', 'Registrar recuento que alcanza', 'NAV'),
]

def play(browser, profile, number, data, correct):
    p = browser.new_page(**profile)
    p.set_default_timeout(4500)
    p.goto(os.getenv('BASE_URL','http://localhost:3000') + '/?revision=04-' + str(number))
    def check():
        assert not re.search(r'neumon[ií]|neumococ|pneumon|\b(NAC|NAH|NAV)\b',p.locator('body').inner_text(),re.I)
        assert p.evaluate('document.scrollingElement.scrollWidth <= innerWidth')
    def click(name):
        p.get_by_role('button',name=name,exact=True).first.click()
        check()
    question,reply,study,report,answer,diagnosis = data
    expect(p.locator('.launch')).to_contain_text('Borrador')
    check()
    click('Atender')
    click('Saltar')
    click(question)
    expect(p.locator('.feedback')).to_contain_text(reply)
    click('Explorar')
    click('Pulmones')
    expect(p.locator('.feedback')).to_contain_text(re.compile('crepitantes',re.I))
    click('Ordenar')
    click('Conductas')
    buttons = p.locator('.choices > div:last-child button')
    expect(buttons.first).to_be_disabled()
    click('Estudios')
    buttons.filter(has_text=study).click()
    p.locator('.feedback button').click()
    expect(p.locator('.subpage')).to_contain_text(report)
    check()
    click('Volver al box')
    click('Conductas')
    choice = buttons.filter(has_text=answer) if correct else buttons.filter(has_not_text=answer)
    if correct is not None:
        choice.click()
        expect(p.locator('.choices button:disabled')).to_have_count(1)
    click('Ficha y registro')
    expect(p.locator('.logbook')).to_contain_text(reply)
    expect(p.locator('.logbook')).to_contain_text(report)
    check_end(p,'.back',long=True)
    click('Volver al box')
    click('Resolver')
    p.locator('.picks').first.locator('button').nth([0,1,1][number-1]).click()
    p.locator('.picks').last.locator('button').first.click()
    check()
    p.get_by_text('Confirmar entrega').click()
    expect(p.locator('.report > h2')).to_contain_text(diagnosis)
    status = {True:'acertada', False:'no acertada', None:'sin responder'}[correct]
    expect(p.locator('.verdict h2')).to_have_text('Decisión clave: '+status)
    expect(p.locator('.verdict')).to_have_attribute('data-score','100' if correct else '0')
    expect(p.locator('.report')).not_to_contain_text(re.compile(r'(?:100|0) ?%'))
    p.get_by_text('Rúbrica completa').click()
    expect(p.locator('.report')).to_contain_text('Tema 04')
    check_end(p,'.report button',long=True)
    click('Reintentar guardia')
    click('Ficha y registro')
    expect(p.locator('.logbook li')).to_have_count(1)
    print(diagnosis, correct, 'OK',flush=True)
    p.close()

with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    index = browser.new_page(**pw.devices['iPhone 13'])
    index.goto(os.getenv('BASE_URL','http://localhost:3000') + '/?revision=04')
    expect(index.locator('nav a')).to_have_count(3)
    check_end(index,'.teacher section:last-child p:last-child', long=True)
    for n,case in enumerate(cases,1):
        for correct in (True,False,None):
            play(browser,pw.devices['iPhone 13'],n,case,correct)
    browser.close()
