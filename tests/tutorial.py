"""Exercise the onboarding gate through the UI in a fresh browser context."""
import os
from playwright.sync_api import expect, sync_playwright

STEPS = [
    'Hablar','¿Desde cuándo tiene la fiebre?', 'Explorar', 'Piel',
    'Estudios','Hemograma','Resultado listo','Decidir',
    'Causa por determinar','Medida de práctica','Registrar conducta','Verificar · Medida de práctica','Confirmar entrega'
]

def button(p, label):
    return p.get_by_role('button', name=label, exact=True)

def locked(p):
    for name in ('Caso aleatorio', 'Elegir sistema'):
        control = button(p,name)
        expect(control).to_be_disabled()
        control.evaluate('el => el.click()')
    expect(button(p,'Iniciar tutorial')).to_be_enabled()
    expect(p.locator('.launch h1')).to_have_text('Tu primera guardia')

def practice(p, abandon=False, shots=False):
    button(p,'Iniciar tutorial').click()
    for index,name in enumerate(STEPS):
        target = button(p,name)
        expect(target).to_be_enabled()
        expect(p.locator('.practice button:enabled')).to_have_count(1)
        expect(p.locator('.coach small')).to_have_text(f'Paso {index+1} de {len(STEPS)}')
        expect(p.locator('.practice')).not_to_contain_text('Saltar')
        if name == 'Verificar · Medida de práctica':
            expect(p.locator('.practice-plan')).to_contain_text('Conducta registrada')
        if name == 'Explorar':
            expect(p.locator('.feedback')).to_contain_text('48 horas')
        if name == 'Estudios':
            expect(p.locator('.feedback')).to_contain_text('Piel caliente')
        if name == 'Decidir':
            expect(p.locator('.feedback')).to_contain_text('16,800')
        p.locator('.practice button:disabled').evaluate_all('els => els.forEach(el => el.click())')
        expect(target).to_be_enabled()
        assert target.evaluate("""el => {
            const box = el.getBoundingClientRect(), hint = document.querySelector('.coach').getBoundingClientRect();
            return box.height>=44 && box.height<=80 && Math.min(box.top,hint.top)>=0 &&
              Math.max(box.bottom,hint.bottom)<=visualViewport.height &&
              document.documentElement.scrollWidth<=innerWidth && getComputedStyle(el).outlineStyle!=='none'
        }"""), (name, p.viewport_size)
        if shots and index in (0,1,6,7,10):
            p.screenshot(path=f'/tmp/learn{index}.png')
        if abandon and name == 'Confirmar entrega':
            return
        target.click()
    expect(p.get_by_role('status')).to_have_text('¡Guardias desbloqueadas!')

def verify(p, url, shots=False):
    requests = []
    p.on('request',lambda r: requests.append(r.url) if '/api/' in r.url else None)
    p.goto(url,wait_until='domcontentloaded')
    p.set_default_timeout(5500)
    button(p,'Jugar guardia').click()
    locked(p)
    if shots:
        p.screenshot(path='/tmp/locked.png')
    practice(p,abandon=True,shots=shots)
    p.reload()
    button(p,'Jugar guardia').click()
    locked(p)
    practice(p)
    for label in ('Elegir sistema','Caso aleatorio'):
        expect(button(p,label)).to_be_enabled()
    button(p,'Repetir tutorial').click()
    button(p,'Hablar').click()
    p.reload()
    button(p,'Jugar guardia').click()
    button(p,'Elegir sistema').click()
    button(p,'Respiratorio').click()
    button(p,'Una puntada al respirar Inicial').click()
    button(p,'Volver al selector').click()
    button(p,'Caso aleatorio').click()
    button(p,'Atender').click()
    expect(p.locator('.feedback')).to_contain_text('Tu misión')
    assert not requests, requests
    print('Tutorial, bloqueo, recarga, repetición y acceso OK', p.viewport_size, flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
        page=b.new_page(**{**pw.devices['iPhone 13'],'viewport':{'width':320,'height':568}},reduced_motion='reduce')
        verify(page,os.getenv('BASE_URL','http://localhost:3000')+'/?revision=04-1',True)
        b.close()
