"""Run against the protected teacher preview or the local disposable server."""
import os,sys
from playwright.sync_api import sync_playwright,expect
cases=[
 (['¿Dónde le duele?','¿Tuvo algún traumatismo?','¿Le falta el aire y sigue con calentura?'],[0],[1,2],['Activar valoración','Indicar estrategia'],'piotorax','derrame paraneumonico simple','tap'),
 (['¿cuanta agua toma y que pastiyas usa?','¿Le da vueltas todo al pararse?'],[0,1],[0,1],['Evaluar la volemia','Acordar prevención','Revisar el ajuste'],'hipotension postural','arritmia','posture'),
 (['¿Dónde se corre el dolor?','¿Tuvo emesis?'],[0,1],[0,1],['Iniciar medidas','Consultar a cirugía'],'pancreatitis aguda','colangitis','lipase'),
 (['¿Toma algo para la sangre?','¿Cómo está el sensorio?'],[0,1],[0,1],['Estabilizar','Activar al equipo','Valorar reversión'],'ictus hemorragico','infarto cerebral','ct')]
def run(b,i,w,mobile):
    p=b.new_page(viewport={'width':w,'height':720 if mobile else 850},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    p.set_default_timeout(15000)
    assert not p.context.cookies()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(os.getenv('PILOT_URL','http://127.0.0.1:4193'))
    def click(n):
        el=p.get_by_role('button',name=n,exact=True).first if isinstance(n,str) else n
        expect(el).to_be_enabled()
        if mobile:el.tap()
        else:el.click()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    def shot(name):
        if os.getenv('CAPTURE'):p.screenshot(path=os.environ['CAPTURE']+'/'+name+'.png')
    expect(p.locator('.case')).to_have_count(int(os.getenv('EXPECT_CASES','13')))
    if i==0:shot('menu')
    click(p.locator('.case').nth(i))
    field=p.get_by_label('Pregunta libre')
    expect(field).to_be_visible()
    if i==0:
        shot('inicio')
        expect(p.get_by_text('Puntuación incompleta')).to_have_count(1)
        if not os.getenv('PILOT_URL'):
            field.fill('¿Qué más siente?')
            p.context.set_offline(True)
            click('Preguntar')
            expect(p.locator('.state')).to_contain_text('No se recibió')
            expect(field).to_have_value('¿Qué más siente?')
            p.context.set_offline(False)
            click('Reintentar conexión')
            expect(field).to_have_value('')
    questions,exam,studies,actions,dx,diff,primary=cases[i]
    for q in questions:
        field.fill(q)
        if mobile:
            p.set_viewport_size(dict(width=w,height=410))
            field.focus()
            expect(field).to_be_in_viewport()
            p.set_viewport_size(dict(width=w,height=720))
        click('Preguntar')
        expect(field).to_have_value('')
        assert 'no lo sé' not in p.locator('.paper').first.inner_text()
    click('Explorar')
    for j in exam:
        click(p.locator('.paper button').nth(j))
        expect(p.locator('.paper button').nth(j)).to_be_disabled()
    click(p.locator('fieldset button').nth([1,2,0,1][i]))
    click('Estudios')
    for j in studies:
        panel=p.locator('section.paper').filter(has=p.locator('strong')).nth(j)
        button=panel.locator('button')
        click(button)
        expect(button).to_have_text('Ver resultado')
        if (i,j)==(0,1):expect(p.get_by_text('Revisa antes',exact=False)).to_be_visible()
        click(button)
        expect(button).to_have_text('Reabrir informe')
        if (i,j) in [(0,1),(2,1)]:
            expect(p.locator('.study-media img').first).to_be_visible()
            shot('eco'+str(i))
            click('Ampliar imagen')
            click('Cerrar')
        if (i,j)==(2,0):expect(p.locator('table')).to_contain_text('60 U/L')
    click('Decidir')
    assert not p.locator('.score').count()
    assert 'Rúbrica docente' not in p.locator('body').inner_text()
    p.get_by_label('Hipótesis principal').fill(dx)
    p.get_by_label('Diferencial crítico').fill(diff)
    p.locator('select').select_option(primary)
    for k,a in enumerate(actions):
        panel=p.locator('section.paper').filter(has_text=a)
        click(panel.locator('button'))
        expect(p.get_by_text('✓ Medida registrada',exact=True)).to_have_count(k+1)
    click(p.locator('button.primary').last if not p.locator('dialog .primary').count() else p.get_by_text('Revisar y entregar',exact=False))
    click('Confirmar entrega')
    expect(p.locator('.score h1')).to_contain_text('100',timeout=15000)
    shot('resultado'+str(i))
    click('Reintentar guardia')
    expect(field).to_be_visible()
    click('Decidir')
    click(p.get_by_text('Revisar y entregar',exact=False))
    click('Confirmar entrega')
    expect(p.locator('.score h1')).to_have_text('0 / 100')
    assert not errors,errors
    print(i,w,'OK',flush=True)
    p.close()
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    for i,w in enumerate([320,360,390,430]):
        if len(sys.argv)==1 or str(i) in sys.argv:run(b,i,w,True)
    if len(sys.argv)==1:
        with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE')) as desktop:run(desktop,1,1280,False)
