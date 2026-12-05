import os,sys,json,time
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
u=urlparse(os.environ.get('HTTPS_PROXY',''))
proxy={'server':f'{u.scheme}://{u.hostname}:{u.port}'} if u.hostname else None
base=os.environ.get('NEMIX_QA_BASE','http://127.0.0.1:8772')
if base.startswith('http://127.0.0.1'):proxy=None
mode=sys.argv[1]
with sync_playwright() as p:
 b=p.webkit.launch(proxy=proxy) if mode=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox','--ignore-certificate-errors'],proxy=proxy)
 for w,h,path in ([(375,667,'/'),(375,550,'/nemix-preview/')] if mode=='webkit' else [(390,844,'/'),(1280,800,'/nemix-preview/')]):
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w<500,is_mobile=w<500,ignore_https_errors=True)
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(base+path,wait_until='domcontentloaded',timeout=17000)
  page.locator('#workers [data-worker]').nth(11).wait_for(timeout=12000)
  page.wait_for_timeout(550)
  assert page.locator('body').inner_text().find('Nived NB')==-1
  assert page.locator('#scenery g, #routes [data-route], #station-controls .station').count()==0
  assert page.locator('#workers [data-worker]').count()==12
  page.screenshot(path=f'/tmp/assembly-{mode}-{w}-{h}-start.png',scale='css')
  page.evaluate("""() => {window.acted={build:false,name:false,link:false};
   function watch(){const all=[...document.querySelectorAll('#workers [data-activity]')];
   if(all.some(a=>a.dataset.activity==='build')) acted.build=true;
   const name=document.querySelector('[data-exhibit=foundation] [data-lettering]');
   if(name&&name.textContent.length>0&&name.textContent!=='Nived NB'&&all.some(a=>a.dataset.activity==='exhibit-build'))acted.name=true;
   if(document.querySelector('[data-exhibit=mind] a, [data-exhibit=pod] a'))acted.link=true;
   requestAnimationFrame(watch)}requestAnimationFrame(watch);
  }""")
  # A single small scroll must be enough; no second swipe or scroll-to-end.
  t=time.monotonic();page.evaluate('scrollTo(0,24)')
  page.locator('#workers [data-activity=build]').first.wait_for(timeout=9000)
  page.screenshot(path=f'/tmp/assembly-{mode}-{w}-{h}-work.png',scale='css')
  page.wait_for_function("""() => document.querySelector('[data-exhibit=foundation] [data-lettering]')?.textContent==='Nived NB'""",timeout=17000)
  seconds_name=round(time.monotonic()-t,1)
  for label in ['Enter MyPod','Enter Living Mind']:
   page.get_by_role('link',name=label).wait_for(state='visible',timeout=26000)
  seconds_links=round(time.monotonic()-t,1)
  print(mode,w,h,path,'name',seconds_name,'links',seconds_links,'actions',page.evaluate('acted'),flush=True)
  assert page.evaluate('acted.build&&acted.name'),page.evaluate('acted')
  assert page.evaluate('scrollY===24&&document.documentElement.scrollWidth<=innerWidth') and not errors
  page.screenshot(path=f'/tmp/assembly-{mode}-{w}-{h}-built.png',scale='css')
  for label in ['Enter MyPod','Enter Living Mind']:
   link=page.get_by_role('link',name=label);href=link.get_attribute('href')
   assert link.evaluate("""a=>{const b=a.getBoundingClientRect();return b.height>=44&&a.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}""")
   page.route('**'+href,lambda route:route.fulfill(status=204))
   with page.expect_request(lambda r:r.url.endswith(href),timeout=8000):
    if w<500: link.tap(timeout=6500)
    else: link.click(timeout=6500)
  page.evaluate('scrollTo(0,0)'); page.wait_for_timeout(550)
  assert page.get_by_role('link',name='Enter Living Mind').is_visible()
  assert page.locator('#station-controls a').count()==2
  page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
  page.wait_for_function("""() => document.querySelectorAll('#scenery [data-facility]').length>=14""",timeout=25000)
  page.get_by_role('button',name='Run a maintenance drill in Living Mind').click(timeout=6500)
  page.wait_for_function("""() => document.querySelector('#station-controls [data-exhibit=mind] button').dataset.service==='restored'""",timeout=30000)
  assert not errors,errors
  print(mode,w,h,'links tappable, short scroll sufficient, backwards preserved, maintenance restored',flush=True)
  page.close()
