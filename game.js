'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const pad = (n, size = 6) => String(Math.floor(n)).padStart(size, '0');
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stages = [
  { name: '中央广场', subtitle: '早八点名', duration: 30, photo: $('#campus').src, tip: '保护白点，穿过下落的弹幕' },
  { name: '篮球场', subtitle: '全场紧逼', duration: 40, photo: 'https://img0.baidu.com/it/u=948311359,1667674688&fm=253&app=138&f=JPEG?w=1067&h=800', tip: '注意两侧，穿过交叉的球阵' },
  { name: '教学楼', subtitle: '期末风暴', duration: 50, photo: 'https://img2.baidu.com/it/u=312800580,1308165215&fm=253&app=138&f=JPEG?w=1067&h=800', tip: '沿螺旋移动，留好大笑清屏' }
];
const popup = $('#popup');
const canvas = $('#game');
const ctx = canvas.getContext('2d');
const keys = new Set();
let state = null, mode = 'home', drag = null, accumulator = 0;
const images = {};
for (const name of ['naiwa','star','hudHeart_full','hudHeart_empty']) {
  images[name] = new Image();
  images[name].src = 'assets/' + name + '.png';
}

const obstacles = [['alarm','bag'],['basket','football'],['book','note']].map(pair =>
  pair.map(name => {
    const img = new Image();
    img.src = 'assets/school/' + name + '.png';
    return img;
  })
);

function decorate() {
  // 菜单弹幕使用与游戏相同的素材。
  const items = [
    [13,28,2.2,0],[16.4,32,1.5,0],[19.1,36,1.1,0],[21.5,40,.76,0],
    [87,28,2.1,1],[84,32,1.55,1],[81,36,1.1,1],[78,40,.79,1],
    [15,73,2.9,1],[19,70,2,1],[23,67,1.45,1],[27,64,1,1],
    [86,72,2.8,0],[82,69,2,0],[78,66,1.42,0],[74,63,1,0],
    [31,45,7,2],[67,54,5,2],[22,19,5,2],[78,15,7.5,2],[47,9,3,2]
  ];
  for (const [x,y,size,kind] of items) {
    const img = (kind === 2 ? images.star : obstacles[(y > 50 ? 2 : 0)][kind]).cloneNode();
    img.className = kind === 2 ? 'gold' : 'orb';
    img.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+size+'em;animation-delay:-'+(x+y)%5+'s';
    $('#flair').append(img);
  }
}
decorate();

let saved = { best:[0,0,0], stars:[0,0,0], sound:true };
try {
  const data = JSON.parse(localStorage.getItem('naiwa-campus-v1'));
  if (data?.best?.length === 3 && data.stars?.length === 3) saved = data;
} catch {}
function persist() {
  try { localStorage.setItem('naiwa-campus-v1',JSON.stringify(saved)); } catch {}
  $('#best').textContent = pad(saved.best.reduce((sum,n) => sum+n,0));
}
persist();

const audio = {};
for (const key of ['music','start','coin','hit','win','lose','laugh']) {
  const track = new Audio('assets/sound/'+key+'.mp3');
  track.loop = key === 'music';
  track.volume = key === 'music' ? .21 : .48;
  audio[key] = track;
}
function sound(key) {
  if (!saved.sound) return;
  const src = audio[key];
  if (key !== 'music') src.currentTime = 0;
  src.play().catch(()=>{});
}
function icon(name) { return '<i aria-hidden="true" data-icon="'+name+'"></i>'; }
function paintIcons() {
  $$('i[data-icon]').forEach(i => {
    i.style.setProperty('--icon','url("assets/icons/'+i.dataset.icon+'.svg")');
    i.setAttribute('aria-hidden','true');
  });
}
function updateSound() {
  $$('[data-action="sound"]').forEach(b => {
    b.innerHTML = icon(saved.sound?'volume-2':'volume-x');
    b.title = saved.sound?'关闭声音':'开启声音';
    b.setAttribute('aria-label',b.title);
  });
  paintIcons();
}
updateSound();

const expand = $('#expand');
if (!document.fullscreenEnabled) expand.hidden = true;
document.addEventListener('fullscreenchange', () => {
  expand.innerHTML = icon(document.fullscreenElement?'minimize':'maximize');
  expand.setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏');
  paintIcons();
});

