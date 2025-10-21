/* Simple crumb burst when cookie is clicked */
const cookie = document.getElementById('cookie');
const crumbsContainer = document.getElementById('crumbs');
const scoreEl = document.getElementById('score');
let score = 0;

/* grandma purchase state */
let grandmaCount = 0;
let grandmaCost = 25;
let upgradeActive = false; // new: tracks if upgrade bought
const rightBtn = document.getElementById('rightBtn');
function updateGrandmaButton(){
  rightBtn.textContent = `Babička ${Math.round(grandmaCost)}skore`;
}
updateGrandmaButton();

/* passive income: +1 per grandma per second */
setInterval(()=>{
  if(grandmaCount > 0){
    // add each grandma's +1 separately so we can animate the mini-cookie per increment
    for(let i=0;i<grandmaCount;i++){
      setTimeout(()=>{
        score += 1;
        scoreEl.textContent = `skore:${score}`;
        triggerGrandmaJump();
      }, i * 120);
    }
  }
}, 1000);

/* add eat sound */
const eatSnd = new Audio('cookie_eat.mp3');
eatSnd.volume = 0.9;

// add cash sound for grandma button
const cashSnd = new Audio('cash.mp3');
cashSnd.crossOrigin = "anonymous";
cashSnd.volume = 1.0; // base volume; final gain controlled by WebAudio
// create WebAudio pipeline to brighten and vary the cash sound (makes "dollarz" feel different)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const cashSource = audioCtx.createMediaElementSource(cashSnd);
const cashFilter = audioCtx.createBiquadFilter();
cashFilter.type = 'highshelf';
cashFilter.frequency.value = 1200;
cashFilter.gain.value = 6;
const cashGain = audioCtx.createGain();
cashGain.gain.value = 0.9;
cashSource.connect(cashFilter);
cashFilter.connect(cashGain);
cashGain.connect(audioCtx.destination);

// add distinct income sound for grandma passive +1 payouts
const incomeSnd = new Audio('income.mp3');
incomeSnd.crossOrigin = "anonymous";
incomeSnd.volume = 0.9;

// add calm looping background music with autoplay-resume and gentle fade-in
const bgSnd = new Audio('background_music.mp3'); bgSnd.loop = true; bgSnd.volume = 0.0;
bgSnd.play().catch(()=>{/* play may be blocked until user interacts */});
function fadeBg(to, dur=1200){ const start=bgSnd.volume, diff=to-start, t0=performance.now(); (function tick(t){ const p=Math.min(1,(t-t0)/dur); bgSnd.volume = start + diff*p; if(p<1) requestAnimationFrame(tick); })(); }
// resume on first user interaction and fade in
document.addEventListener('pointerdown', ()=>{ bgSnd.currentTime = 0; bgSnd.play().catch(()=>{}); fadeBg(0.22,1200); }, {once:true});

// add visible music toggle button to allow explicit playback control
const musicBtn = document.getElementById('musicBtn');
musicBtn.addEventListener('click', async ()=>{
  try{
    // toggle mute/unmute so music keeps looping continuously in background
    const muted = !bgSnd.muted;
    bgSnd.muted = muted;
    musicBtn.setAttribute('aria-pressed', String(!muted));
    musicBtn.textContent = muted ? '♪' : '♫';
    // ensure music is playing (start on first explicit unmute)
    if(!bgSnd.muted){
      await bgSnd.play().catch(()=>{});
      fadeBg(0.22, 400);
    }
  }catch(e){
    // if play fails, do nothing; user can interact again
  }
});

// attempt autoplay on load — if allowed this will start music and update UI; otherwise it fails silently
(function tryAutoplay(){
  bgSnd.currentTime = 0;
  // attempt to autoplay and ensure it loops; if blocked, it will start on first user gesture
  bgSnd.play().then(()=>{
    fadeBg(0.22, 800);
    musicBtn.setAttribute('aria-pressed','true');
    musicBtn.textContent = '♫';
    bgSnd.muted = false;
  }).catch(()=>{
    // keep it muted until user interacts; will be unmuted via the music button or first gesture
    bgSnd.muted = true;
  });
})();

