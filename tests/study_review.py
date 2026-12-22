"""Run against the isolated candidate or the beta with STUDENT_BETA=1."""
import os
import re
from playwright.sync_api import expect, sync_playwright

student = os.getenv('STUDENT_BETA') == '1'
asset = 'torax-pa-61f8fca5.png' if student else 'candidata.png'
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    for w,h in [(320,568),(390,844)]:
        p = browser.new_page(**{**pw.devices['iPhone 13'], 'viewport':{'width':w,'height':h}, 'device_scale_factor':1})
        assert not p.context.cookies()
        p.set_default_timeout(12000)
        images=[]
        p.on('request',lambda r:images.append(r.url) if asset in r.url else None)
        p.goto(os.getenv('BASE_URL','http://localhost:3022'))
        p.get_by_role('button',name='Jugar como invitado').first.click()
        def click(name):
            p.get_by_role('button',name=name,exact=True).first.click()
            assert not re.search(r'neumon[ií]|neumococ|pneumon|\bNAC\b', p.locator('body').inner_text(),re.I)
        for name in ['Jugar guardia','Elegir sistema','Respiratorio','Una puntada al respirar Inicial','Atender','Estudios']:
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
        p.locator('.study-media>button img').evaluate('img => img.decode()')
        assert images
        if student:
            expect(p.locator('figcaption span')).to_have_text('RX · Imagen simulada')
        if os.getenv('CAPTURE') and w==390:
            p.screenshot(path=os.getenv('CAPTURE')+'/resultado.png',full_page=True)
        click('Ampliar imagen')
        click('Ampliar')
        assert p.locator('.study-pan').evaluate('el=>el.scrollWidth >= el.clientWidth*1.9')
        p.locator('.study-pan').evaluate('el=>el.scrollLeft = 30')
        assert p.locator('.study-pan').evaluate('el=>el.scrollLeft > 0')
        expect(p.get_by_role('button',name='Cerrar imagen')).to_be_in_viewport(ratio=1)
        if os.getenv('CAPTURE') and w==390:
            p.screenshot(path=os.getenv('CAPTURE')+'/ampliada.png')
        click('Reducir')
        click('Cerrar imagen')
        expect(p.get_by_role('dialog')).to_have_count(0)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        click('Volver al box')
        expect(p.locator('.study-media')).to_have_count(0)
        p.close()
        print('Incognito, order, open, zoom, pan and close OK',w,flush=True)
    browser.close()
