"""Optional tutorial regression. Run against a local student build."""
import os
from playwright.sync_api import expect, sync_playwright

STEPS = [
    ('Hablar', '48 horas'), ('Explorar', 'Piel caliente'),
    ('Estudios', '16,800'), ('Decidir', 'Conducta registrada'),
]


def button(p, label):
    return p.get_by_role('button', name=label, exact=True)


def selector(p):
    for name in ('Elegir sistema', 'Caso aleatorio'):
        expect(button(p, name)).to_be_enabled()


def controls(p, index):
    expect(p.locator('.practice h1')).to_have_text(STEPS[index][0])
    expect(p.locator('.practice small').first).to_have_text(f'Paso {index+1} de 4')
    expect(button(p, 'Terminar' if index == 3 else 'Siguiente')).to_be_enabled()
    expect(button(p, 'Omitir tutorial')).to_be_enabled()
    assert button(p, 'Atrás').is_enabled() == (index > 0)
    # Do not let Playwright scroll controls into view for this check.
    assert p.evaluate("""() => {
        const buttons = [...document.querySelectorAll('.practice footer button')];
        const v = visualViewport;
        return buttons.length === 3 && document.documentElement.scrollWidth <= innerWidth &&
          buttons.every(el => {
            const r=el.getBoundingClientRect();
            return r.height >= 44 && r.top >= v.offsetTop && r.bottom <= v.offsetTop+v.height &&
              el.contains(document.elementFromPoint(r.left+r.width/2, r.bottom-4));
          });
    }"""), (p.viewport_size,index)


def practice(p):
    button(p, 'Iniciar tutorial').click()
    for index, (_, result) in enumerate(STEPS):
        controls(p, index)
        if index == 3:
            expect(p.locator('.practice')).to_contain_text('Repite esto por cada conducta que quieras aplicar')
            for i, name in enumerate(['Oxígeno nasal','Control de la fiebre']):
                card=p.locator('.practice .treatment').filter(has_text=name)
                card.locator('strong').click()
                expect(p.locator('.practice li')).to_have_count(i)
                card.locator('button').click()
                expect(p.locator('.practice li')).to_have_count(i+1)
                expect(p.locator('.practice li').last).to_have_text(name)
            button(p,'Registrar plan').first.click()
            button(p,'Reemplazar plan').click()
            button(p,'Conservar plan actual').click()
            expect(p.locator('.practice')).to_contain_text('Plan actual · Evaluación')
            button(p,'Reemplazar plan').click()
            button(p,'Confirmar reemplazo').click()
            expect(p.locator('.practice')).to_contain_text('Plan actual · Educación')
        else:
            p.locator('.try-action').click()
        expect(p.locator('.feedback')).to_contain_text(result)
        controls(p, index)
        button(p, 'Terminar' if index == 3 else 'Siguiente').click()
    selector(p)


def verify(p, url):
    requests = []
    p.on('request', lambda r: requests.append(r.url) if '/api/' in r.url else None)
    p.goto(url, wait_until='domcontentloaded')
    p.get_by_role('button',name='Jugar como invitado').first.click()
    p.set_default_timeout(6000)

    def click(name):
        button(p, name).click()

    def reload_selector():
        p.reload()
        click('Jugar guardia')
        selector(p)
        expect(button(p, 'Repetir tutorial')).to_be_enabled()

    click('Jugar guardia')
    selector(p)
    click('Iniciar tutorial')
    controls(p, 0)
    click('Siguiente')
    controls(p, 1)
    click('Atrás')
    controls(p, 0)
    expect(p.locator('.feedback')).to_have_count(0)
    click('Siguiente')
    click('Omitir tutorial')
    selector(p)
    reload_selector()
    click('Repetir tutorial')
    for index in range(4):
        controls(p, index)
        expect(p.locator('.feedback')).to_have_count(0)
        click('Terminar' if index == 3 else 'Siguiente')
    reload_selector()
    click('Repetir tutorial')
    click('Siguiente')
    click('Siguiente')
    p.locator('.try-action').click()
    expect(p.locator('.feedback')).to_contain_text('16,800')
    # Stress long content and check actual hit targets during document scroll.
    p.locator('.feedback').evaluate("e => e.style.paddingTop='120vh'")
    for offset in [0, 350, 5000]:
        p.evaluate('y => scrollTo(0,y)', offset)
        p.wait_for_timeout(100)
        controls(p, 2)
    assert p.evaluate('scrollY > 0')
    click('Omitir tutorial')
    reload_selector()
    click('Elegir sistema')
    click('Respiratorio')
    click('Una puntada al respirar Inicial')
    click('Volver al selector')
    click('Caso aleatorio')
    click('Atender')
    expect(p.locator('.feedback')).to_contain_text('Tu misión')
    click('Decidir')
    expect(p.locator('.submission li')).to_have_count(0)
    click('Hablar')
    assert not requests, requests
    print('Optional tutorial, back, skip, finish, scroll, reload and both modes OK', p.viewport_size, flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
        url = os.getenv('BASE_URL', 'http://localhost:3000')
        profile = pw.devices['iPhone 13']
        for w,h in [(320,568),(390,844)]:
            page = b.new_page(**{**profile,'viewport':{'width':w,'height':h}})
            verify(page,url)
            page.close()
        for old in (False, True):
            p = b.new_page(**profile)
            p.goto(url)
            p.get_by_role('button',name='Jugar como invitado').first.click()
            if old:
                p.evaluate("localStorage.setItem('hipocrates.tutorial.v1','complete')")
                p.reload()
            button(p,'Jugar guardia').click()
            if not old:
                button(p,'Omitir tutorial').click()
            selector(p)
            expect(button(p,'Repetir tutorial')).to_be_visible()
            p.reload()
            button(p,'Jugar guardia').click()
            expect(button(p,'Repetir tutorial')).to_be_visible()
            p.close()
        print('Initial skip and legacy completion OK')
        b.close()
