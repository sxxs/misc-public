"""Beat, effects, levels and the film in the browser.
Needs the static server on port 3000, like browser.py."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import math,wave,array,os,random
CHROME=os.environ.get('CHROME','/usr/bin/chromium')
scratch=Path('scratch').absolute()
scratch.mkdir(exist_ok=True)
sr=48000
# "Boom chak boom boom chak" at 100 beats per minute, again and again
random.seed(3)
data=[0.0]*(sr*24//5)
for step,kind in [(0,'k'),(2,'s'),(3,'k'),(4,'k'),(6,'s'),(8,'k'),(10,'s'),(11,'k'),(12,'k'),(14,'s')]:
    at=int((.02+step*.3)*sr);low=0
    for i in range(int(.12*sr)):
        t=i/sr;low+=.35*(random.uniform(-1,1)-low)
        data[at+i]+=math.exp(-t*28)*min(1,t/.004)*(.5*math.sin(2*math.pi*105*t) if kind=='k' else .7*low)
with wave.open(str(scratch/'beat.wav'),'wb') as f:
    f.setparams((1,2,sr,0,'NONE','Uncompressed'))
    f.writeframes(array.array('h',(int(26000*x) for x in data)).tobytes())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(scratch/'beat.wav')])
    page=browser.new_page(viewport=dict(width=320,height=760),permissions=['microphone'])
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto('http://127.0.0.1:3000/?messen')
    state=lambda s: page.wait_for_function('s=>document.body.dataset.state===s',arg=s,timeout=9000)
    on=lambda: page.locator('.beat-row button[aria-pressed=true]').count()
    shot=lambda name: page.screenshot(path=str(scratch/(name+'.png')),animations='disabled')
    page.click('#secondary');state('playing')
    page.click('.switch button:nth-child(3)');state('working');state('playing')
    # Tapping
    page.click('#beat')
    expect(page.locator('#drummer')).to_be_visible()
    before=on()
    page.locator('[data-drum=snare] button').nth(3).click()
    assert on()==before+1
    page.click('#beat-idea')
    expect(page.locator('.beat-row button.now').first).to_be_visible()
    shot('beat')
    assert page.evaluate('document.documentElement.scrollWidth')==320
    page.click('#beat-apply');state('playing')
    # The music starts where the drums come in.
    expect(page.locator('h1')).to_have_text('Schritt 2',timeout=4000)
    expect(page.locator('#beat span')).to_have_text('Dein Beat')
    # Beatboxing
    page.click('#beat');page.click('#beat-record')
    expect(page.locator('#beat-record')).to_contain_text('Fertig ·')
    expect(page.locator('#beat-info')).to_contain_text('Das ist dein Beat',timeout=9000)
    expect(page.locator('#beat-own')).to_be_checked()
    found=page.evaluate("[...document.querySelectorAll('.beat-row')].map(r=>[...r.querySelectorAll('button')].map(b=>b.ariaPressed==='true'?'x':'.').join(''))")
    print('heard',found,page.locator('#beat-info').text_content())
    assert sum(r.count('x') for r in found)>=4
    page.click('#beat-apply');state('playing')
    # Levels: goes on at the same place
    page.wait_for_timeout(2500)
    bar=lambda: page.evaluate("parseFloat(document.querySelector('#fx-pad i').style.left)")
    was=bar()
    page.locator('#voice2').evaluate("e=>{e.value=30;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}")
    state('working');state('playing');page.wait_for_timeout(300)
    assert was-3<bar()<was+12,(was,bar())
    # Effects: presets, a suggestion, drawing
    page.get_by_role('button',name='Drop').click()
    page.get_by_role('button',name='Pumpen').click()
    page.click('#fx-idea')
    pad=page.locator('#fx-pad');pad.scroll_into_view_if_needed();box=pad.bounding_box()
    page.mouse.move(box['x']+20,box['y']+20);page.mouse.down()
    page.mouse.move(box['x']+box['width']-20,box['y']+box['height']-15,steps=12);page.mouse.up()
    expect(page.locator('#fx-presets [aria-pressed=true]')).to_have_count(0)
    state('playing')
    shot('effects')
    with page.expect_download() as d: page.click('#save')
    d.value.save_as(scratch/'effects.wav')
    with wave.open(str(scratch/'effects.wav'),'rb') as f: assert f.getnframes()>20*32000
    # Leaving in the middle of a film
    page.click('#film');page.click('[data-film=birds]');page.wait_for_timeout(1500);page.click('#film-exit')
    expect(page.locator('#cinema')).to_be_hidden()
    # A whole film, in a short piece
    page.click('#fine summary')
    page.select_option('#bpm','135');state('working');state('playing')
    for kind in ['birds','notes']:
        page.click('#film');shot('film-kinds');page.click(f'[data-film={kind}]')
        page.wait_for_timeout(9000);shot('film-'+kind)
        expect(page.locator('#film-save')).to_be_visible(timeout=45000)
        expect(page.locator('#film-info')).to_contain_text('Bilder pro Sekunde');print(page.locator('#film-info').text_content())
        with page.expect_download() as d: page.click('#film-save')
        file=scratch/(f'film-{kind}.'+d.value.suggested_filename.split('.')[-1]);d.value.save_as(file)
        print(d.value.suggested_filename,file.stat().st_size)
        assert file.stat().st_size>300000
        page.click('#film-exit')
        expect(page.locator('#cinema')).to_be_hidden()
        state('ready')
    for style in ['chip','electro']:
        page.click(f'[data-style={style}]');state('working');state('playing')
    assert not errors,errors
    print('Beat, effects, levels and film passed.')
    browser.close()
