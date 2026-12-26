"""Browser integration for the count-in, guided capture and playback."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import math,wave,array,os
CHROME=os.environ.get('CHROME','/usr/bin/chromium')
scratch=Path('scratch').absolute()
scratch.mkdir(exist_ok=True)
sr=48000
with wave.open(str(scratch/'hum.wav'),'wb') as f:
    f.setparams((1,2,sr,0,'NONE','Uncompressed'))
    def tone(t):
        note=int(t/.5)%4
        phase=2*math.pi*t*[221,262,292,246][note]
        return int(9000*(math.sin(phase)+.35*math.sin(phase*2))) if .04<t%.5<.46 else 0
    f.writeframes(array.array('h',(tone(i/sr) for i in range(8*sr))).tobytes())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME, args=[
        '--no-sandbox','--use-fake-device-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(scratch/'hum.wav')])
    page=browser.new_page(viewport=dict(width=390,height=844),permissions=['microphone'])
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg:print(msg.text) if msg.type=='error' else None)
    page.add_init_script('''window.tracks=[]
    const md=navigator.mediaDevices
    const get=md.getUserMedia.bind(md)
    md.getUserMedia=async opts=>{
        const s=await get(opts)
        tracks.push(...s.getTracks())
        return s
    }''')
    page.goto('http://127.0.0.1:3000/')
    def shot(name):
        page.screenshot(path=str(scratch/(name+'.png')),animations='disabled')
    def click(selector):
        page.locator(selector).click(timeout=5000)
    def live():
        return page.evaluate('tracks.filter(t=>t.readyState==="live").length')
    click('#inspire')
    expect(page.locator('#jam')).to_be_visible()
    expect(page.locator('.loop .on')).to_have_count(1)
    assert page.evaluate('tracks.length')==0
    shot('guide')
    page.select_option('#progression',label='a-Moll')
    page.select_option('#jam-style','funk')
    click('#faster')
    expect(page.locator('#jam-bpm')).to_have_text('105 BPM')
    assert page.locator('.loop b').all_text_contents()==['Am','F','C','G']
    click('#join')
    expect(page.locator('#jam-title')).to_have_text('Gleich geht’s los!')
    assert live()==1
    click('#exit')
    assert live()==0
    click('#inspire')
    page.select_option('#progression',label='G-Dur')
    click('#join')
    expect(page.locator('#jam-title')).to_have_text('Jetzt summen!')
    shot('jam')
    expect(page.locator('h1')).to_have_text('Dein Motiv',timeout=12000)
    assert live()==0
    assert page.locator('#changes span').all_text_contents()==['G','D','Em','C']
    expect(page.locator('#changes .on')).to_have_count(1)
    shot('guided-result')
    expect(page.locator('h1')).to_have_text('Die Antwort',timeout=6500)
    expect(page.locator('#changes span').first).to_have_class('on')
    click('#primary')
    with page.expect_download() as downloaded:
        click('#save')
    file=scratch/'guided.wav'
    downloaded.value.save_as(file)
    with wave.open(str(file),'rb') as f:
        assert abs(f.getnframes()/f.getframerate()-(52*.6+1.45))<.01
    page.click('#fine summary')
    click('#autoTune')
    expect(page.locator('h1')).to_have_text('Dein Motiv')
    click('#sync')
    expect(page.locator('h1')).to_have_text('Dein Motiv')
    expect(page.locator('#timing-label')).to_have_text('Notenlängen')
    click('#primary')
    click('#reset')
    click('#inspire')
    page.context.clear_permissions()
    page.context.grant_permissions([],origin='http://127.0.0.1:3000')
    click('#join')
    expect(page.locator('#jam-info')).to_contain_text('Mikrofon gesperrt')
    click('#exit')
    assert not errors,errors
    print('Preview, count-in, cancellation, capture, guided replay, WAV and permission errors passed.')
    browser.close()
