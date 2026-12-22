"""Check the anonymous student URL and force each of the 16 random buckets."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.getenv('BASE_URL', 'http://127.0.0.1:4160')
with sync_playwright() as pw:
    b = pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    p = b.new_page(**pw.devices['iPhone 13'])
    assert not p.context.cookies()
    p.set_default_timeout(8000)
    p.goto(url)
    p.get_by_role('button',name='Jugar como invitado').first.click()
    assert p.url.rstrip('/') == url.rstrip('/')
    def click(name):
        p.get_by_role('button', name=name, exact=True).first.click()
    click('Jugar guardia')
    click('Elegir sistema')
    titles=set()
    for name,count in [('Respiratorio',7),('Cardiovascular',3),('Digestivo',3),('Neurológico',3)]:
        click(name)
        items=p.locator('button.option')
        expect(items).to_have_count(count)
        titles.update(items.evaluate_all('items=>items.map(b=>b.querySelector("span").firstChild.textContent)'))
        print(name,count,flush=True)
        click('Volver a sistemas')
    assert len(titles)==16
    click('Volver al selector')
    chosen=set()
    for i in range(16):
        p.evaluate('(i)=>{Math.random=()=> (i+0.5)/16}',i)
        click('Caso aleatorio')
        expect(p.locator('h1')).to_have_text('Recibir paciente')
        chosen.add(p.locator('h2').inner_text())
        assert 'NaN' not in p.locator('body').inner_text()
        click('Volver al selector')
    assert chosen==titles
    print('16/16',flush=True)
    scripts=p.locator('script[src]').evaluate_all('(els)=>els.map(el=>el.src)')
    code=''.join(p.evaluate('async url=>(await fetch(url)).text()',u) for u in scripts if '/assets/' in u)
    assert 'torax-pa-61f8fca5.png' in code
    for title in titles:
        assert title in code
    for marker in ['Panel docente','Ficha docente','Discrepancias y límites','drive.google.com','docs.google.com','Guardias en revisión']:
        assert marker not in code
    for route in ['04','04-1',*[f'guardia-{i}' for i in range(1,10)]]:
        p.goto(url+'?revision='+route)
        expect(p.get_by_text('Jugar guardia')).to_be_visible()
        expect(p.locator('.teacher')).to_have_count(0)
    print('Anonymous student app, no faculty routes or cards',flush=True)
