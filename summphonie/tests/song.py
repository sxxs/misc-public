"""The song in the browser: one part, the others one after the other, a part
again and back. Needs the static server on port 3000, like browser.py."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import math,wave,array,os
CHROME=os.environ.get('CHROME','/usr/bin/chromium')
scratch=Path('scratch').absolute()
scratch.mkdir(exist_ok=True)
sr=48000
data=[];phase=0
for pitch,beats in [(60,1),(62,1),(64,1),(60,1),(64,1),(65,1),(67,2)]:
    n=int(beats*.6*sr)
    for i in range(n):
        t=i/sr;phase+=2*math.pi*440*2**((pitch-69)/12)/sr
        data.append(.25*min(1,t/.02,max(0,(n/sr-.07-t)/.04))*(math.sin(phase)+.5*math.sin(2*phase)))
with wave.open(str(scratch/'song.wav'),'wb') as f:
    f.setparams((1,2,sr,0,'NONE','Uncompressed'))
    f.writeframes(array.array('h',(int(26000*x) for x in data)).tobytes())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(scratch/'song.wav')])
    page=browser.new_page(viewport=dict(width=320,height=760),permissions=['microphone'])
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto('http://127.0.0.1:3000/')
    heading=lambda text,time=9000: expect(page.locator('h1')).to_have_text(text,timeout=time)
    part=lambda n: page.locator('.parts button').nth(n)
    says=lambda n,text: expect(part(n).locator('small')).to_have_text(text)
    shot=lambda name: page.screenshot(path=str(scratch/(name+'.png')),full_page=True,animations='disabled')
    page.click('.switch button:nth-child(4)')
    says(0,'zuerst');part(1).click();expect(page.locator('#sing')).to_be_disabled()
    # Somebody shows how it could go.
    part(0).click();expect(page.locator('#tip')).to_contain_text('erzählt')
    page.click('#show');heading('Strophe zum Nachsingen');page.wait_for_timeout(900);shot('idea')
    assert page.locator('.roll i').count()>3
    page.click('#primary');heading('Summ einfach los!')
    # One take makes a whole song.
    page.click('#sing');heading('Ich höre zu!')
    expect(page.locator('#primary')).to_contain_text('Fertig · 1')
    page.wait_for_timeout(5300);page.click('#primary')
    heading('Intro',20000)
    assert page.locator('#flow button').all_text_contents()==['Intro','Strophe','Refrain','Strophe','Refrain','Bridge','Refrain','Schluss']
    says(0,'von dir');says(1,'erfunden')
    page.locator('#flow button').nth(2).click();heading('Refrain')
    expect(page.locator('.intro p')).to_contain_text('erfunden')
    expect(page.locator('#flow .on')).to_have_text('Refrain')
    page.wait_for_timeout(700);shot('song')
    assert page.evaluate('document.documentElement.scrollWidth')==320
    # The chorus: two bars of music, then silence.
    part(1).click();page.click('#sing');heading('Hör zu …')
    heading('4',6000);shot('lead');heading('Ich höre zu!',6000)
    expect(page.locator('.intro p')).to_contain_text('Refrain')
    page.wait_for_timeout(5000);page.click('#primary');heading('Intro',20000)
    says(1,'von dir');says(2,'erfunden');expect(page.locator('#undo')).to_be_hidden()
    page.click('#primary');heading('Deine Summphonie')
    expect(page.locator('#secondary')).to_have_text('Bridge summen')
    # Leaving in the middle of the music before, and starting at once
    page.click('#secondary');heading('Hör zu …');page.click('#secondary');heading('Deine Summphonie')
    page.click('#secondary');heading('Hör zu …');page.click('#primary');heading('Ich höre zu!',1500)
    page.wait_for_timeout(5000);page.click('#primary');heading('Intro',20000)
    says(2,'von dir')
    # The verse again, and the old one back
    part(0).click();page.click('#sing');heading('Hör zu …');page.click('#primary');heading('Ich höre zu!')
    page.wait_for_timeout(2500);page.click('#primary');heading('Intro',20000)
    expect(page.locator('#undo')).to_contain_text('Strophe')
    page.click('#undo');heading('Intro',20000);expect(page.locator('#undo')).to_be_hidden()
    # Dice: the chosen part changes, the music starts there, and back again
    sheet=lambda: page.evaluate("[...document.querySelectorAll('.roll i:not(.other)')].map(e=>[e.style.left,e.style.top].join()).join(' ')")
    part(1).click();page.locator('#flow button').nth(2).click();heading('Refrain');first=sheet()
    page.click('#tones');heading('Refrain',20000);says(1,'gewürfelt');says(0,'von dir');second=sheet();assert first!=second
    page.wait_for_timeout(300);shot('dice')
    page.click('#rhythm');heading('Refrain',20000);assert sheet() not in (first,second)
    page.click('#unroll');heading('Refrain',20000);assert sheet()==second
    page.click('#unroll');heading('Refrain',20000);assert sheet()==first
    says(1,'von dir');expect(page.locator('#unroll')).to_be_hidden()
    page.click('#primary');expect(page.locator('#secondary')).to_have_text('Neu anfangen')
    with page.expect_download() as d: page.click('#save')
    d.value.save_as(scratch/'song-out.wav')
    with wave.open(str(scratch/'song-out.wav'),'rb') as f: assert 90<f.getnframes()/f.getframerate()<150
    page.click('.switch button:nth-child(3)');heading('Nur du',20000)
    page.click('#tones');heading('Schritt 1',20000)
    page.click('#primary');page.click('#secondary');heading('Summ einfach los!')
    assert not errors,errors
    print('The song passed.')
    browser.close()
