"""Against the disposable account build, without login."""
import os
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
def test(b,w):
    p=b.new_page(viewport={'width':w,'height':750},has_touch=w<600,is_mobile=w<600,reduced_motion='reduce')
    p.set_default_timeout(8500)
    base='http://127.0.0.1:3000'
    external=[]
    p.on('request',lambda r:external.append(r.method) if '/api/pilot' in r.url or 'supabase.' in r.url else None)
    def click(name):
        target=p.get_by_role('button',name=name,exact=True).first
        if w<600:target.tap()
        else:target.click()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    for path,title in [('/privacidad','Política de privacidad'),('/terminos','Términos de uso')]:
        p.goto(base+path)
        expect(p.locator('h1')).to_have_text(title)
    p.goto(base)
    click('Jugar como invitado')
    click('Jugar guardia')
    click('Omitir tutorial')
    p.locator('.catalog summary').click()
    p.locator('.catalog select').nth(0).select_option(label='Cardiovascular')
    p.locator('.catalog select').nth(1).select_option(label='Inicial')
    p.locator('.catalog select').nth(2).select_option(label='Pendiente')
    p.locator('.catalog select').nth(3).select_option(label='3.º')
    field=p.get_by_role('searchbox')
    field.fill('pleura')
    expect(p.get_by_role('button',name='Caso aleatorio')).to_be_disabled()
    field.fill('sincope')
    expect(p.locator('main')).to_contain_text('Me desmayé en la fila')
    if os.getenv('CAPTURE'):
        p.locator('.catalog').evaluate("e=>e.scrollIntoView({block:'start'})")
        p.screenshot(path=os.environ['CAPTURE']+'/catalogo-'+str(w)+'.png')
    click('Caso aleatorio')
    expect(p.locator('h2')).to_have_text('Me desmayé en la fila')
    click('Reportar un error clínico')
    dialog=p.get_by_role('dialog')
    dialog.locator('select').select_option(label='Estudios')
    dialog.locator('textarea').fill('Prueba de informe')
    report='Guardia · SIN-01\nRúbrica · 831a815-v1\nEstudios\nPrueba de informe'
    assert dialog.locator('pre').inner_text()==report
    with p.expect_download() as copy:click('Descargar reporte')
    assert Path(copy.value.path()).read_text()==report
    click('Cerrar')
    click('Hipócrates · Inicio')
    expect(p.get_by_role('button',name='Jugar guardia').first).to_be_visible()
    assert not external
    print(w,'OK',flush=True)
    p.close()
with sync_playwright() as pw:
    with pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE')) as b:
        for w in [320,360,375,390,430]:test(b,w)
    with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE')) as b:test(b,1280)
