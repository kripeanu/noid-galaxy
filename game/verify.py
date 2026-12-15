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
p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(120);ev('size();launch(false);advance(prevTime+33)');snap('mobilegame')
ev('nav("map");advance(prevTime+33)');snap('mobilemap')
b.close()
