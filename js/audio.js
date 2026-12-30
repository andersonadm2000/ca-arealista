/* ---------- áudio: amostras reais (arquivos) + motor/UI por código ---------- */
var AC=null,engineOsc=null,engineGain=null,engineFilt=null,soundOn=true;
var SFX={};
function sfxRegister(name,mp3,ogg){
  var a=document.createElement('audio');a.preload='auto';a.src=mp3;
  // usa ogg onde o navegador suporta (melhor compressão); mp3 é o fallback universal
  if(a.canPlayType&&a.canPlayType('audio/ogg; codecs="vorbis"')==='probably')a.src=ogg;
  a.volume=1;SFX[name]=a;
}
try{
  sfxRegister('shotPlayer','audio/shot-player.mp3','audio/shot-player.ogg');
  sfxRegister('shotEnemy','audio/shot-enemy.mp3','audio/shot-enemy.ogg');
  sfxRegister('explosion','audio/explosion.mp3','audio/explosion.ogg');
  sfxRegister('explosionBig','audio/explosion-big.mp3','audio/explosion-big.ogg');
  sfxRegister('missile','audio/missile.mp3','audio/missile.ogg');
}catch(e){SFX={};}
function playSfx(name,vol,rate){
  if(!soundOn)return;
  var a=SFX[name];if(!a)return;
  // tiro pode repetir rápido: reinicia o mesmo elemento (corta o anterior, como no som de canhão)
  try{
    a.pause();a.currentTime=0;
    if(rate)a.playbackRate=rate;
    a.volume=Math.max(0,Math.min(1,vol==null?1:vol));
    var pr=a.play();if(pr&&pr.catch)pr.catch(function(){});
  }catch(e){}
}
function initAudio(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    engineOsc=AC.createOscillator();engineOsc.type='sawtooth';engineOsc.frequency.value=68;
    engineFilt=AC.createBiquadFilter();engineFilt.type='lowpass';engineFilt.frequency.value=420;
    engineGain=AC.createGain();engineGain.gain.value=0.0;
    engineOsc.connect(engineFilt);engineFilt.connect(engineGain);engineGain.connect(AC.destination);
    engineOsc.start();
  }catch(e){AC=null;}
}
function beep(freq,dur,type,vol,slide){
  if(!AC||!soundOn)return;
  var o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'square';o.frequency.setValueAtTime(freq,AC.currentTime);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),AC.currentTime+dur);
  g.gain.setValueAtTime(vol||0.12,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
  o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur+0.02);
}
function noiseBurst(dur,vol,freq){
  if(!AC||!soundOn)return;
  var len=Math.floor(AC.sampleRate*dur);
  var buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
  for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  var src=AC.createBufferSource();src.buffer=buf;
  var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq||900;
  var g=AC.createGain();g.gain.value=vol;
  src.connect(f);f.connect(g);g.connect(AC.destination);src.start();
}