function createCrumb(x,y,delay){
  const el = document.createElement('div');
  el.className = 'crumb';
  Object.assign(el.style,{
    position:'absolute',
    width:`${8 + Math.random()*8}px`,
    height:`${8 + Math.random()*8}px`,
    background:'#a86f2b',
    borderRadius:'50%',
    left:`${x}px`,
    top:`${y}px`,
    opacity:1,
    transform:`translate(-50%,-50%) scale(1)`,
    pointerEvents:'none',
    transition:`transform 700ms cubic-bezier(.2,.8,.2,1) ${delay}ms, opacity 700ms linear ${delay}ms`
  });
  crumbsContainer.appendChild(el);

  // trajectory (distances doubled)
  const angle = (Math.random()*Math.PI*2);
  const dist = 60 + Math.random()*80;
  const dx = Math.cos(angle)*dist;
  const dy = Math.sin(angle)*dist - (20 + Math.random()*30);

  requestAnimationFrame(()=>{
    el.style.transform = `translate(${dx}px, ${dy}px) scale(.4) rotate(${Math.random()*360}deg)`;
    el.style.opacity = '0';
  });

  setTimeout(()=> el.remove(), 1200);
}

cookie.addEventListener('pointerup', (e)=>{
  // play bite sound (ignore promise rejection)
  eatSnd.currentTime = 0;
  eatSnd.play().catch(()=>{ /* autoplay or play blocked — ignore */ });

  // award points: if upgrade bought and this is a mouse click, give +2; otherwise +1
  if(e.pointerType === 'mouse' && upgradeActive){
    score += 2;
  } else {
    score += 1;
  }
  scoreEl.textContent = `skore:${score}`;
  const rect = cookie.getBoundingClientRect();
  const cx = rect.left + rect.width/2;
  const cy = rect.top + rect.height/2;
  // position crumbs container at cookie center (relative to viewport)
  crumbsContainer.style.left = `${cx}px`;
  crumbsContainer.style.top = `${cy}px`;

  // create 8-12 crumbs
  const count = 8 + Math.floor(Math.random()*5);
  for(let i=0;i<count;i++){
    createCrumb(0,0, i*18);
  }

  // slight press animation
  cookie.style.transform = 'scale(.94)';
  setTimeout(()=> cookie.style.transform = '', 160);
});

const leftBtn = document.getElementById('leftBtn');
// extract handler so we can call it for both pointerup and pointerdown
function handleLeftPurchase(e){
  // purchase upgrade for +2 per mouse click (cost 20)
  if(score >= 20 && !upgradeActive){
    score -= 20;
    upgradeActive = true;
    leftBtn.textContent = 'Upgrade ✓';
  } else if(!upgradeActive){
    // flash to indicate insufficient funds
    leftBtn.animate([{transform:'scale(1)'},{transform:'scale(.98)'},{transform:'scale(1)'}],{duration:180});
  }
  scoreEl.textContent = `skore:${score}`;
}
leftBtn.addEventListener('pointerup', handleLeftPurchase);
leftBtn.addEventListener('pointerdown', (e)=>{
  // ensure immediate touch responsiveness without double-invoking the handler
  leftBtn.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch'}));
});

rightBtn.addEventListener('pointerup', (e)=>{
  // play cash sound on any click (ignore promise rejection)
  // resume audio context on first user gesture if needed
  audioCtx.resume().catch(()=>{});
  cashSnd.playbackRate = 0.92 + Math.random()*0.18; // subtle pitch variation
  cashSnd.currentTime = 0;
  cashSnd.play().catch(()=>{ /* play blocked — ignore */ });

  // allow mouse, touch or pen to purchase grandma on mobile and desktop
  if(score > Math.round(grandmaCost)){
    score -= Math.round(grandmaCost);
    grandmaCount += 1;
    // increase cost by 33%
    grandmaCost = grandmaCost * 1.33;
    updateGrandmaButton();
    scoreEl.textContent = `skore:${score}`;
    // show "Babička" label next to score
    document.getElementById('scoreGrandma').style.display = 'block';
    
    // create a random drawn grandma on successful purchase
    createRandomGrandma();
    
    // after 1 second give +1 score (delayed payout)
    setTimeout(()=>{
      score += 1;
      scoreEl.textContent = `skore:${score}`;
    }, 1000);

  } else {
    // optional: flash or disable briefly (kept minimal)
    rightBtn.animate([{transform:'scale(1)'},{transform:'scale(.98)'},{transform:'scale(1)'}],{duration:180});
  }
});

