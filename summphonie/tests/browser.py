"""Run from the workspace with the static server on port 3000 and Playwright installed."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import math, struct, wave, array, os
CHROME=os.environ.get('CHROME','/usr/bin/chromium')
scratch=Path('scratch').absolute()
scratch.mkdir(exist_ok=True)
sr=48000
with wave.open(str(scratch/'tones.wav'),'wb') as f:
    f.setparams((1,2,sr,0,'NONE','Uncompressed'))
    def tone(t):
        note=int(t/.55)%4
        phase=2*math.pi*t*[200,250,300,224][note]
        return int(9000*(math.sin(phase)+.35*math.sin(phase*2))) if .04<t%.55<.48 else 0
    f.writeframes(array.array('h',(tone(i/sr) for i in range(7*sr))).tobytes())

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME, args=[
        '--no-sandbox','--use-fake-device-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(scratch/'tones.wav')])
    url='http://127.0.0.1:3000/'
    page=browser.new_page(viewport=dict(width=390,height=844),permissions=['microphone'])
    errors=[]
    page.on('pageerror',lambda e: errors.append(e))
    page.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
    page.on('request',lambda req:errors.append(req.url) if not req.url.startswith((url,'blob:')) else None)
    page.goto(url)
    def shot(name):
        page.screenshot(path=str(scratch/(name+'.png')),animations='disabled')
        if page.evaluate('document.body.scrollWidth>window.innerWidth'): errors.append(name+' overflow')
    def heading(text,timeout=5000):
        expect(page.locator('h1')).to_have_text(text,timeout=timeout)
    def click(selector):
        page.locator(selector).click(timeout=4000)
    expect(page.locator('.switch button').nth(0)).to_have_attribute('aria-pressed','true')
    click('#how')
    expect(page.locator('#help-dialog')).to_be_visible()
    click('#gotit')
    click('#secondary')
    heading('Das Beispiel')
    click('#volume')
    expect(page.locator('#volume')).to_have_attribute('aria-label','Ton einschalten')
    click('#volume')
    heading('Die Antwort')
    heading('Das zweite Thema',15000)
    heading('Alle zusammen',15000)
    heading('Jetzt bist du dran!',20000)
    shot('done')
    expect(page.locator('#method')).to_contain_text('3 Töne')
    def set_range(name,value):
        page.locator('#'+name).evaluate('''(slider,v)=>{
          slider.value=v
          for(const event of ['input','change'])slider.dispatchEvent(new Event(event,{bubbles:true}))
        }''',value)
        heading('Das Beispiel')
    page.click('#fine summary')
    set_range('pitch',4)
    expect(page.locator('#method')).to_contain_text('8 Töne')
    set_range('pitch',0)
    expect(page.locator('#method')).to_contain_text('3 Töne')
    set_range('timing',0)
    click('label[for=four]')
    heading('Das Beispiel')
    expect(page.locator('#changes span')).to_have_count(4)
    expect(page.locator('#changes .on')).to_have_count(1)
    page.select_option('#mode','major')
    heading('Das Beispiel')
    page.wait_for_timeout(150)
    shot('pop')
    for style in ['funk','classical','rock','groove','free','orchestra','swing','children','christmas','pop']:
        click(f'[data-style={style}]')
        heading('Das Beispiel')
        expect(page.locator(f'[data-style={style}]')).to_have_attribute('aria-pressed','true')
    click('#restore')
    heading('Das Beispiel')
    expect(page.locator('#four')).not_to_be_checked()
    click('#primary')
    click('#primary')
    heading('Ich höre zu!')
    page.wait_for_timeout(1750)
    shot('record')
    click('#primary')
    heading('Dein Motiv')
    shot('play')
    click('#original')
    heading('Das Original')
    click('#original')
    heading('Dein Motiv')
    for num in [3,2,1]:
        click(f'.switch button:nth-child({num})')
        expect(page.locator(f'.switch button:nth-child({num})')).to_have_attribute('aria-pressed','true')
        heading('Nur du' if num==3 else 'Dein Motiv')
        expect(page.locator('#pitch')).to_be_enabled()
    click('#primary')
    heading('Deine Summphonie')
    for index in range(2,5):
        click(f'.card:nth-child({index})')
        heading('Dein Motiv')
        click('#primary')
    shot('result')
    with page.expect_download() as downloaded:
        click('#save')
    file=scratch/'piece.wav'
    downloaded.value.save_as(file)
    with wave.open(str(file),'rb') as f:
        assert f.getnchannels()==2 and f.getframerate()==32000
        assert f.getnframes()>20*32000
        data=array.array('h',f.readframes(f.getnframes()))
        print('WAV',len(data)//2/32000,'seconds, peak',max(data))
        assert 8000<max(data)<32767
    # The next part makes it a song, and the other variants keep both parts.
    click('#secondary')
    heading('Hör zu …')
    heading('Ich höre zu!',12000)
    page.wait_for_timeout(2500)
    click('#primary')
    heading('Intro',20000)
    click('.switch button:nth-child(1)')
    heading('Dein Motiv',10000)
    expect(page.locator('.intro p')).to_contain_text('Teil 1 von 2')
    click('#primary')
    click('.switch button:nth-child(2)')
    heading('Dein Motiv')
    expect(page.locator('.intro p')).to_contain_text('Teil 1 von 2')
    click('#primary')
    click('#reset')
    expect(page.locator('#original')).to_be_hidden()
    heading('Summ einfach los!')
    click('#primary')
    heading('Ich höre zu!')
    click('#secondary')
    heading('Summ einfach los!')
    page.context.clear_permissions()
    page.context.grant_permissions([],origin=url)
    click('#primary')
    heading('Mikrofon gesperrt')
    shot('denied')
    click('#secondary')
    heading('Das Beispiel')
    print(errors)
    assert not errors
    browser.close()
