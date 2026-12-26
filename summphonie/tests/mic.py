"""Microphone trouble as it happens on phones and laptops, replayed in Chromium.
Needs the static server on port 3000, like browser.py."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import math,wave,array,os
CHROME=os.environ.get('CHROME','/usr/bin/chromium')
scratch=Path('scratch').absolute()
scratch.mkdir(exist_ok=True)
sr=48000
with wave.open(str(scratch/'mic.wav'),'wb') as f:
    f.setparams((1,2,sr,0,'NONE','Uncompressed'))
    f.writeframes(array.array('h',(int(9000*math.sin(2*math.pi*t/sr*[220,262,330,247][t//(sr//2)%4])*(t%(sr//2)<sr*.44)) for t in range(6*sr))).tobytes())

COUNT='''window.asked=[];window.tracks=[];const md=navigator.mediaDevices;const get=md.getUserMedia.bind(md);
md.getUserMedia=async o=>{asked.push(o);const s=await fake(o,()=>get(o),asked.length);tracks.push(...s.getTracks());return s};'''
CASES={
 # name: (script before the page, expected heading, expected text)
 'normal':('window.fake=(o,real)=>real()','Ich höre zu!',None),
 'resume hangs until the first context is replaced':('''window.fake=(o,real)=>real();let n=0;const R=AudioContext;
   window.AudioContext=class extends R{constructor(o){super(o);this.bad=!n++;if(this.bad)this.suspend()}
   resume(){return this.bad?new Promise(()=>{}):super.resume()}
   get state(){return this.bad?'suspended':super.state}}''','Ich höre zu!',None),
 'busy at first':('''window.fake=(o,real,n)=>n===1?Promise.reject(new DOMException('busy','NotReadableError')):real()''','Ich höre zu!',None),
 'settings refused':('''window.fake=(o,real)=>o.audio===true?real():Promise.reject(new DOMException('no','OverconstrainedError'))''','Ich höre zu!',None),
 'first context gets another sample rate':('''window.fake=(o,real)=>real();let n=0;const make=AudioContext.prototype.createMediaStreamSource;
   AudioContext.prototype.createMediaStreamSource=function(s){if(!n++)throw new DOMException('rate','NotSupportedError');return make.call(this,s)}''','Ich höre zu!',None),
 'worklet missing':('window.fake=(o,real)=>real();AudioWorklet.prototype.addModule=()=>Promise.reject(new Error())','Ich höre zu!',None),
 'page hidden by the question':('''window.fake=async(o,real)=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});
   document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,300));
   Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));return real()}''','Ich höre zu!',None),
 'silent device':('''window.fake=async()=>{const c=new AudioContext();const d=c.createMediaStreamDestination();const g=c.createGain();g.gain.value=0;
   const o=c.createOscillator();o.connect(g).connect(d);o.start();return d.stream}''','Das Mikrofon ist stumm','andere Apps'),
 'dismissed':('''window.fake=()=>Promise.reject(new DOMException('Permission dismissed','NotAllowedError'));
   navigator.permissions.query=async()=>({state:'prompt'})''','Noch keine Freigabe','noch einmal'),
 'blocked':('''window.fake=()=>Promise.reject(new DOMException('Permission denied','NotAllowedError'));
   navigator.permissions.query=async()=>({state:'denied'})''','Mikrofon gesperrt','Adresszeile'),
 'blocked by the system':('''window.fake=()=>Promise.reject(new DOMException('Permission denied by system','NotAllowedError'))''','Mikrofon gesperrt','Systemeinstellungen'),
 'none':('''window.fake=()=>Promise.reject(new DOMException('x','NotFoundError'))''','Kein Mikrofon','Schließ'),
}
failed=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-fake-device-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(scratch/'mic.wav')])
    for name,(script,heading,text) in CASES.items():
        context=browser.new_context(permissions=['microphone'])
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(script+';\n'+COUNT)
        page.goto('http://127.0.0.1:3000/')
        try:
            page.click('#primary')
            expect(page.locator('h1')).to_have_text(heading,timeout=9000)
            if text: expect(page.locator('.intro p')).to_contain_text(text)
            else:
                # It has to end up in music, and the microphone has to be off.
                page.wait_for_timeout(2300)
                page.click('#primary')
                expect(page.locator('h1')).to_have_text('Dein Motiv',timeout=9000)
                expect(page.locator('#method')).to_contain_text('Töne')
            assert page.evaluate('tracks.every(t=>t.readyState==="ended")'),'track still live'
            assert not errors,errors
            print('ok  ',name)
        except AssertionError as e:
            failed.append(name)
            print('FAIL',name,'|',page.locator('h1').inner_text(),'|',str(e)[:200])
        context.close()
    # The question comes with the tap, before anything else is awaited.
    page=browser.new_page(permissions=['microphone'])
    page.add_init_script('window.fake=(o,real)=>real();'+COUNT)
    page.goto('http://127.0.0.1:3000/')
    assert page.evaluate('document.querySelector("#primary").click(),asked.length')==1
    browser.close()
assert not failed,failed