function button(action,label,symbol,main=false) {
  return '<button class="action '+(main?'primary':'')+'" data-action="'+action+'">'+icon(symbol)+label+'</button>';
}
function panel(title,tag,html,closable=true) {
  $('#eyebrow').textContent = tag;
  $('#panelTitle').textContent = title;
  $('#content').innerHTML = html;
  $('#close').hidden = !closable;
  $$('#content a').forEach(a => {a.target='_blank';a.rel='noopener noreferrer';});
  paintIcons();
  if (!popup.open) popup.showModal();
  $('#content button:not(:disabled)')?.focus({preventScroll:true});
  popup.scrollTop = 0;
}
function showLevels() {
  const rows = stages.map(({name,subtitle,duration},i) => {
    const open = i === 0 || saved.stars[i-1] > 0;
    const info = !open ? '上一关通关后解锁' : saved.stars[i] ?
      saved.stars[i]+' 星 · 最高 '+pad(saved.best[i])+' 分' : '生存 '+duration+' 秒';
    return '<button class="level" data-action="level" data-id="'+i+'" '+(open?'':'disabled')+'>'+
      '<strong>'+pad(i+1,2)+'</strong><span><b>'+name+' · '+subtitle+'</b><small>'+info+
      '</small></span>'+icon(open?'chevron-right':'lock-keyhole')+'</button>';
  });
  panel('关卡选择','泰山校区  /  共 3 关', rows.join(''));
}

function resetInput() { keys.clear();drag = null; }
function setCampus(index) {
  const img = $('#campus');
  document.body.dataset.stage = index;
  if (img.src === stages[index].photo && img.naturalWidth) return;
  const next = new Image();
  next.referrerPolicy = 'no-referrer';
  next.onload = () => {
    if (+document.body.dataset.stage === index) {img.src = next.src;img.hidden = false;}
  };
  next.src = stages[index].photo;
}
$('#campus').onerror = () => { $('#campus').hidden = true; };
if ($('#campus').complete && !$('#campus').naturalWidth) $('#campus').hidden = true;

function home() {
  popup.close();
  mode = 'home';state = null;resetInput();
  audio.music.pause();
  $('#home').hidden = false;
  $('#play').hidden = true;
  document.body.classList.remove('ingame');
  setCampus(0);
}
function pause() {
  if (mode !== 'playing') return;
  mode = 'paused';resetInput();audio.music.pause();
  panel('暂停一下', '第 '+(state.level+1)+' 关  /  '+stages[state.level].name,
    button('resume','继续游戏','play',true)+
    '<div class="stack">'+button('retry','重新挑战','rotate-ccw')+button('home','主菜单','house')+'</div>'+
    button('sound','声音','volume-2'));
  updateSound();
  const toggle = $('#content [data-action=sound]');
  toggle.append(toggle.title);
}
function resume() {
  if (mode !== 'paused') return;
  popup.close();resetInput();mode = 'playing';accumulator=0;sound('music');
}
function closePanel() {
  if (mode === 'paused') resume();
  else if (mode === 'home') popup.close();
  else if (mode === 'end') home();
}
popup.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
popup.addEventListener('click', e=>{if(e.target === popup && mode==='home') closePanel();});

document.addEventListener('click',e=>{
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  switch(b.dataset.action) {
    case 'expand': (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{}); break;
    case 'sound':
      saved.sound=!saved.sound;persist();updateSound();
      if (mode==='paused') $('#content [data-action=sound]').append(b.title);
      if (!saved.sound) Object.values(audio).forEach(a=>a.pause());
      else {sound('coin'); if(mode==='playing') sound('music');}
      break;
    case 'levels': showLevels(); break;
    case 'help': panel('玩法说明','生存到倒计时结束',$('#guide').innerHTML);break;
    case 'about': panel('素材来源','非官方校园小游戏',$('#credits').innerHTML);break;
    case 'close': closePanel();break;
    case 'home': home();break;
    case 'start': start(0);break;
    case 'level': start(+b.dataset.id);break;
    case 'next': start(state.level+1);break;
    case 'retry': start(state.level);break;
    case 'pause': pause();break;
    case 'resume': resume();break;
    case 'laugh': laugh();break;
  }
});

