"""Check the four reviewed assets in fresh mobile WebKit contexts."""
import os
from playwright.sync_api import sync_playwright, expect

cases = [
    ('PLE-02','Respiratorio','La fiebre no cede','Ecografía pleural',
     'Colección septada a la derecha.', '5ccff7172e2458aef5b699c4f89507f38142da49915d038711a5818782c44d1b'),
    ('PAN-01','Digestivo','El dolor me atraviesa','Ecografía abdominal',
     'Litiasis vesicular sin dilatación de la vía biliar.', '3e41bb49d9cbe566a9d1df0d90314def422787b22e98e18dc0449367d4c09af1'),
    ('PAN-02','Digestivo','Dolor, escalofríos y ojos amarillos','Ecografía abdominal',
     'Vía biliar dilatada y cálculo en colédoco.', '4b3784067b652e5a0f3d3eb0ef65ef9e31b71174d0b559b235568fee1d690d60'),
    ('RX','Respiratorio','Una puntada al respirar','Rx de tórax',
     'Consolidación alveolar lobar en lóbulo inferior derecho (LID) con broncograma aéreo franco. Senos costofrénicos libres.',
     '61f8fca5af569df6e8623fd5982f0a56a10c49b841b69d7e80222772bdc89135'),
]

def verify(page,data,width):
    key,system,title,study,report,digest=data
    def button(name):
        return page.get_by_role('button',name=name,exact=True).first
    def tap(name):
        button(name).tap()
    def accessible(name):
        el=button(name)
        expect(el).to_be_in_viewport(ratio=1)
        assert el.evaluate('''b=>{const r=b.getBoundingClientRect();
            return r.height>=44 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}''')
    assert not page.context.cookies()
    requests=[]
    page.on('request', lambda r: requests.append(r.url) if '/estudios/' in r.url else None)
    url=os.environ['BASE_URL']
    page.goto(url)
    page.get_by_role('button',name='Jugar como invitado').first.click()
    assert page.url.rstrip('/')==url.rstrip('/')
    for name in ['Jugar guardia','Elegir sistema',system]:
        tap(name)
    page.locator('button.option').filter(has_text=title).tap()
    tap('Atender')
    tap('Decidir')
    page.get_by_label('Hipótesis',exact=True).fill('En evaluación')
    tap('Estudios')
    page.locator('.choices button').filter(has_text=study).tap()
    expect(page.locator('.feedback')).to_contain_text('Resultado listo')
    assert report not in page.locator('body').inner_text()
    assert not requests
    page.locator('.feedback').get_by_text('Ver resultado',exact=True).tap()
    photo=page.locator('.study-media>button img')
    expect(photo).to_be_visible()
    photo.evaluate('img=>img.decode()')
    assert requests and all(digest[:8] in src for src in requests)
    content=photo.evaluate('''async img=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        await (await fetch(img.src)).arrayBuffer())))''')
    assert bytes(content).hex()==digest
    expect(page.locator('h1')).to_have_text(study)
    expect(page.locator('figcaption')).to_contain_text('Imagen simulada')
    expect(page.locator('.study-report p').first).to_have_text(report)
    assert page.evaluate('''()=>{const pos=s=>document.querySelector(s).getBoundingClientRect();
        return pos('h1').bottom<=pos('figure').top && pos('figure').bottom<=pos('.study-report').top
        && document.scrollingElement.scrollWidth<=innerWidth}''')
    accessible('Volver al box')
    if width==390 and os.getenv('CAPTURE'):
        page.screenshot(path=os.environ['CAPTURE']+'/'+key+'.png',full_page=True,animations='disabled')
    photo.tap()
    expect(page.get_by_role('dialog')).to_contain_text('2×')
    accessible('Cerrar imagen')
    tap('Ampliar')
    pan=page.locator('.study-pan')
    assert pan.evaluate('el=>el.scrollWidth>=2.9*el.clientWidth')
    pan.evaluate('el=>el.scrollTo(42,100)')
    assert pan.evaluate('el=>el.scrollLeft>0')
    accessible('Cerrar imagen')
    tap('Cerrar imagen')
    expect(page.locator('.study-report p').first).to_have_text(report)
    page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
    accessible('Volver al box')
    tap('Volver al box')
    if key=='PLE-02':
        expect(page.locator('.choices button').filter(has_text='Punción')).to_be_enabled()
    tap('Decidir')
    expect(page.get_by_label('Hipótesis',exact=True)).to_have_value('En evaluación')
    print(key,width,'OK',flush=True)

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    for width,height in [(390,844),(320,568)]:
        for case in cases:
            p=browser.new_page(**{**pw.devices['iPhone 13'],'viewport':dict(width=width,height=height),'device_scale_factor':2})
            p.set_default_timeout(9000)
            verify(p,case,width)
            p.close()
