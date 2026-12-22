"""Set BASE_URL to the student build."""
import os
import re
from playwright.sync_api import sync_playwright, expect

# Free question, clue, reports in catalog order, accepted plan indices, distractor, diagnosis.
cases = [
    ('¿Con cuántas almohadas duerme?', 'tres almohadas', ['Cardiomegalia','Líquido libre','no especifica'], [1,2], 0, 'trasudativos'),
    ('¿Sufrió algún golpe?', 'traumatismo', ['Opacidad basal','septada','purulento'], [0,2], 1, 'empiema'),
    ('¿Perdió kilos últimamente?', '6 kg', ['Derrame izquierdo','nodular','exudado'], [2,3], 0, 'malignidad'),
    ('¿Estuvo expuesto a polvo?', 'exposición relevante', ['DLCO','panalización'], [1], 2, 'fibrosis pulmonar idiopática'),
    ('¿A qué se dedica?', 'palomas', ['atrapamiento aéreo'], [0,3], 1, 'hipersensibilidad'),
    ('¿Qué pastillas toma?', 'amiodarona', ['Opacidades bilaterales','deslustrado'], [2], 1, 'toxicidad pulmonar'),
]

def play(p, i, case):
    question, clue, reports, accepted, other, diagnosis = case
    def check():
        assert not re.search(diagnosis+r'|\bNIU\b|\bUIP\b|Decisión clave', body.inner_text(), re.I)
        assert p.evaluate('document.scrollingElement.scrollWidth <= innerWidth'), body.inner_text()
    def button(name):
        return p.get_by_role('button', name=name, exact=True).first
    def click(name):
        button(name).click()
        check()
    def ask(q, answer):
        p.get_by_label('Pregunta libre').fill(q)
        click('Preguntar')
        expect(p.locator('.feedback')).to_contain_text(answer)
    body=p.locator('body')
    click('Jugar guardia')
    click('Elegir sistema')
    click('Respiratorio')
    expect(p.locator('button.option')).to_have_count(7)
    p.locator('button.option').nth(i+1).click()
    expect(body).to_contain_text('Recibir paciente')
    check()
    click('Atender')
    ask('¿Tiene alergias?', 'no lo sé con seguridad')
    assert clue not in body.inner_text()
    ask(question, clue)
    click('Explorar')
    button('Pulmones').click()
    expect(p.locator('.feedback')).to_contain_text('Pulmones')
    click('Estudios')
    orders=p.locator('.choices > div:not(.hint) > button')
    for n,report in enumerate(reports):
        orders.nth(n).click()
        check()
        assert report not in body.inner_text()
        if i==1 and n==1:
            expect(orders.last).to_be_disabled()
        click('Ficha y registro')
        assert report not in body.inner_text()
        click('Volver al box')
        if i==1 and n==1:
            p.locator('.prerequisite button').click()
        else:
            p.locator('.feedback button').click()
        check()
        expect(body).to_contain_text(report)
        expect(p.locator('.study-media')).to_have_count(1 if i==1 and n==1 else 0)
        click('Volver al box')
        if i==1 and n==1:
            expect(orders.last).to_be_enabled()
    for index,plan in enumerate([*accepted,other,None,'selected']):
        if index:
            click('Reintentar esta guardia')
        click('Decidir')
        expect(body).to_contain_text('solo el último plan registrado')
        if plan is not None:
            p.locator('.picks button').first.click()
            target=p.locator('.treatment').nth(accepted[0] if plan=='selected' else plan)
            target.locator('strong').click()
            check()
            if plan!='selected':
                target.locator('button').click()
                expect(p.locator('.submission li')).to_have_count(1)
                click('Hablar')
                click('Decidir')
                expect(p.locator('.submission li')).to_have_count(1)
        button('Finalizar guardia').click()
        if plan in [None,'selected']:
            check()
            button('Entregar igual').click()
            result='sin responder'
        else:
            result='acertada' if plan in accepted else 'no acertada'
        expect(p.locator('h1')).to_have_text(result.capitalize())
        expect(p.locator('.grade strong')).to_have_text('100%' if result=='acertada' else '0%')
        assert diagnosis in body.inner_text().lower()
        assert '%' not in p.locator('h1').inner_text()
    button('Volver al inicio').click()
    print(i+1, 'OK', len(accepted)+3, flush=True)

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    p=browser.new_page(**{**pw.devices['iPhone 13'],'viewport':{'width':int(os.getenv('WIDTH','390')),'height':740}})
    p.set_default_timeout(5000)
    requests=[]
    p.on('request',lambda r: requests.append(r.url) if 'gemini' in r.url or 'generativelanguage' in r.url else None)
    p.goto(os.getenv('BASE_URL','http://127.0.0.1:4103'))
    p.get_by_role('button',name='Jugar como invitado').first.click()
    for i,case in enumerate(cases):
        play(p,i,case)
    assert not requests
