from run import *
p.set_default_timeout(4000)
for w,h in [(390,844),(720,360),(320,568),(1280,720)]:
 p.set_viewport_size({'width':w,'height':h})
 p.wait_for_timeout(100);ev("size();nav('home');advance(prevTime+40)")
 p.click('#bay');ev('advance(prevTime+40)');p.click('#pick button:nth-child(2)');assert ev('paint===1')
 p.click('#map');p.click('#waypoints button:nth-child(3)');ev('advance(prevTime+40)');assert ev('level===2');snap(str(w)+'map')
 p.click('#home');p.click('#extra');ev('advance(prevTime+40)');snap(str(w)+'home')
 p.click('#sound');p.click('#launch');ev("transit=0;advance(prevTime+40)")
 p.mouse.move(w/2,h/2);p.mouse.down();ev("for(let i=0;i<11;i++)advance(prevTime+40)");p.mouse.up();assert ev("ship.x>330")
 p.click('#pause');assert ev('paused');p.click('#resume');p.keyboard.press('r');p.keyboard.down('s' if w<h else 'd');ev("for(let i=0;i<11;i++)advance(prevTime+40)");p.keyboard.up('s' if w<h else 'd');assert ev("ship.x>330")
 ev('clock=limit;advance(prevTime+40)');assert ev("mode==='end'");p.click('#extra');assert ev("mode==='home'");print(w,'OK',flush=True)
p.reload();p.wait_for_timeout(500);print(ev('paint'))
b.close()
