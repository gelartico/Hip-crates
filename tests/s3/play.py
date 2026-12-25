"""Run against the private proxy on port 3000 with the throwaway QA backend."""
import os,uuid,sys
from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path

def exercise(pw,width,account):
    mobile=width<600
    engine=pw.webkit if mobile else pw.chromium
    browser=engine.launch(executable_path=os.getenv(engine.name.upper()+'_EXECUTABLE'))
    p=browser.new_page(viewport={'width':width,'height':int(width*2.1) if mobile else 850},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(11000)
    app='http://127.0.0.1:3000'
    external=[]
    if not account and os.getenv('GUEST_REVIEW_URL'):
        app=os.environ['GUEST_REVIEW_URL']
        p.on('request',lambda req:external.append(req.method) if any(s in req.url for s in ['supabase.','/api/pilot','/rest/v1/','/auth/v1/']) else None)
    p.goto(app)
    def click(label):
        el=p.get_by_role('button',name=label,exact=True).first if isinstance(label,str) else label
        if mobile:el.tap()
        else:el.click()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),label
    def shot(name):
        if os.getenv('CAPTURE'):
            p.screenshot(path=os.environ['CAPTURE']+'/'+str(width)+'-'+name+'.png',animations='disabled')
    def deliver(choose=0):
        click('Atender')
        click('Decidir')
        p.locator('.picks button').first.click()
        click(p.locator('.treatment button').nth(choose))
        expect(p.locator('.treatment[data-applied=true]')).to_have_count(1)
        click('Finalizar guardia')
        expect(p.locator('.scorecard')).to_be_visible()
    if account:
        alias='Guardia'+uuid.uuid4().hex[:6]
        click('Iniciar sesión con correo')
        click('Crear cuenta')
        p.locator('[name=email]').fill(alias+'@example.com')
        p.locator('[name=password]').fill('local-demo-'+alias)
        click('Crear cuenta')
        for field,val in [('first','Prueba'),('last','Local'),('alias',alias)]:p.locator('[name='+field+']').fill(val)
        p.locator('select').first.select_option('barcelo')
        p.locator('[name=campus]').select_option('La Rioja')
        p.locator('[name=stage]').select_option('clinical')
        p.locator('[name=consent]').check()
        click('Guardar perfil')
        expect(p.locator('.mast')).to_contain_text(alias)
        shot('inicio')
        click('Jugar guardia')
        p.evaluate('window.originalRandom=Math.random; Math.random=()=>1.5/16')
        click('Caso aleatorio')
        p.evaluate('Math.random=window.originalRandom')
        expect(p.locator('h2')).to_have_text('Cada noche me cuesta acostarme')
        deliver(1)
        expect(p.locator('.reward')).to_contain_text('+100 XP nuevos')
        expect(p.locator('.reward')).to_contain_text('Nivel 1')
        expect(p.locator('.standings>div')).to_have_count(4)
        shot('resultado')
        click('Crear tarjeta para compartir')
        dialog=p.get_by_role('dialog')
        expect(dialog).to_be_visible()
        assert alias not in dialog.inner_text()
        expect(dialog.locator('a')).to_be_visible()
        assert dialog.locator('img').evaluate('async el=>{await el.decode();return el.naturalWidth===1080&&el.naturalHeight===1920}')
        shot('compartir')
        with p.expect_download() as download:p.get_by_text('Descargar imagen').click()
        img=Image.open(download.value.path())
        assert img.size==(1080,1920) and not img.getexif()
        if os.getenv('CAPTURE'):download.value.save_as(os.environ['CAPTURE']+'/tarjeta.png')
        click('Cerrar')
        click('Ver ranking completo')
        expect(p.locator('.is-me')).to_contain_text(alias)
        shot('liga')
        p.locator('select').select_option('stage')
        click('Anual')
        expect(p.locator('.is-me')).to_contain_text('100 XP')
        click('Inicio')
        expect(p.locator('.tier')).to_contain_text('100 XP')
        expect(p.locator('.medals .earned')).not_to_have_count(0)
        shot('progreso')
        click('Perfil')
        p.once('dialog',lambda d:d.accept())
        click('Eliminar cuenta')
        expect(p.get_by_text('Jugar como invitado')).to_be_visible()
    else:
        click('Jugar como invitado')
        click('Ranking')
        expect(p.locator('.is-me,.league-entry,.podium')).to_have_count(0)
        click('Inicio')
        click(p.get_by_text('Guardia completa',exact=True))
        titles=[]
        for i in range(4):
            titles.append(p.locator('h2').inner_text())
            deliver()
            if i==0:
                click('Pausar y volver al inicio')
                p.reload()
                click(p.get_by_text('Reanudar guardia completa',exact=True))
            elif i<3:click('Continuar guardia completa')
        assert len(set(titles))==4
        expect(p.locator('.end-round')).to_contain_text('¡Guardia completa!')
        shot('cierre')
        click('Revisar progreso')
        expect(p.locator('.empty')).to_contain_text('4 prácticas')
        assert p.evaluate('JSON.parse(localStorage.getItem("hip.practice.1")).every(r=>r.length===4)')
        assert p.evaluate('!localStorage.getItem("hip.round.1.guest")')
        click('Inicio')
        click(p.locator('.today'))
        expect(p.locator('h1')).to_have_text('Recibir paciente')
    assert not external,external
    assert not errors,errors
    print('OK',width,'account' if account else 'guest',flush=True)
    browser.close()
with sync_playwright() as pw:
    for width in (390,320,375,360,430,1280):
        if len(sys.argv)==1 or str(width) in sys.argv:exercise(pw,width,width in [390,375,1280])
