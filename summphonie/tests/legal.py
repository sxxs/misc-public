"""The verifiable claims of the privacy page, and both legal pages on a small phone.

Sings, builds a remix and a film, and watches every request and every store.
"""
import array,math,os,wave
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base='http://127.0.0.1:3000/'
scratch=Path(__file__).resolve().parents[1]/'scratch';scratch.mkdir(exist_ok=True)
# four short notes with a clear start, good as a melody and as a beat
sr=48000;data=[0.0]*(sr*24//10)
for k,hz in enumerate([220,262,330,262]):
    for i in range(int(.45*sr)):
        t=i/sr;data[int(k*.6*sr)+i]=min(1,t/.004)*math.exp(-t*3)*min(1,(.45-t)/.03)*sum(math.sin(2*math.pi*hz*h*t)/h for h in (1,2,3))*.35
with wave.open(str(scratch/'legal.wav'),'wb') as f:
    f.setparams((1,2,sr,0,'NONE','Uncompressed'));f.writeframes(array.array('h',(int(26000*x) for x in data)).tobytes())
flags=['--use-file-for-fake-audio-capture='+str(scratch/'legal.wav'),'--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=flags)
    c=b.new_context(viewport={'width':320,'height':640},accept_downloads=True)
    page=c.new_page();sent=[]
    page.on('request',lambda r:sent.append((r.method,r.url,bool(r.post_data_buffer))))
    page.on('websocket',lambda w:sent.append(('WS',w.url,True)))
    page.goto(base)
    # the microphone is off before and after a take
    page.evaluate("""()=>{const ask=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.mics=[]
      navigator.mediaDevices.getUserMedia=async w=>{const s=await ask(w);mics.push(...s.getTracks());return s}}""")
    page.click('#primary');page.wait_for_function('mics.length>0')
    page.wait_for_function("mics.every(t=>t.readyState==='ended')",timeout=20000)
    expect(page.locator('#film')).to_be_visible(timeout=30000)
    page.click('#film');page.wait_for_function("[...document.querySelectorAll('#film-kinds img')].every(i=>i.naturalWidth===360)")
    page.screenshot(path=scratch/'film-kinds-small.png')
    assert page.evaluate("document.querySelector('#cinema').scrollWidth<=document.querySelector('#cinema').clientWidth")
    page.click('[data-film=notes]');page.wait_for_timeout(5000);page.click('#film-exit')
    # a beat of one's own noises; starting anew throws them away, the pattern stays
    page.wait_for_function("document.body.dataset.state==='ready'");page.click('#beat');page.click('#beat-record')
    expect(page.locator('#beat-info')).to_contain_text('Das ist dein Beat',timeout=12000)
    expect(page.locator('#beat-own')).to_be_checked();page.click('#beat-apply')
    page.wait_for_function("document.body.dataset.state==='playing'",timeout=30000)
    page.click('#primary');page.click('#beat');expect(page.locator('#beat-own')).to_be_visible();page.click('#beat-exit')
    page.click('#reset');page.click('#beat')
    expect(page.locator('#beat-own')).to_be_hidden();expect(page.locator('#beat-own')).not_to_be_checked()
    assert page.locator('.beat-row button[aria-pressed=true]').count()
    page.click('#beat-exit')
    foreign=[r for r in sent if not r[1].startswith((base,'blob:','data:'))]
    assert not foreign,foreign
    assert all(m=='GET' and not body for m,_,body in sent),[r for r in sent if r[0]!='GET' or r[2]]
    stores=page.evaluate("""async()=>[localStorage.length,sessionStorage.length,(await indexedDB.databases()).length,(await caches.keys()).length,(await navigator.serviceWorker.getRegistrations()).length]""")
    assert stores==[0]*5,stores
    assert not c.cookies()
    for name in ['datenschutz','impressum']:
        page.goto(base);page.click(f'footer a[href="{name}.html"]')
        expect(page.locator('h1')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
        for href in page.eval_on_selector_all('a','l=>l.map(a=>a.href)'):
            if href.startswith(base): assert c.request.get(href).ok,href
        page.screenshot(path=scratch/f'{name}.png',full_page=True)
    b.close()
print('Nothing is sent, nothing is stored, both pages are reachable.')
