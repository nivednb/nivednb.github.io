from playwright.sync_api import sync_playwright
import json,time,os
base=os.environ.get('NEMIX_TEST_URL','http://127.0.0.1:8768/nemix-preview/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 for w,h in [(1280,800),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=w==390,is_mobile=w==390)
  errors=[]; requests=[]; failures=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('response',lambda res: requests.append((res.url,res.status)))
  page.on('requestfailed',lambda req: failures.append((req.url,req.failure)))
  page.add_init_script('window.frameTimes=[]; let old;function meter(t){if(old&&document.visibilityState==="visible")frameTimes.push(t-old);old=t;requestAnimationFrame(meter)} requestAnimationFrame(meter);')
  page.goto(base)
  page.locator('#workers [data-worker]').first.wait_for()
  page.evaluate("""() => {
   let seen=false;
   new MutationObserver(() => {
    if(!seen && [...document.querySelectorAll('#routes .roadbed')].some(p=>{const x=+p.getAttribute('stroke-dashoffset');return x>0&&x<1})) {seen=true;window.partialRoadSeen=true;}
   }).observe(document.querySelector('#routes'),{attributes:true,childList:true,subtree:true});
  }""")
  read="""() => ({height:document.documentElement.scrollHeight,scrollY:scrollY,over:document.documentElement.scrollWidth>innerWidth,polys:document.querySelectorAll('#scenery polygon').length,n:document.querySelectorAll('[data-worker]').length,residents:document.querySelectorAll('[data-crew=resident]').length,links:[...document.querySelectorAll('#station-controls a')].map(e=>[e.getAttribute('href'),e.getBoundingClientRect().width,e.getBoundingClientRect().height]),focus:document.activeElement?.textContent?.trim().slice(0,40)})"""
  page.wait_for_timeout(750)
  start=page.evaluate(read);assert not start['polys'] and start['n']==12 and not start['links'];assert start['scrollY']==0
  page.screenshot(path=f'/tmp/nemix-qa-genesis-{w}.png')
  page.mouse.move(w/2,h/2)
  if w==390:
   client=page.context.new_cdp_session(page)
   for typ,y in [('touchStart',720),('touchMove',690),('touchMove',640),('touchEnd',0)]:
    client.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[] if typ=='touchEnd' else [{'x':175,'y':y}]})
  else: page.mouse.wheel(0,40)
  page.locator('#scenery polygon').first.wait_for(timeout=14000)
  early=page.evaluate(read);assert early['scrollY']>0 and early['polys']>0
  page.screenshot(path=f'/tmp/nemix-qa-construction-{w}.png')
  t=time.monotonic();page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
  page.get_by_role('link',name='Enter MyPod').wait_for(state='attached',timeout=45000);pod=round(time.monotonic()-t,1)
  page.get_by_role('link',name='Enter Living Mind').wait_for(state='attached',timeout=45000);mind=round(time.monotonic()-t,1)
  page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
  page.wait_for_timeout(350)
  end=page.evaluate(read)
  page.screenshot(path=f'/tmp/nemix-qa-operations-{w}.png')
  page.screenshot(path=f'/tmp/nemix-qa-full-{w}.png',full_page=True)
  assert len(end['links'])==2 and all(z[1]>=44 and z[2]>=44 for z in end['links']) and not(end['over']) and not errors
  assert end['residents']>0
  assert page.evaluate('window.partialRoadSeen===true')
  assert page.locator('#routes [data-builder]').count()>0
  drill=page.get_by_role('button',name='Run a maintenance drill in Living Mind')
  drill.click()
  page.wait_for_function("""() => ['requested','repairing','restored'].includes(document.querySelector('[data-exhibit=mind] button').dataset.service)""")
  page.wait_for_function("""() => document.querySelector('[data-exhibit=mind] button').dataset.service==='restored'""",timeout=30000)
  assert drill.get_attribute('aria-disabled')=='false'
  page.evaluate('scrollTo(0,0)');page.wait_for_timeout(300)
  backward=page.evaluate(read);assert len(backward['links'])==2 and backward['polys']>=early['polys']
  for name,path in [('Living Mind','/living-mind-tour-preview/'),('MyPod','/MyPod/')]:
   page.route('**'+path,lambda r:r.fulfill(status=204))
   link=page.get_by_role('link',name='Enter '+name)
   link.focus();page.wait_for_timeout(100);assert page.evaluate('document.activeElement.tagName')=='A'
   with page.expect_request(lambda r:r.url.endswith(path)):
    if name=='Living Mind': link.press('Enter')
    else: link.click()
   page.wait_for_timeout(100)
  bounds=page.locator('#station-controls a').evaluate_all('(links)=>links.map(a=>{let b=a.getBoundingClientRect();return [b.left,b.right,b.top,b.bottom]})')
  hits=page.locator('#station-controls a').evaluate_all('(links)=>links.map(a=>{let b=a.getBoundingClientRect();a.scrollIntoView({block:"nearest"});b=a.getBoundingClientRect();let hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return a.contains(hit)})')
  assert all(hits),hits
  notes=page.locator('#station-controls a').evaluate_all('(links)=>links.map(a=>[a.clientHeight,a.scrollHeight])')
  assert all(scroll<=client+2 for client,scroll in notes),notes
  (al,ar,at,ab),(bl,br,bt,bb)=bounds
  assert ar<=bl or br<=al or ab<=bt or bb<=at, bounds
  frames=page.evaluate('frameTimes.slice(0,2400).sort((a,b)=>a-b)')
  print(w,json.dumps(dict(start=start,early=early,bottom=end,back=backward,pod_s=pod,mind_s=mind,drill='restored',frame_p95=round(frames[int(.95*len(frames))],1),worst=round(max(frames),1),resources=requests[:18],errors=errors,failed=failures)),flush=True)
  page.close()
 page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
 page.goto(base)
 page.locator('#workers [data-worker]').first.wait_for()
 get=lambda:page.locator('#workers [data-worker]').first.get_attribute('transform')
 t=get();page.wait_for_timeout(550);assert t==get()
 print('reduced motion idle stable',flush=True)
