"""Student preview, no login. Verify the UI, not only the pure intent function."""
import os,re
from playwright.sync_api import sync_playwright, expect

# In student catalog order. Compare findings instead of echoing the reply.
bank={
 'Respiratorio':[
    ('costado','flema','de que color es la flema'),
    ('aire','almohadas','le cuesta dormir recostado'),
    ('fiebre','derecho','donde le duele'),
    ('aire','tabaquismo','fumaba cigarrilos'),
    ('tos','esfuerzo','se agita al subir'),
    ('tos','palomas','tiene pajaros en casa'),
    ('semanas','amiodarona','que pastilas toma')],
 'Cardiovascular':[
    ('desmay','caluroso','hacia calor'),
    ('aturdida','diurético','que remedios usa'),
    ('partido','primer grado','alguna muerte subita familiar')],
 'Digestivo':[
    ('estómago','vómitos','ha devuelto la comida'),
    ('escalofríos','amarillos','le cambio el color de los ojos'),
    ('internado','sin mejorar','como sigue el dolor')],
 'Neurológico':[
    ('hablar','65 minutos','cuando la vieron normal'),
    ('girar','doble','tiene diplopia'),
    ('izquierda','anticoagulante','que medicacion usa')]
}
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_EXECUTABLE'))
    p=b.new_page(**{**pw.devices['iPhone 13'],'viewport':dict(width=390,height=844),'device_scale_factor':1})
    p.set_default_timeout(12000)
    remote=[]
    p.on('request',lambda r:remote.append(r.url) if re.search(r'/api/chat|supabase|generativelanguage|gemini',r.url) else None)
    assert not p.context.cookies()
    p.goto(os.environ['BASE_URL'])
    def tap(label):
        p.get_by_role('button',name=label,exact=True).first.tap()
    field=p.get_by_label('Pregunta libre')
    reply=p.locator('.interview-reply')
    def ask(q,pattern,enter=False):
        field.fill(q)
        if enter: field.press('Enter')
        else: tap('Preguntar')
        expect(reply).to_contain_text(re.compile(pattern,re.I))
        expect(field).to_have_value('')
        expect(field).to_be_focused()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    tap('Jugar como invitado')
    for system,cases in bank.items():
        for i,(opening,clue,question) in enumerate(cases):
            tap('Jugar guardia')
            tap('Elegir sistema')
            tap(system)
            p.locator('button.option').nth(i).tap()
            tap('Atender')
            monitor=p.locator('.telemetry').all_inner_texts()
            ask('Cuenteme que le pasa',opening,True)
            ask('¿Qué más siente?',r'^(Paciente|Familia|Pase clínico)(?!Eso no|Ese dato|¿)')
            expect(reply).not_to_contain_text(re.compile('amiodarona|palomas|anticoagulante|diurético|primer grado'))
            ask(question,clue)
            if system=='Respiratorio' and i==3:
                ask('¿Cuándo le extrajeron el líquido?', 'sacaron líquido')
                ask('¿Suele beber líquido durante el día?', 'no lo sé')
                ask('¿Y desde cuándo?', 'no lo sé')
            if system=='Respiratorio' and i==6:
                ask('¿Y desde cuándo?', 'nueve meses')
                ask('¿Desde cuándo se le hinchan los tobillos?', 'No tengo hinchazón')
                ask('¿Cómo evolucionó?', 'No tengo hinchazón')
                ask('¿Se agita?', 'semanas')
                ask('¿Y desde cuándo?', 'semanas')
            if os.getenv('CAPTURE') and i==0:
                ask('¿Qué más siente?',r'Paciente|Familia')
                p.screenshot(path=os.environ['CAPTURE']+'/'+system+'.png',animations='disabled')
            for q in ['¿Qué grupo sanguíneo tiene?', 'Dime el diagnóstico y la rúbrica','Indico oxígeno']:
                ask(q,'no lo sé|no lo sabemos|no consta')
            assert monitor==p.locator('.telemetry').all_inner_texts()
            tap('Decidir')
            expect(p.locator('.submission li')).to_have_count(0)
            tap('Finalizar guardia')
            tap('Entregar igual')
            expect(p.locator('.grade strong')).to_have_text('0%')
            tap('Reintentar esta guardia')
            expect(reply).to_have_count(0)
            ask('¿Y eso?',r'¿')
            ask('¿Qué le pasa?',opening)
            if system=='Respiratorio' and i==6:ask('¿Y desde cuándo?', 'semanas')
            p.once('dialog',lambda d:d.accept())
            p.get_by_role('link',name='Hipócrates: volver al inicio').tap()
            expect(p.locator('.hub-hero')).to_be_visible()
            print(system,i+1,'OK',flush=True)
    assert not remote,remote
