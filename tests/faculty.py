"""Run a docente build on port 4102, or set BASE_URL to a protected review link."""
import os
from playwright.sync_api import sync_playwright, expect

cases = [
    ('¿Qué notaste antes?', 'náuseas', 'Aspecto general', 'normal', ['Sin hallazgos'], 'Tras evaluar','Explicar los', ['Solicitar TC'], 'síncope reflejo'),
    ('¿Hubo cambios de remedios?', 'diurético','Aspecto general','142/78',['110/65','Sin hallazgos'],'Evaluar volemia','Revisar el diurético',['Dar el alta'],'hipotensión ortostática'),
    ('¿Algún familiar afectado?', 'primer grado','Aspecto general','conciencia',['concluyentes'],'Monitorizar','Activar valoración',['Autorizar'],'síncope de alto riesgo'),
    ('¿Se le corre el dolor?', 'espalda','Piel','Sin ictericia',['840','Litiasis'],'Iniciar soporte','Dar soporte',['Exigir TC','Coordinar CPRE'],'pancreatitis aguda'),
    ('¿Hacia dónde se irradia?', 'espalda','Piel','Ictericia',['Lipasa elevada','Bilirrubina','colédoco'],'Estabilizar','Activar endoscopia',['Esperar el descenso'],'pancreatitis biliar'),
    ('¿Mejoró el dolor?', 'sin mejorar','Aspecto general','Afebril',['sin gas'],'Mantener soporte','Continuar soporte',['Indicar carbapenémico'],'no descarta infección por sí sola'),
    ('¿A qué hora la vieron por última vez bien?', '65 minutos','Neurológico','Afasia',['112','Sin hemorragia','cerebral media'],'Activar código','Movilizar ya',['Esperar a ver'],'sospecha de acv isquémico'),
    ('¿Tiene visión doble?', 'Veo doble','Neurológico','ataxia',['normal','Sin hemorragia','basilar'],'Activar código','Alertar al equipo',['Con TC'],'acv de circulación posterior'),
    ('¿Qué medicación toma?', 'anticoagulante','Aspecto general','186/102',['normal','intraparenquimatosa'],'Estabilizar, activar','Movilizar al equipo',['Iniciar trombólisis'],'hemorragia intracerebral'),
]

def run(p,i,data):
    question,answer,exam,finding,reports,main,alt,wrong,solution=data
    body=p.locator('body')
    def check():
        text=body.inner_text().lower()
        assert solution not in text and 'decisión clave' not in text and 'NaN' not in body.inner_text(), text
        assert p.evaluate('document.scrollingElement.scrollWidth<=innerWidth'), text
    def click(title):
        p.get_by_role('button',name=title,exact=True).first.click()
    student = os.getenv('STUDENT') == '1'
    if student:
        click('Jugar guardia')
        click('Elegir sistema')
        click(['Cardiovascular','Digestivo','Neurológico'][i//3])
        expect(p.locator('button.option')).to_have_count(3)
        p.locator('button.option').nth(i%3).click()
        check()
        assert 'revision' not in p.url and 'Borrador' not in body.inner_text()
    else:
        cards=p.locator('.faculty-case')
        expect(cards).to_have_count(9)
        click(['Cardiovascular','Digestivo','Neurológico'][i//3])
        expect(cards).to_have_count(3)
        c=cards.nth(i%3)
        c.locator('summary').click()
        expect(c.locator('details')).to_contain_text(main)
        expect(c.locator('details')).to_contain_text(alt)
        c.locator('summary').click()
        c.locator('a.option').click()
        check()
        assert 'guardia-'+str(i+1) in p.url
    click('Atender')
    check()
    assert answer not in body.inner_text()
    p.get_by_label('Pregunta libre').fill(question)
    click('Preguntar')
    expect(p.locator('.feedback')).to_contain_text(answer)
    check()
    click('Explorar')
    click(exam)
    expect(p.locator('.feedback')).to_contain_text(finding)
    click('Estudios')
    for n,report in enumerate(reports):
        p.locator('.choices > div:not(.hint) > button').nth(n).click()
        assert report not in body.inner_text()
        p.locator('.feedback button').click()
        expect(p.locator('.subpage')).to_contain_text(report)
        expect(p.locator('.study-media')).to_have_count(1 if (i==3 and n==1) or (i==4 and n==2) else 0)
        check()
        click('Volver al box')
    for j,plan in enumerate([main,alt,*wrong,None]):
        if j:
            click('Reintentar esta guardia' if student else 'Reintentar guardia')
        click('Decidir')
        expect(body).to_contain_text('solo el último plan registrado')
        check()
        if plan:
            p.locator('.picks button').first.click()
            p.locator('.treatment').filter(has_text=plan).locator('button').click()
            expect(p.locator('.submission li')).to_contain_text(plan)
            check()
        click('Finalizar guardia')
        if not plan:
            click('Entregar igual')
        result='sin responder' if not plan else 'no acertada' if plan in wrong else 'acertada'
        expect(p.locator('h1')).to_have_text(result.capitalize() if student else 'Decisión clave · '+result)
        assert solution in body.inner_text().lower()
    if student: click('Volver al inicio')
    else: p.get_by_text('Volver al panel docente',exact=False).click()
    print(i+1,'OK',len(wrong)+3,flush=True)

with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    p=b.new_page(**{**pw.devices['iPhone 13'],'viewport':{'width':int(os.getenv('WIDTH','390')),'height':740}})
    p.set_default_timeout(9000)
    requests=[]
    p.on('request',lambda r: requests.append(r.url) if 'gemini' in r.url or 'generativelanguage' in r.url else None)
    p.goto(os.getenv('BASE_URL','http://127.0.0.1:4102'))
    if os.getenv('STUDENT')=='1': p.get_by_role('button',name='Jugar como invitado').first.click()
    for i,case in enumerate(cases):
        if (not os.getenv('GROUP') or i//3==int(os.environ['GROUP'])) and i+1 >= int(os.getenv('START','1')):
            run(p,i,case)
    assert not requests