// 逻辑坐标让不同设备的短边拥有相同的躲避空间。
function resize() {
  if (!state) return;
  const s = state;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio,2);
  canvas.width = Math.round(width*dpr);
  canvas.height = Math.round(height*dpr);
  const scale = Math.min(width,height)/500;
  const w = width/scale, h = height/scale;
  if (s.w) {
    for (const item of [s.player,...s.bullets,...s.stars,...s.popups]) {
      item.x *= w/s.w;item.y *= h/s.h;
    }
    drag = null;
  }
  Object.assign(s,{ w,h,scale });
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  render();
}
new ResizeObserver(resize).observe(canvas);

function start(level) {
  if (!stages[level] || (level > 0 && !saved.stars[level-1])) return;
  popup.close();resetInput();accumulator=0;
  mode = 'playing';
  const stage = stages[level];
  $('#home').hidden=true;
  $('#play').hidden=false;
  document.body.classList.add('ingame');
  setCampus(level);
  state = {
    level, time:0, wait:1.65, duration:stage.duration,
    player:{x:0,y:0,flip:false}, bullets:[], stars:[], popups:[],
    lives:3,charge:0,score:0,bonus:0,graze:0,picked:0,immune:0,
    starAt:.35, starNum:0, burst:0
  };
  $('#stage').textContent = pad(level+1,2)+' · '+stage.name;
  $('#intro').innerHTML = stage.subtitle+'<span>'+stage.tip+'</span>';
  $('#intro').hidden=false;
  resize();
  state.player.x=state.w/2;state.player.y=state.h*.72;
  render();sound('start');sound('music');
}
function finish(won) {
  mode='end';resetInput();audio.music.pause();sound(won?'win':'lose');
  const s = state;
  const final = won && s.level === stages.length-1;
  if (won) {
    s.score += s.lives*250;
    saved.stars[s.level] = Math.max(saved.stars[s.level],s.lives);
  }
  saved.best[s.level]=Math.max(saved.best[s.level],s.score);
  persist();
  const title = final?'三关全通！':won?'闯关成功！':'再来一次？';
  const stars = [1,2,3].map(n=>'<img alt="" src="assets/star.png" class="'+(s.lives<n?'off':'')+'">').join('');
  const html = '<div class="summary">'+(won?'<div class="stars" aria-label="'+s.lives+' 星">'+stars+'</div>':'')+
    '<div class="score">'+pad(s.score)+'</div>生存 '+Math.floor(s.time)+' 秒　擦弹 '+s.graze+' 次　拾星 '+s.picked+' 颗</div>'+
    '<p class="note">'+(won?(final?(saved.stars.every(n=>n===3)?'九星集齐！奶蛙笑傲泰山校区！':'泰山校区三关全部完成，试试集齐九星吧！'):'每颗剩余爱心奖励 250 分，下一关恢复三颗心。'):'擦过弹幕就能充能，笑气满了记得大笑清屏。')+'</p>'+
    (won&&!final?button('next','下一关 · '+stages[s.level+1].name,'chevron-right',true):
      button('retry',final?'再战终关':'重新挑战','rotate-ccw',true))+
    '<div class="stack">'+button('home','主菜单','house')+
    (won&&!final?button('retry','重玩本关','rotate-ccw'):button('levels','关卡选择','map'))+'</div>';
  panel(title, '第 '+(s.level+1)+' 关  /  '+stages[s.level].name,html,false);
}

