/* Original background music + sound effects, synthesized with Web Audio (no files, no copyright). */
(function(){
  let ac=null,master=null,musicGain=null,timer=null,step=0,nextT=0,mode='calm',muted=false;
  try{muted=localStorage.getItem('spid_mute')==='1'}catch(e){}
  const mf=m=>440*Math.pow(2,(m-69)/12);
  function init(){
    if(ac)return true;
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
    ac=new C();master=ac.createGain();master.gain.value=muted?0:0.9;master.connect(ac.destination);
    musicGain=ac.createGain();musicGain.gain.value=0.55;musicGain.connect(master);
    return true;
  }
  function env(g,t,a,d,peak){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
  function tone(f,t,d,type,peak,dest,a){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);env(g,t,a||0.005,d,peak);o.connect(g);g.connect(dest||musicGain);o.start(t);o.stop(t+d+0.05)}
  function kick(t,v){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+0.12);env(g,t,0.003,0.18,v||0.7);o.connect(g);g.connect(musicGain);o.start(t);o.stop(t+0.25)}
  let noiseBuf=null;
  function hat(t,v){if(!noiseBuf){noiseBuf=ac.createBuffer(1,ac.sampleRate*0.1,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type='highpass';f.frequency.value=7000;env(g,t,0.002,0.04,v||0.12);s.connect(f);f.connect(g);g.connect(musicGain);s.start(t);s.stop(t+0.08)}
  // Patterns: 16 steps per bar, 4 bars loop. Chords: Am F C G (game) / Am F C E (calm)
  const PROG={game:[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],calm:[[57,60,64],[53,57,60],[48,52,55],[52,56,59]]};
  const MEL=[76,null,74,72,null,72,74,null,76,null,79,null,77,76,74,null,
             72,null,72,69,null,72,74,null,76,null,74,72,null,69,67,null,
             67,null,72,null,74,76,null,74,72,null,67,null,64,null,67,null,
             71,null,74,null,79,77,null,76,74,null,71,null,74,null,null,null];
  function schedule(){
    const bpm=mode==='game'?124:mode==='tense'?140:92,sd=60/bpm/4;
    while(nextT<ac.currentTime+0.15){
      const s=step%64,bar=Math.floor(s/16),b=s%16,ch=PROG[mode==='calm'?'calm':'game'][bar],t=nextT;
      if(mode==='calm'){
        if(b===0)ch.forEach(n=>tone(mf(n),t,sd*15,'triangle',0.05,null,0.3));
        if(b%4===0)tone(mf(ch[(b/4)%3]+12),t,sd*3,'sine',0.07);
        if(b===0||b===8)tone(mf(ch[0]-24),t,sd*7,'sine',0.16,null,0.02);
      }else{
        if(b%4===0)kick(t,mode==='tense'?0.8:0.65);
        if(b%2===1)hat(t,0.09);
        if(b%4===2)hat(t,0.16);
        const bn=ch[0]-24;if(b%2===0)tone(mf(b%8===6?bn+7:bn),t,sd*1.6,'sawtooth',0.07);
        if(b%4===0)ch.forEach(n=>tone(mf(n+12),t,sd*1.2,'square',0.018));
        const m=MEL[s];if(m&&mode==='game')tone(mf(m),t,sd*1.8,'triangle',0.09);
        if(mode==='tense'&&b%2===0)tone(mf(ch[2]+24),t,sd*0.8,'square',0.025);
      }
      step++;nextT+=sd;
    }
  }
  const M={
    play(m){if(!init())return;if(ac.state==='suspended')ac.resume();mode=m||'game';if(!timer){step=0;nextT=ac.currentTime+0.05;timer=setInterval(schedule,40)}},
    setMode(m){mode=m},
    stop(){if(timer){clearInterval(timer);timer=null}},
    sfx(k){if(!init())return;if(ac.state==='suspended')ac.resume();const t=ac.currentTime+0.01;
      if(k==='ok'){[72,76,79,84].forEach((n,i)=>tone(mf(n),t+i*0.07,0.25,'triangle',0.18,master))}
      else if(k==='bad'){tone(mf(52),t,0.35,'sawtooth',0.12,master);tone(mf(47),t+0.18,0.45,'sawtooth',0.12,master)}
      else if(k==='tick'){tone(1400,t,0.05,'square',0.05,master)}
      else if(k==='win'){[60,64,67,72,76,79,84].forEach((n,i)=>tone(mf(n),t+i*0.09,0.5,'triangle',0.16,master))}
      else if(k==='join'){tone(mf(84),t,0.12,'sine',0.12,master);tone(mf(88),t+0.06,0.15,'sine',0.1,master)}},
    toggle(){muted=!muted;try{localStorage.setItem('spid_mute',muted?'1':'0')}catch(e){}if(init())master.gain.setTargetAtTime(muted?0:0.9,ac.currentTime,0.05);return muted},
    get muted(){return muted}
  };
  window.Muzika=M;
  // floating mute button
  document.addEventListener('DOMContentLoaded',()=>{
    const b=document.createElement('button');b.type='button';b.id='muteBtn';
    b.style.cssText='position:fixed;left:14px;bottom:14px;z-index:50;width:52px;height:52px;min-height:52px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;font-size:22px;cursor:pointer;backdrop-filter:blur(6px)';
    const draw=()=>{b.textContent=M.muted?'🔇':'🔊';b.setAttribute('aria-label',M.muted?'Muzıkanı qosıw':'Muzıkanı óshiriw');b.title=b.getAttribute('aria-label')};
    b.onclick=()=>{M.toggle();draw()};draw();document.body.appendChild(b);
  });
})();
