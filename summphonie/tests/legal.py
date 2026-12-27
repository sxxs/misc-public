"""The verifiable claims of the privacy page, and both legal pages on a small phone.

Sings, builds a remix and a film, and watches every request and every store.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base='http://127.0.0.1:3000/'
scratch=Path(__file__).resolve().parents[1]/'scratch';scratch.mkdir(exist_ok=True)
flags=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']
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
    page.wait_for_timeout(1500)
    if page.locator('#film').is_hidden():
        page.click('#secondary')
    expect(page.locator('#film')).to_be_visible(timeout=30000)
    page.click('#film');page.wait_for_function("[...document.querySelectorAll('#film-kinds img')].every(i=>i.naturalWidth===360)")
    page.screenshot(path=scratch/'film-kinds-small.png')
    assert page.evaluate("document.querySelector('#cinema').scrollWidth<=document.querySelector('#cinema').clientWidth")
    page.click('[data-film=notes]');page.wait_for_timeout(5000);page.click('#film-exit')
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