// 键盘和相对拖动共用速度上限。手指可以落在奶蛙旁边，避免遮挡白点。
const controls = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS','ShiftLeft','ShiftRight'];
document.addEventListener('keydown',e=>{
  if (e.metaKey||e.ctrlKey||e.altKey) return;
  if (mode==='playing') {
    if (controls.includes(e.code)) {e.preventDefault();keys.add(e.code);}
    if (e.code==='Space') {e.preventDefault();if(!e.repeat) laugh();}
    if (e.code==='Escape'||e.code==='KeyP') {
      e.preventDefault();if (!e.repeat) pause();
    }
  } else if (!e.repeat && mode==='paused' && e.code==='KeyP') resume();
  else if (!e.repeat && mode==='home' && !popup.open && e.code==='Enter' && e.target===document.body) start(0);
});
document.addEventListener('keyup', e=>keys.delete(e.code));
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause(); });
window.addEventListener('blur',pause);
canvas.addEventListener('pointerdown',e=>{
  if (mode!=='playing'||drag||e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:state.player.x,ty:state.player.y};
});
canvas.addEventListener('pointermove',e=>{
  if (!drag||drag.id!==e.pointerId) return;
  const f=(e.pointerType==='touch'?1.38:1)/state.scale;
  drag.tx=clamp(drag.tx+(e.clientX-drag.x)*f,18,state.w-18);
  drag.ty=clamp(drag.ty+(e.clientY-drag.y)*f,28,state.h-22);
  drag.x=e.clientX;drag.y=e.clientY;
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId) drag=null;});
}
function move(dt) {
  const s=state, p=s.player;
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  let dx=down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
  let dy=down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
  if (drag) { dx=drag.tx-p.x;dy=drag.ty-p.y; }
  const dist=Math.hypot(dx,dy);
  if (dist<.001) return;
  const speed=down('ShiftLeft','ShiftRight')?118:265;
  const amount=drag?Math.min(speed*dt,dist):speed*dt;
  p.x=clamp(p.x+dx/dist*amount,18,s.w-18);
  p.y=clamp(p.y+dy/dist*amount,28,s.h-22);
  if(Math.abs(dx)>.05) p.flip=dx<0;
}
function effect(color) {
  if (!reduced) $('#impact').animate([{backgroundColor:color},{backgroundColor:'transparent'}],{duration:330});
}
function award(text,x,y,color='#ffeb55') {
  state.popups.push({text,x,y,color,life:.75});
}
function laugh() {
  if (mode!=='playing'||state.charge<100) return;
  const s=state;
  s.bonus+=s.bullets.length*5;
  s.bullets.length=0;
  s.charge=0;s.immune=2;s.burst=.75;
  award('哈哈哈哈！',s.player.x,s.player.y-24);
  sound('laugh');effect('#ffe83a40');
}
function emit(x,y,vx,vy,color,r) {
  state.bullets.push({x,y,vx,vy,color,r,grazed:false});
}
function step(dt) {
  if (mode!=='playing') return;
  const s=state,p=s.player;
  move(dt);
  if(s.wait>0) {
    s.wait-=dt;
    if(s.wait<=0) $('#intro').hidden=true;
    return;
  }
  s.immune=Math.max(0,s.immune-dt);
  s.burst=Math.max(0,s.burst-dt);
  window.wave(s,dt,emit);
  s.time=Math.min(s.duration,s.time+dt);
  if(s.time>=s.starAt && s.time<s.duration-2) {
    const i=s.starNum++;
    const x=clamp(p.x+Math.sin(i*2.4+1)*108,32,s.w-32);
    const y=clamp(p.y+Math.cos(i*1.9+2.55)*114,45,s.h-48);
    s.stars.push({x,y,life:5});
    s.starAt+=3.45;
  }
  for (const star of s.stars) {
    star.life-=dt;
    if(Math.hypot(star.x-p.x,star.y-p.y)<28) {
      star.life=0;s.picked++;s.bonus+=150;
      s.charge=Math.min(100,s.charge+25);
      sound('coin');award('+150',star.x,star.y);
    }
  }
  s.stars=s.stars.filter(a=>a.life>0);
  let hit=false;
  for(const b of s.bullets) {
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(s.immune>0) continue;
    const gap=Math.hypot(b.x-p.x,b.y-p.y)-b.r;
    if(gap<=6) {
      hit=true;s.lives--;s.immune=2;
      sound('hit');effect('#ff224666');
    } else if(gap<21&&!b.grazed) {
      b.grazed=true;s.graze++;s.bonus+=35;
      s.charge=Math.min(100,s.charge+6);
      award('+35',p.x,p.y-18,'#85faff');
    }
  }
  s.bullets=s.bullets.filter(b=>b.x>=-b.r && b.y>=-b.r && b.x<=s.w+b.r && b.y<=s.h+b.r &&
    (!hit||Math.hypot(b.x-p.x,b.y-p.y)>110));
  s.popups=s.popups.filter(a=>(a.life-=dt)>0);
  s.score=Math.floor(s.time*50)+s.bonus;
  if(s.lives<=0) finish(false);
  else if(s.time>=s.duration) finish(true);
}

