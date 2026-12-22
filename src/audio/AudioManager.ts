import type {SaveData} from '../storage/schema.ts'
import type {World} from '../config/worlds.ts'
// Everything is synthesised with Web Audio, so there are no audio files to download.
export type Sound='throw'|'hit'|'miss'|'warn'|'safe'|'hurt'|'start'|'tick'|'win'|'lose'|'click'|'buy'
 |'present'|'power'|'powerEnd'|'collect'|'reward'|'pet'|'star'|'bells'|'place'|'upgrade'|'nope'|'cheer'|'hoho'
type Bus='sfx'|'voice'|'music'
// Parents can put their own recordings here, see src/assets/voice/README.txt
const recordings=Object.values(import.meta.glob('../assets/voice/*.{mp3,ogg,wav,m4a}',{query:'?inline',import:'default',eager:true})) as string[]
const TUNES:[number,number][][]=[
 // "Jingle Bells" (J. L. Pierpont, 1857, public domain). Numbers: step in the scale, length in beats.
 [[2,1],[2,1],[2,2],[2,1],[2,1],[2,2],[2,1],[4,1],[0,1.5],[1,.5],[2,4],[3,1],[3,1],[3,1.5],[3,.5],[3,1],[2,1],[2,1],[2,.5],[2,.5],[2,1],[1,1],[1,1],[2,1],[1,2],[4,2]],
 // Original tunes written for this game.
 [[0,1],[2,1],[4,1],[2,1],[5,1.5],[4,.5],[2,2],[3,1],[2,1],[1,1],[3,1],[2,2],[-9,2],[0,1],[2,1],[4,1],[7,1],[6,1.5],[5,.5],[4,2],[3,1],[4,1],[1,1],[2,1],[0,2],[-9,2]],
 [[4,2],[2,1],[1,1],[2,2],[0,2],[3,1],[4,1],[5,1],[3,1],[4,3],[-9,1],[4,2],[7,1],[6,1],[5,2],[3,2],[2,1],[3,1],[1,1],[-1,1],[0,3],[-9,1]],
 [[0,.5],[0,.5],[4,1],[3,.5],[2,.5],[1,1],[2,1],[4,1],[5,2],[5,.5],[5,.5],[4,1],[3,.5],[2,.5],[3,1],[1,1],[2,1],[0,2],[-9,1],[4,.5],[5,.5],[4,1],[2,1],[0,1],[1,1],[3,1],[2,2]]]
