const $ = (query) => document.querySelector(query);
const motion = $('#motion'), sound = $('#sound'), music = $('audio');
const timer = $('.timer'), fields = timer.querySelectorAll('b');
const phases = [
  ['2027-01-01', 'Hackathon starts in'],
  ['2027-01-15', 'Build period ends in'],
  ['2027-01-22', 'Community voting ends in'],
  ['2027-01-29', 'Judging ends in']
];
function tick(now = Date.now()) {
  const phase = phases.find(([end]) => Date.parse(end + 'T00:00:00Z') > now);
  if (!phase) {
    $('#phase').textContent = 'Parano1d Global Hackathon 2027';
    timer.innerHTML = '<a href="https://hackathon.parano1d.org/projects/noid-gravity-a44bbc7b">View project ↗</a>';
    return false;
  }
  $('#phase').textContent = phase[1];
  const remaining = Math.ceil((Date.parse(phase[0] + 'T00:00:00Z') - now) / 1000);
  [Math.floor(remaining/86400), Math.floor(remaining/3600)%24, Math.floor(remaining/60)%60, remaining%60]
    .forEach((n,i) => fields[i].textContent = String(n).padStart(2,'0'));
  return true;
}
if (tick()) {
  const clock = setInterval(() => { if (!tick()) clearInterval(clock); },1000);
}
const menu = $('#menu'), links = $('#links');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open',open);
}
menu.onclick = () => showMenu(!links.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') showMenu(false); });
music.volume = .33;
function syncMusic() {
  sound.setAttribute('aria-pressed', String(!music.paused));
  sound.lastElementChild.textContent = music.paused ? 'Sound off' : 'Sound on';
}
function playMusic() { music.play().catch(syncMusic); }
music.onplay = music.onpause = syncMusic;
sound.onclick = () => music.paused ? playMusic() : music.pause();

const video = $('video'), loading = $('#loading'), trailer = $('#trailer');
let resume = false, url, pending;
async function watch() {
  if (!url) {
    loading.hidden = false;
    loading.textContent = 'Loading trailer…';
    pending = new AbortController();
    const request = pending;
    try {
      const parts = await Promise.all([0,1,2,3].map(async i => {
        const r = await fetch('/odyssey-' + i + '.bin', {signal:request.signal});
        if (!r.ok || r.headers.get('content-type')?.includes('text/html')) throw Error();
        return r.arrayBuffer();
      }));
      if (request.signal.aborted) return;
      url = URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));
      video.src = url;
    } catch(e) {
      if (request.signal.aborted) return;
      loading.innerHTML = 'Trailer unavailable. <button>Retry</button>';
      loading.querySelector('button').onclick = watch;
      return;
    }
  }
  loading.hidden = true;
  video.play().catch(() => {});
}
trailer.onclose = () => {
  pending?.abort();
  video.pause();
  if (url) video.currentTime = 0;
  if (resume) playMusic();
};
document.querySelectorAll('[data-dialog]').forEach(btn => {
  btn.onclick = () => {
    const dialog = document.getElementById(btn.dataset.dialog);
    dialog.showModal();
    if (dialog === trailer) {
      resume = !music.paused;
      music.pause();
      watch();
    }
  };
});
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', e => {
    const box = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right ||
      e.clientY < box.top || e.clientY > box.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {if (menu.offsetWidth) menu.focus();});
});

// A slowly translating star field, passing traffic and dust in three depth planes.
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let width,height,frame,time=0,last=0,paused=reduced.matches;
const particles = Array.from({length:340}, () => ({
  x:Math.random(),y:Math.random(),seed:Math.random()*6.28,z:Math.random()**3
}));
function resize() {
  const ratio = Math.min(devicePixelRatio,2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = width*ratio;
  canvas.height = height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  draw();
}
function draw() {
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  for (const dot of particles) {
    const x=((dot.x-time*(.002+.013*dot.z))%1+1)%1*width;
    const y=(dot.y+time*(.001+.007*dot.z))%1*height;
    const radius=.38+.95*dot.z;
    ctx.fillStyle=dot.seed<2 ? '#93fff1' : '#dddfff';
    ctx.globalAlpha=(.32+.25*Math.sin(time*1.7+dot.seed))*(.6+dot.z*.7);
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
    if(dot.z>.92){
      ctx.globalAlpha*=.45;
      ctx.fillRect(x-4,y-.35,8,.7);
      ctx.fillRect(x-.35,y-4,.7,8);
    }
  }
  for (let i=0;i<3;i++) {
    const t=((time+i*7)%21)/8;
    if(t>=1)continue;
    ctx.save();
    ctx.translate((.11+i*.21+t*.35)*width,(.31+i*.19-t*.29)*height);
    ctx.rotate(-.55);
    ctx.globalAlpha=.85*Math.sin(t*Math.PI);
    const trail=ctx.createLinearGradient(-66,0,0,0);
    trail.addColorStop(0,'#5fffd400');trail.addColorStop(1,'#6affed');
    ctx.fillStyle=trail;ctx.fillRect(-66,-.6,66,1.2);
    ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-3,2.5);ctx.lineTo(-1,0);ctx.lineTo(-3,-2.5);ctx.fill();
    ctx.restore();
  }
}
function animate(now) {
  if (now-last>=32) {
    time+=Math.min(.08,(now-last)/1000);
    last=now;
    draw();
  }
  frame=requestAnimationFrame(animate);
}
function updateMotion() {
  cancelAnimationFrame(frame);
  const idle=paused || document.hidden || !!$('dialog[open]');
  document.body.classList.toggle('still',idle);
  const action=paused?'Resume background motion':'Pause background motion';
  motion.title=action;
  motion.setAttribute('aria-label',action);
  motion.querySelector('svg').innerHTML=paused?'<use href="#play"/>':'<path d="M8 6v12M16 6v12" stroke-width="3"/>';
  if (!idle) frame=requestAnimationFrame(animate);
}
motion.onclick=()=>{paused=!paused;updateMotion();};
reduced.onchange=e=>{paused=e.matches;updateMotion();};
document.addEventListener('visibilitychange',updateMotion);
const observer=new MutationObserver(updateMotion);
document.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributes:true,attributeFilter:['open']}));
window.addEventListener('resize',resize);
resize();updateMotion();

// Route browsers without WebGL 2 to the lighter flight game before fetching Odyssey.
for (const link of document.querySelectorAll('a[href="/play/"]')) {
  link.addEventListener('click', () => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) link.href = '/classic/';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { link.href = '/classic/'; }
  });
}
