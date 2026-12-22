"""Verify the mobile home link and the distinction between missing and failed media."""
import os
import re
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'))
    page = chromium.new_page(viewport={'width': 320, 'height': 640}, is_mobile=True, has_touch=True)
    base = os.environ['BASE_URL']

    def open_guard(title):
        page.goto(base)
        if page.get_by_role('button',name='Jugar como invitado').is_visible(): page.get_by_role('button',name='Jugar como invitado').first.click()
        for name in ('Jugar guardia', 'Elegir sistema', 'Respiratorio'):
            page.get_by_role('button', name=name, exact=True).tap()
        page.get_by_role('button', name=re.compile(title)).tap()
        page.get_by_role('button', name='Atender', exact=True).tap()

    open_guard('Cada noche me cuesta acostarme')
    page.get_by_role('button', name='Ir a Decidir', exact=True).tap()
    page.get_by_role('textbox', name='Hipótesis').fill('En evaluación')
    logo = page.get_by_role('link', name='Hipócrates: volver al inicio')
    expect(logo).to_be_in_viewport()
    assert logo.bounding_box()['height'] >= 44
    assert page.evaluate('document.scrollingElement.scrollWidth <= innerWidth')
    page.once('dialog', lambda dialog: dialog.dismiss())
    logo.tap()
    expect(page.get_by_role('textbox', name='Hipótesis')).to_have_value('En evaluación')
    page.get_by_role('button', name='Estudios', exact=True).tap()
    page.get_by_role('button', name='Rx de tórax Solicitar', exact=True).tap()
    page.get_by_role('button', name='Rx de tórax Ver resultado', exact=True).tap()
    expect(page.get_by_text('Solo informe.', exact=False)).to_be_visible()
    expect(page.get_by_role('heading', name='Informe', exact=True)).to_be_visible()
    page.get_by_role('button', name='Volver al box', exact=True).tap()
    page.once('dialog', lambda dialog: dialog.accept())
    logo.tap()
    expect(page.get_by_role('button', name='Jugar guardia', exact=True)).to_be_visible()

    page.route('**/estudios/torax-pa-*.png', lambda route: route.abort())
    open_guard('Una puntada al respirar')
    page.get_by_role('button', name='Estudios', exact=True).tap()
    page.get_by_role('button', name=re.compile('^Rx de tórax.*min')).tap()
    page.get_by_role('button', name='Rx de tórax Ver resultado', exact=True).tap()
    expect(page.get_by_role('status')).to_contain_text('La imagen no pudo cargarse')
    expect(page.get_by_role('heading', name='Informe', exact=True)).to_be_visible()
    print('320 px: cancelar/volver, informe sin imagen y error de carga, OK')