const CHORDS=[0,4,5,3],SCALE=[0,2,4,5,7,9,11]
const midi=(m:number)=>440*2**((m-69)/12)
const step=(root:number,d:number)=>root+12*Math.floor(d/7)+SCALE[((d%7)+7)%7]
export class AudioManager{
 private ctx?:AudioContext
 private master?:GainNode
 private bus!:Record<Bus,GainNode>
 private noise?:AudioBuffer
 private settings:SaveData['audio']
 private track?:{tune:number,root:number,tempo:number,wave:OscillatorType,i:number,next:number,beat:number,bar:number}
 private timer=0
 private hidden=false
 private voices:AudioBuffer[]=[]
 constructor(settings:SaveData['audio']){this.settings=settings}
 // Browsers only allow audio after a touch, click or key press, so this is called from those.
 unlock(){
  if(!this.ctx){
   const Audio=globalThis.AudioContext
   if(!Audio)return
   const ctx=this.ctx=new Audio()
   // A compressor keeps sudden peaks gentle for small ears.
   const soft=ctx.createDynamicsCompressor();soft.threshold.value=-16;soft.ratio.value=8;soft.connect(ctx.destination)
   this.master=ctx.createGain();this.master.connect(soft)
   const make=()=>{const g=ctx.createGain();g.connect(this.master!);return g}
   this.bus={sfx:make(),voice:make(),music:make()}
   this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const data=this.noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   this.apply(this.settings)
   for(const url of recordings)void this.decode(url)
   if(this.track)this.track.next=ctx.currentTime+.1
  }
  if(this.ctx.state==='suspended'&&!this.hidden)this.ctx.resume().catch(()=>{})
 }
 private async decode(url:string){
  try{const bin=atob(url.split(',')[1]),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);this.voices.push(await this.ctx!.decodeAudioData(b.buffer))}catch{/* skip a broken recording */}
 }
 get state(){return {running:this.ctx?.state==='running',voices:this.voices.length,volumes:this.bus?{master:this.master!.gain.value,sfx:this.bus.sfx.gain.value,voice:this.bus.voice.gain.value,music:this.bus.music.gain.value}:null,music:!!this.track}}
 apply(s:SaveData['audio']){
  this.settings=s
  if(!this.ctx)return
  this.master!.gain.value=s.muted?0:s.master;this.bus.sfx.gain.value=.6*s.sfx;this.bus.voice.gain.value=.7*s.voice;this.bus.music.gain.value=.55*s.music
 }
 /** Silence when the app is in the background. */
 setHidden(hidden:boolean){this.hidden=hidden;if(this.ctx)void (hidden?this.ctx.suspend():this.ctx.resume()).catch(()=>{})}
 vibrate(ms:number|number[]){if(this.settings.vibration)navigator.vibrate?.(ms)}
 // ---- building blocks
 private envelope(at:number,length:number,volume:number,bus:Bus){
  const g=this.ctx!.createGain()
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+length)
  g.connect(this.bus[bus]);return g
 }
 private tone(from:number,to:number,wait:number,length:number,volume:number,type:OscillatorType='sine',bus:Bus='sfx'){
  const at=this.ctx!.currentTime+wait,o=this.ctx!.createOscillator()
  o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+length)
  o.connect(this.envelope(at,length,volume,bus));o.start(at);o.stop(at+length)
 }
 private hiss(from:number,to:number,wait:number,length:number,volume:number,type:BiquadFilterType='bandpass'){
  const at=this.ctx!.currentTime+wait,s=this.ctx!.createBufferSource(),f=this.ctx!.createBiquadFilter()
  s.buffer=this.noise!;f.type=type;f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+length)
  s.connect(f);f.connect(this.envelope(at,length,volume,'sfx'));s.start(at,Math.random()*.4,length)
 }
 private bells(notes:number[],wait:number,gap:number,volume=.16){
  notes.forEach((n,i)=>{this.tone(n,n,wait+i*gap,.45,volume);this.tone(n*2.76,n*2.76,wait+i*gap,.16,volume*.3)})
 }
 // "Ho ho ho": a soft buzzing tone through two voice-like filters.
 private syllable(wait:number,pitch:number,length=.24){
  const ctx=this.ctx!,at=ctx.currentTime+wait,o=ctx.createOscillator(),out=this.envelope(at,length,.55,'voice')
  o.type='sawtooth';o.frequency.setValueAtTime(pitch*1.15,at);o.frequency.exponentialRampToValueAtTime(pitch*.85,at+length)
  for(const [freq,q] of [[450,6],[800,8]]){const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;o.connect(f);f.connect(out)}
  o.start(at);o.stop(at+length)
 }
 /** Spoken encouragement: a parent's recording if there is one, otherwise a jolly "ho ho ho" or a cheer. */
 encourage(jolly:boolean){
  if(!this.ctx||this.settings.muted)return
  if(this.voices.length){const s=this.ctx.createBufferSource();s.buffer=this.voices[Math.floor(Math.random()*this.voices.length)];s.connect(this.bus.voice);s.start();return}
  this.play(jolly?'hoho':'cheer')
 }
 /** The themed sound of each world when a snowball lands. */
 worldHit(kind:World['hit'],wait=0){
  if(!this.ctx||this.settings.muted)return
  switch(kind){
   case 'bell':break
   case 'pop':this.tone(420,900,wait,.09,.25);this.tone(700,1300,wait+.07,.08,.16);break
   case 'wood':this.tone(620,480,wait,.07,.28,'triangle');this.tone(820,640,wait+.09,.07,.2,'triangle');break
   case 'splash':this.hiss(3200,700,wait,.3,.35);this.tone(500,1100,wait+.05,.12,.12);break
   case 'toy':this.tone(740,760,wait,.08,.12,'square');this.tone(990,1010,wait+.09,.1,.1,'square');break
   case 'drum':this.tone(170,80,wait,.22,.5);this.tone(230,110,wait+.12,.18,.35);break
   case 'zap':this.tone(1500,380,wait,.18,.12,'triangle');this.tone(900,1800,wait+.1,.14,.09);break
   case 'gong':this.tone(196,190,wait,.7,.22);this.tone(294,288,wait,.5,.12);this.tone(523,518,wait,.3,.06);break
  }
 }
 // wait = seconds until the sound, used to match the moment a snowball lands.
 play(name:Sound,wait=0){
  if(!this.ctx||this.settings.muted)return
  switch(name){
   // The twelve sounds from the first version of the game are unchanged.
   case 'throw':this.hiss(500,2400,wait,.2,.45);break
   case 'hit':this.hiss(1800,300,wait,.16,.9,'lowpass');this.bells([1047,1319,1568],wait+.03,.06);break
   case 'miss':this.hiss(900,160,wait,.2,.8,'lowpass');this.tone(190,85,wait,.2,.3);break
   case 'warn':this.tone(880,880,wait,.09,.16,'triangle');this.tone(1175,1175,wait+.11,.12,.16,'triangle');break
   case 'safe':this.hiss(2200,500,wait,.25,.35);this.tone(520,980,wait+.04,.18,.2);break
   case 'hurt':this.hiss(1400,150,wait,.28,1,'lowpass');this.tone(330,95,wait,.35,.35,'triangle');break
   case 'start':this.bells([784,988,1175,1568],wait,.09);break
   case 'tick':this.tone(1250,1050,wait,.05,.16,'triangle');break
   case 'win':this.bells([784,988,1175,1568,1175,1568],wait,.13,.2);break
   case 'lose':[440,370,311,220].forEach((n,i)=>this.tone(n,n*.97,wait+i*.19,.28,.24,'triangle'));break
   case 'click':this.tone(660,880,wait,.06,.14,'triangle');break
   case 'buy':this.bells([1319,1760,2093],wait,.07);break
   case 'present':this.bells([1568,2093],wait,.1,.1);break
   case 'power':[523,659,784,1047,1319].forEach((n,i)=>this.tone(n,n*1.02,wait+i*.055,.2,.16,'triangle'));this.bells([2093],wait+.28,.1,.1);break
   case 'powerEnd':this.tone(660,440,wait,.18,.1,'triangle');break
   case 'collect':this.bells([1760,2349],wait,.05,.1);break
   case 'reward':this.bells([1047,1319,1568,2093,2637],wait,.08,.16);break
   case 'pet':this.tone(700,1150,wait,.1,.16);this.tone(850,1400,wait+.12,.12,.14);break
   case 'star':this.bells([1568,2093,3136],wait,.05,.15);break
   case 'bells':this.bells([1319,1319,1319,1568,1047],wait,.16,.12);break
   case 'place':this.tone(240,120,wait,.12,.4);this.hiss(1200,300,wait,.12,.3,'lowpass');this.bells([1047],wait+.08,.1,.1);break
   case 'upgrade':this.bells([784,1047,1319,1568,2093],wait,.07,.15);this.hiss(800,5000,wait,.4,.12);break
   case 'nope':this.tone(330,294,wait,.12,.14,'triangle');this.tone(294,262,wait+.13,.16,.12,'triangle');break
   case 'cheer':[0,.05,.11].forEach((d,i)=>this.tone(520+i*130,900+i*160,wait+d,.32,.14,'triangle','voice'));break
   case 'hoho':[0,.3,.6].forEach((d,i)=>this.syllable(wait+d,[150,140,128][i]));break
  }
 }
 // ---- music: notes are planned a moment ahead so that they stay in time
 music(world:World|null){
  const tune=world?[0,1,2,3,1,3,2,0][['village','candy','forest','penguin','workshop','dino','space','dragon'].indexOf(world.id)]:0
  const next:NonNullable<AudioManager['track']>={tune,root:world?.key??60,tempo:world?.tempo??104,wave:world&&['toy','zap','pop'].includes(world.hit)?'triangle':'sine',i:0,next:(this.ctx?.currentTime??0)+.15,beat:0,bar:0}
  if(this.track&&this.track.tune===next.tune&&this.track.root===next.root&&this.track.tempo===next.tempo)return
  this.track=next
  if(!this.timer)this.timer=window.setInterval(()=>this.schedule(),120)
 }
 stopMusic(){this.track=undefined;clearInterval(this.timer);this.timer=0}
 private schedule(){
  const t=this.track,ctx=this.ctx
  if(!t||!ctx||ctx.state!=='running'||this.settings.muted||!this.settings.music){if(t&&ctx)t.next=Math.max(t.next,ctx.currentTime+.1);return}
  if(t.next<ctx.currentTime-.5)t.next=ctx.currentTime+.1
  while(t.next<ctx.currentTime+.5){
   const notes=TUNES[t.tune],[d,len]=notes[t.i],sec=60/t.tempo,wait=Math.max(0,t.next-ctx.currentTime)
   if(d>-9){const f=midi(step(t.root+12,d));this.tone(f,f,wait,Math.min(1.1,len*sec+.25),.2,t.wave,'music');this.tone(f*2,f*2,wait,.25,.05,'sine','music')}
   // A soft bass and chord at the start of each bar that begins during this note.
   for(let b=Math.ceil(t.beat-1e-6);b<t.beat+len-1e-6;b++){
    const at=wait+(b-t.beat)*sec,c=CHORDS[Math.floor(b/4)%4]
    if(b%4===0)for(const o of [0,2,4]){const f=midi(step(t.root,c+o));this.tone(f,f,at,sec*3.6,.05,'triangle','music')}
    if(b%2===0){const f=midi(step(t.root-12,b%4?c+4:c));this.tone(f,f,at,sec*1.4,.16,'triangle','music')}
    this.tone(5200,4800,at+sec*.5,.04,.02,'triangle','music')
   }
   t.beat+=len;t.next+=len*sec;t.i++
   if(t.i>=notes.length){t.i=0;t.beat=0}
  }
 }
}
