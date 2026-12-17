"""Only against the isolated study-review build with external candidate."""
import os
import re
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    for w,h in [(320,568),(390,844)]:
        p = browser.new_page(**{**pw.devices['iPhone 13'], 'viewport':{'width':w,'height':h}, 'device_scale_factor':1})
        p.set_default_timeout(4500)
        images=[]
        p.on('request',lambda r:images.append(r.url) if 'candidata.png' in r.url else None)
        p.goto(os.getenv('BASE_URL','http://localhost:3022'))
        def click(name):
            p.get_by_role('button',name=name,exact=True).first.click()
            assert not re.search(r'neumon[ií]|neumococ|pneumon|\bNAC\b', p.locator('body').inner_text(),re.I)
        for name in ['Jugar guardia','Caso aleatorio','Atender','Estudios']:
            click(name)
        p.locator('.choices button').filter(has_text='Hemograma').click()
        p.locator('.feedback button').click()
        expect(p.locator('.study-media')).to_have_count(0)
        click('Volver al box')
        p.locator('.choices button').filter(has_text='Rx de tórax').click()
        expect(p.locator('.feedback')).to_contain_text('Resultado listo')
        expect(p.locator('.study-media')).to_have_count(0)
        assert not images
        p.locator('.feedback button').click()
        expect(p.locator('figcaption')).to_contain_text('Imagen simulada')
        expect(p.locator('.subpage')).to_contain_text('Consolidación alveolar lobar en lóbulo inferior derecho')
        expect(p.locator('.study-media>button img')).to_be_visible()
        assert images
        click('Ampliar imagen')
        click('Ampliar')
        assert p.locator('.study-pan').evaluate('el=>el.scrollWidth >= el.clientWidth*1.9')
        p.locator('.study-pan').evaluate('el=>el.scrollLeft = 30')
        assert p.locator('.study-pan').evaluate('el=>el.scrollLeft > 0')
        expect(p.get_by_role('button',name='Cerrar imagen')).to_be_in_viewport(ratio=1)
        click('Reducir')
        click('Cerrar imagen')
        expect(p.get_by_role('dialog')).to_have_count(0)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        click('Volver al box')
        expect(p.locator('.study-media')).to_have_count(0)
        p.close()
        print('Review only, order, open, zoom, pan and close OK',w,flush=True)
    browser.close()
