"""Leaving the browser and coming back, as on an iPhone or a Mac with Safari:
every audio context of the page goes on running, but silently.
Needs the static server on port 3000, like browser.py."""
from playwright.sync_api import sync_playwright,expect
import os
CHROME=os.environ.get('CHROME','/usr/bin/chromium')
SCRIPT='''window.all=[];const R=AudioContext;window.AudioContext=class extends R{constructor(o){super(o);this.dead=false;all.push(this)}};
const o=AudioNode.prototype.connect;AudioNode.prototype.connect=function(t,...r){
 if(t instanceof AudioDestinationNode){const a=this.context.createAnalyser();a.fftSize=2048;this.context.ear=a;o.call(this,a)}return o.call(this,t,...r)};
window.loud=()=>Math.max(0,...all.filter(c=>!c.dead&&c.state==='running'&&c.ear).map(c=>{const x=new Float32Array(2048);c.ear.getFloatTimeDomainData(x);return Math.max(...x)}));
window.away=()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));for(const c of all)c.dead=true};
window.back=()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}'''
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script(SCRIPT)
    page.goto('http://127.0.0.1:3000/')
    playing=lambda: page.wait_for_function("document.body.dataset.state==='playing'",timeout=9000)
    heard=lambda: page.wait_for_function('loud()>0.02',timeout=6000)
    page.click('#secondary');playing();heard()
    for step in ['#secondary','.switch button:nth-child(3)','.switch button:nth-child(3)','#original']:
        page.evaluate('away()');page.wait_for_timeout(300);page.evaluate('back()')
        assert page.evaluate('document.body.dataset.state')=='ready'
        page.click(step)
        heard()
    assert page.evaluate("all.filter(c=>c.state!=='closed').length")==1
    assert not errors,errors
    print('Sound comes back every time.')
    browser.close()