rightBtn.addEventListener('pointerdown', (e)=>{
  // duplicate purchase activation for immediate touch response
  rightBtn.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch'}));
});

// animate the small grandma cookie next to score
function triggerGrandmaJump(){
  const mini = document.querySelector('.score-grandma .mini-cookie');
  if(!mini) return;
  mini.classList.remove('jump');
  // force reflow to restart animation
  void mini.offsetWidth;
  mini.classList.add('jump');

  // play income sound each time grandma gives +1 (distinct from purchase sound)
  try { audioCtx.resume(); } catch(e){}
  incomeSnd.playbackRate = 0.95 + Math.random()*0.18;
  incomeSnd.currentTime = 0;
  incomeSnd.play().catch(()=>{ /* ignore play failures */ });
}

// create a simple SVG "grandma" and place it at a random position, animate and remove
function createRandomGrandma(){
  const svgNS = "http://www.w3.org/2000/svg";
  const g = document.createElementNS(svgNS, 'svg');
  const size = 100; // doubled from 50
  g.setAttribute('width', size);
  g.setAttribute('height', size);
  g.setAttribute('viewBox','0 0 64 64');
  g.style.position = 'fixed';
  // random position within viewport margins but avoid central cookie
  const margin = 60; // doubled from 30
  const cookieRect = cookie.getBoundingClientRect();
  
  // helper: check if the element at a point has a white background (allow near-white)
  function pointHasWhiteBg(cx, cy){
    const el = document.elementFromPoint(cx, cy);
    if(!el) return false;
    const bg = getComputedStyle(el).backgroundColor || '';
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if(!m) return false;
    const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
    // consider near-white acceptable
    return (r>=245 && g>=245 && b>=245);
  }

  let x, y, attempts = 0;
  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh){
    return !(ax + aw <= bx || ax >= bx + bw || ay + ah <= by || ay >= by + bh);
  }
  do {
    x = margin + Math.random()*(window.innerWidth - margin*2 - size);
    y = margin + Math.random()*(window.innerHeight - margin*2 - size);
    attempts++;
    if(attempts > 50) break; // safety fallback
  } while ( rectsOverlap(x, y, size, size, cookieRect.left, cookieRect.top, cookieRect.width, cookieRect.height) );
  g.style.left = `${x}px`;
  g.style.top = `${y}px`;
  g.style.pointerEvents = 'none';
  g.style.zIndex = 9999;
  g.style.opacity = '0';
  g.style.transform = 'scale(.8)';
  g.style.transition = 'transform 360ms cubic-bezier(.2,.8,.2,1), opacity 360ms linear';

  // simple grandma drawing: hair bun, head, glasses, smile, shawl
  g.innerHTML = `
    <defs>
      <filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.6" /></filter>
    </defs>
    <circle cx="32" cy="26" r="14" fill="#f5d6b3" stroke="#b07a4a" stroke-width="0.8"/>
    <ellipse cx="32" cy="16" rx="10" ry="6" fill="#d9a76d" stroke="#b07a4a" stroke-width="0.6"/>
    <circle cx="24" cy="26" r="2" fill="#2b2b2b"/>
    <circle cx="40" cy="26" r="2" fill="#2b2b2b"/>
    <path d="M26 34 q6 6 12 0" fill="none" stroke="#7a3e1f" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M14 44 q18 18 36 0" fill="#f1c6a0" stroke="#c28a56" stroke-width="1" />
    <rect x="20" y="22" width="24" height="6" rx="3" fill="none" stroke="#444" stroke-width="1.2"/>
  `;

  document.body.appendChild(g);

  // animate in
  requestAnimationFrame(()=>{
    g.style.opacity = '1';
    g.style.transform = 'scale(1)';
  });

  // after appearing, make the grandma persist with a subtle float
  setTimeout(()=>{
    g.classList.add('floating-grandma');
    // keep the element on screen (no removal)
  }, 900);
}