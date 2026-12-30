/* ---------- áudio (Web Audio, sem arquivos) ---------- */
var AC=null,engineOsc=null,engineGain=null,engineFilt=null,soundOn=true;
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

