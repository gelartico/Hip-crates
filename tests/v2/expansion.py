"""WebKit QA, fixture loaded by the runner only. No rubric sent as a fixture to the client."""
import json,os,subprocess,sys
from playwright.sync_api import sync_playwright,expect
script="""import {bank} from './pilot/bank.ts';
console.log(JSON.stringify(bank.slice(4).map(c=>({
 key:c.card.key,id:c.id,prompts:c.facts.map(f=>f.prompt),replies:c.facts.map(f=>f.reply),
 exam:c.exam.length,answer:c.interpretation.correct,priority:c.priority,
 studies:c.studies.map(s=>[s.label,s.report,!!s.image]),dx:c.diagnosis[0],diff:c.differential[0],
 actions:c.care.map(r=>c.measures[r[1].split('|')[0]]),outcome:c.outcome
}))));"""
cases=json.loads(subprocess.check_output(['node','--import','tsx','--input-type=module','-e',script]))
expect.set_options(timeout=18000)
def run(b,c,w):
    mobile=w<600
    p=b.new_page(viewport={'width':w,'height':780},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
    p.set_default_timeout(18000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(os.getenv('PILOT_URL','http://127.0.0.1:4193'))
    def click(n):
        el=p.get_by_role('button',name=n,exact=True).first if isinstance(n,str) else n
        if mobile:el.tap()
        else:el.click()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),c['id']
    def shot(name):
        if os.getenv('CAPTURE'):p.screenshot(path=os.environ['CAPTURE']+'/'+c['id']+name+'.png')
    expect(p.locator('.case')).to_have_count(13)
    click(p.locator('.case').nth(c['key']-1))
    field=p.get_by_label('Pregunta libre')
    expect(field).to_be_visible()
    for question,answer in zip(c['prompts'],c['replies']):
        field.fill(question)
        click('Preguntar')
        expect(field).to_have_value('')
        expect(p.locator('.paper')).to_contain_text(answer)
    click('Explorar')
    for i in range(c['exam']):
        el=p.locator('.paper button').nth(i)
        click(el)
        expect(el).to_be_disabled()
    click(p.locator('fieldset button').nth(c['answer']))
    click('Estudios')
    for i,(label,report,media) in enumerate(c['studies']):
        panel=p.locator('section.paper').filter(has=p.get_by_text(label,exact=True))
        button=panel.locator('button.wide')
        click(button)
        expect(button).to_have_text('Ver resultado')
        assert report not in p.locator('body').inner_text()
        click(button)
        expect(button).to_have_text('Reabrir informe')
        expect(p.locator('.paper').first).to_contain_text(report)
        if media:
            expect(p.locator('.study-media img').first).to_be_visible()
            shot('-ecg'+str(i))
            click('Ampliar imagen')
            click(p.locator('dialog[open] button').last)
            click('Cerrar')
        else:
            expect(p.locator('.paper').first).to_contain_text('Solo informe')
    click('Decidir')
    assert c['outcome'] not in p.locator('body').inner_text()
    p.get_by_label('Hipótesis principal').fill(c['dx'])
    p.get_by_label('Diferencial crítico').fill(c['diff'])
    p.locator('select').select_option(c['priority'])
    for n,name in enumerate(c['actions']):
        click(p.locator('.paper').filter(has_text=name).locator('button'))
        expect(p.get_by_text('✓ Medida registrada',exact=True)).to_have_count(n+1)
    shot('-decidir')
    click(p.get_by_text('Revisar y entregar',exact=False))
    click('Confirmar entrega')
    expect(p.locator('.score h1')).to_have_text('100 / 100')
    expect(p.locator('body')).to_contain_text(c['outcome'])
    shot('-fin')
    click('Reintentar guardia')
    expect(field).to_be_visible()
    click('Decidir')
    click(p.get_by_text('Revisar y entregar',exact=False))
    click('Confirmar entrega')
    expect(p.locator('.score h1')).to_have_text('0 / 100')
    assert not errors,errors
    p.close()
    print(c['id'],w,'OK',flush=True)
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    for i,c in enumerate(cases):
        if len(sys.argv)==1 or str(i) in sys.argv:run(b,c,[320,360,375,390,430][i%5])
    b.close()
    if len(sys.argv)==1:
        with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE')) as desktop:run(desktop,cases[-1],1280)
