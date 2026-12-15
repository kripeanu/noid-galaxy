from run import *
pilot="""()=>{
let o=orbit(clock+.23)
if(level===2&&ore<1&&clock<2.5)return {x:clock<1.18?540:844,y:121}
if(level===2&&ore===1&&clock-fracture<2.42)return {x:clock-fracture<1.1?665:320,y:650}
return ore<1?{x:o.gx,y:o.gy}:{x:185,y:405}
}"""
ev("window.driver="+pilot)
results = ev('''()=>[0,1,2].flatMap(l=>[false,true].map(h=>{level=l;hard=h;launch(false);let tr=[];for(let i=0;i<12500&&mode==='flight';i++){target=driver();step(.008);if(i%100==0)tr.push([+clock.toFixed(1),round(ship.x),round(ship.y),hull])}return [l,h,result,ore,hull,result.ok?[]:tr.slice(-14)]}))''')
for sector, expert, result, cargo, hull, trace in results:
    assert result["ok"] and cargo == 1, (sector, expert, result, trace)
    print(f"Sector {sector + 1} expert={expert} OK")
if variant == "Rift":
    # Check steering through the exact transform used for rendering.
    ev("level=2;hard=false;launch(false)")
    assert ev("hazards(0).length === 4")
    p.keyboard.down("d")
    ev("for(let i=0;i<10;i++)advance(prevTime+33)")
    p.keyboard.up("d")
    assert ev("""()=>{
      c.save()
      c.setTransform(dpr*S,0,0,dpr*S,dpr*ox,dpr*oy)
      rift.camera()
      const p = new DOMPoint(ship.x,ship.y).matrixTransform(c.getTransform())
      c.restore()
      const hit=screenToGame(p.x/dpr,p.y/dpr)
      return Math.hypot(hit.x-ship.x,hit.y-ship.y) < .001
    }""")
    previous = ev("document.getElementById('riftView').textContent")
    p.keyboard.press("c")
    assert ev("document.getElementById('riftView').textContent") != previous
    ev("document.getElementById('riftView').click()")
    assert ev("document.getElementById('riftView').textContent") == previous
    print("Rift steering and camera toggle OK")
p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(120);ev('size();launch(false);advance(prevTime+33)');snap('mobilegame')
ev('nav("map");advance(prevTime+33)');snap('mobilemap')
b.close()