function hud(s) {
  function text(id,value) {
    const node = $(id);
    if (node.textContent !== value) node.textContent = value;
  }
  text('#clock',pad(Math.ceil(s.duration-s.time),2));
  $('#count').style.transform='scaleX('+(1-s.time/s.duration)+')';
  text('#points',pad(s.score));
  text('#chargeText',s.charge+'%');
  $('#charge').style.transform='scaleX('+(s.charge/100)+')';
  $('#laugh').classList.toggle('ready',s.charge===100);
  if ($('#laugh').disabled !== (s.charge<100)) $('#laugh').disabled = s.charge<100;
  text('#hint',s.charge===100?'笑气已满，按空格键清屏！':'方向键 / 拖动移动　·　擦弹或拾星充能');
  if ($('#hearts').dataset.lives!==String(s.lives)) {
    $('#hearts').dataset.lives=s.lives;
    $('#hearts').setAttribute('aria-label','剩余 '+s.lives+' 颗爱心');
    $$('#hearts img').forEach((img,i)=>{img.src=(i<s.lives?images.hudHeart_full:images.hudHeart_empty).src;});
  }
}

function circle(x,y,r,fill,stroke,line) {
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}
}
function render() {
  const s=state,p=s.player;
  ctx.clearRect(0,0,s.w,s.h);
  for(const a of s.stars) {
    const r=15+(reduced?0:Math.sin(a.life*6)*1.6);
    ctx.save();ctx.translate(a.x,a.y);
    ctx.globalAlpha=Math.min(1,a.life*2);
    ctx.shadowColor='#ffda20';ctx.shadowBlur=12;
    ctx.drawImage(images.star,32,32,64,64,-r,-r,r*2,r*2);
    ctx.restore();
  }
  // 白色胸标即碰撞区域，身体其他部分可以安全擦过弹幕。
  ctx.save();ctx.translate(p.x,p.y);
  if(s.immune>0) circle(0,0,30,'#42edff40','#64fff9',2);
  ctx.scale(p.flip?-1:1,1);
  ctx.shadowBlur=5;ctx.shadowColor='#fff';
  ctx.drawImage(images.naiwa,-23,-33,46,54);
  ctx.restore();
  for(const b of s.bullets) {
    const pic=obstacles[s.level][b.color];
    const {x,y,r}=b;
    if(!reduced){
      ctx.globalAlpha=.2;
      ctx.drawImage(pic,x-b.vx*.048-r*.78,y-b.vy*.048-r*.78,r*1.56,r*1.56);
      ctx.globalAlpha=1;
    }
    circle(x,y,r+.55,'#fff','#12234c',1.25);
    ctx.drawImage(pic,x-r,y-r,2*r,2*r);
  }
  circle(p.x,p.y,6,'white',s.immune?'#00cddd':'#0b1433',2);
  if(s.burst>0&&!reduced) {
    ctx.globalAlpha=s.burst/.75;
    circle(p.x,p.y,(.75-s.burst)*Math.max(s.w,s.h)*1.52,null,'#ffed5d',5);
    ctx.globalAlpha=1;
  }
  for(const a of s.popups) {
    const x=clamp(a.x,48,s.w-48), y=Math.max(20,a.y-(.75-a.life)*40);
    ctx.globalAlpha=Math.min(1,a.life*2);
    ctx.font='900 '+(a.text.startsWith('哈')?24:15)+'px Campus, sans-serif';
    ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0a2142';ctx.fillStyle=a.color;
    ctx.strokeText(a.text,x,y);ctx.fillText(a.text,x,y);
  }
  ctx.globalAlpha=1;
  hud(s);
}

let lastTime=performance.now();
function frame(t) {
  if(mode==='playing'){
    accumulator+=Math.min((t-lastTime)/1000,.1);
    while(accumulator>=1/60) {step(1/60);accumulator-=1/60;}
    render();
  }
  lastTime=t;requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
