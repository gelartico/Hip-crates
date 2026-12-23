"""Local only. Run the student bundle on :4170 with the local photo API.
PHOTO_DEMO_URL tests only the ephemeral guest cropper in an isolated preview.
"""
import os,io,uuid
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright,expect

def fixture():
    out=io.BytesIO()
    img=Image.new("RGB",(1200,900),"#234951")
    draw=ImageDraw.Draw(img)
    draw.ellipse((420,100,780,460),fill='#ffca8e')
    draw.ellipse((270,500,930,1250),fill='#d7664e')
    meta=Image.Exif()
    meta[270]='private_metadata'
    img.save(out,'JPEG',exif=meta)
    return {'name':'picture.jpg','mimeType':'image/jpeg','buffer':out.getvalue()}

demo=os.getenv('PHOTO_DEMO_URL')
def run(pw,engine,width):
    mobile=width<600
    browser=engine.launch(executable_path=os.getenv(engine.name.upper()+'_EXECUTABLE'))
    options={'viewport':{'width':width,'height':int(width*1.8) if mobile else 820},'has_touch':mobile,'is_mobile':mobile}
    page=browser.new_page(**options)
    page.set_default_timeout(12000)
    errors=[]
    assert not page.context.cookies()
    if demo:
        page.on('request',lambda r:errors.append('Unexpected backend request') if 'supabase.' in r.url or '/api/photo' in r.url else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    # WebKit does not expose Blob bytes through request.post_data_buffer.
    page.add_init_script("""const original = window.fetch;
      window.fetch = function(url, init) {
        if(init?.method==='PUT') window.sentPhoto = init.body;
        return original.apply(this,arguments);
      }""")
    uploads=[]
    page.on('request',lambda r:uploads.append(r.post_data_buffer) if r.method=='PUT' else None)
    def click(label):
        button=page.get_by_role('button',name=label,exact=True).first
        if mobile:button.tap()
        else:button.click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    def shot(name):
        if os.getenv('CAPTURE'):page.screenshot(path=os.environ['CAPTURE']+'/'+name+str(width)+'.png')
    page.goto(demo or 'http://127.0.0.1:4170')
    if demo:click('Jugar como invitado')
    else:
        alias='pic'+uuid.uuid4().hex[:7]
        click('Iniciar sesión con correo')
        click('Crear cuenta')
        page.locator('[name=email]').fill(alias+'@example.com')
        page.locator('[name=password]').fill('Example-'+alias)
        click('Crear cuenta')
        for field,val in [('first','Prueba'),('last','Local'),('alias',alias)]:
            page.locator('[name='+field+']').fill(val)
        page.locator('select').first.select_option('uba')
        click('Cerebro')
        page.locator('[name=consent]').check()
        click('Guardar perfil')
    click('Perfil')
    if not demo:expect(page.locator('.portraits button')).to_have_count(6)
    file=page.locator('input[type=file]')
    file.set_input_files({'name':'fake.jpg','mimeType':'image/jpeg','buffer':b'<svg></svg>'})
    expect(page.get_by_role('alert')).to_contain_text('abrir')
    file.set_input_files(fixture())
    canvas=page.locator('.photo-crop canvas')
    expect(canvas).to_be_visible()
    shot('crop')
    page.get_by_role('slider').press('End')
    canvas.press('ArrowLeft')
    pos=canvas.bounding_box()
    page.mouse.move(pos['x']+80,pos['y']+80)
    page.mouse.down()
    page.mouse.move(pos['x']+100,pos['y']+90)
    page.mouse.up()
    click('Restablecer encuadre')
    if not demo and width==390:
        page.context.set_offline(True)
        click('Usar foto')
        expect(page.get_by_role('alert')).to_contain_text('conexión')
        expect(canvas).to_be_visible()
        page.context.set_offline(False)
    click('Usar foto')
    expect(page.locator('.photo-frame img')).to_be_visible(timeout=12000)
    shot('saved')
    if not demo:
        raw=bytes(page.evaluate('async () => Array.from(new Uint8Array(await window.sentPhoto.arrayBuffer()))'))
        assert uploads and len(raw)<=100000
        img=Image.open(io.BytesIO(raw))
        assert img.size==(256,256) and not img.getexif() and b'private_metadata' not in raw
        check=page.locator('.photo-edit input[type=checkbox]')
        expect(check).not_to_be_checked()
        check.click()
        expect(page.locator('.photo-edit')).to_contain_text('Foto visible')
        page.reload()
        expect(page.locator('.mast img.portrait')).to_be_visible()
        click('Perfil')
        expect(check).to_be_checked()
        if width==390:
            for label in ['Guardias','Elegir sistema','Respiratorio','Cada noche me cuesta acostarme Inicial','Atender','Decidir']:
                click(label)
            page.locator('.picks button').first.click()
            page.locator('.treatment').nth(1).locator('button').click()
            click('Finalizar guardia')
            click('Ver ranking completo')
            expect(page.locator('.is-me img.portrait')).to_be_visible()
            shot('ranking')
            click('Perfil')
            check.click()
            expect(page.locator('.photo-edit')).to_contain_text('se mostrará tu avatar')
            click('Ranking')
            expect(page.locator('.is-me .portrait-1')).to_be_visible()
            expect(page.locator('.is-me img')).to_have_count(0)
            click('Perfil')
            check.click()
            expect(check).to_be_checked()
    file.set_input_files(fixture())
    page.get_by_role('slider').press('End')
    click('Usar foto')
    expect(canvas).to_have_count(0)
    if not demo:expect(check).not_to_be_checked()
    page.once('dialog',lambda d:d.accept())
    click('Volver a mi avatar')
    expect(page.locator('.photo-frame svg')).to_be_visible()
    if not demo:
        expect(page.locator('.photo-frame .portrait-1')).to_be_visible()
        file.set_input_files(fixture())
        click('Usar foto')
        expect(page.locator('.photo-frame img')).to_be_visible()
        page.once('dialog',lambda d:d.accept())
        click('Eliminar cuenta')
        expect(page.get_by_role('button',name='Jugar como invitado')).to_be_visible()
    else:assert not uploads
    assert not errors,errors
    print(engine.name,width,'OK',flush=True)
    browser.close()

with sync_playwright() as pw:
    for size in ([390] if demo else [390,320,375,430]):run(pw,pw.webkit,size)
    if not demo:
        for size in [360,1280]:run(pw,pw.chromium,size)
