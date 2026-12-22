// All sounds are synthesised with Web Audio, so there are no audio files to load
// and the offline HTML edition has sound too.
export type Sound='throw'|'hit'|'miss'|'warn'|'safe'|'hurt'|'start'|'tick'|'win'|'lose'|'click'|'buy'
export class Sfx{
 muted=false
 private ctx?:AudioContext
 private out?:GainNode
 private noise?:AudioBuffer
 // Browsers only allow audio after a click or key press, so this is called from those.
 unlock(){
 if(!this.ctx){
 const Audio=globalThis.AudioContext
 if(!Audio)return
 const ctx=this.ctx=new Audio()
 this.out=ctx.createGain();this.out.gain.value=this.muted?0:.5;this.out.connect(ctx.destination)
 this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const data=this.noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
 }
 setMuted(muted:boolean){this.muted=muted;if(this.out)this.out.gain.value=muted?0:.5}
 // Shape the volume: a quick attack, then a fade to silence.
 private envelope(at:number,length:number,volume:number){
 const g=this.ctx!.createGain()
 g.gain.setValueAtTime(.0001,at)
 g.gain.exponentialRampToValueAtTime(volume,at+.008)
 g.gain.exponentialRampToValueAtTime(.0001,at+length)
 g.connect(this.out!);return g
 }
 private tone(from:number,to:number,wait:number,length:number,volume:number,type:OscillatorType='sine'){
 const at=this.ctx!.currentTime+wait,o=this.ctx!.createOscillator()
 o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+length)
 o.connect(this.envelope(at,length,volume));o.start(at);o.stop(at+length)
 }
 private hiss(from:number,to:number,wait:number,length:number,volume:number,type:BiquadFilterType='bandpass'){
 const at=this.ctx!.currentTime+wait,s=this.ctx!.createBufferSource(),f=this.ctx!.createBiquadFilter()
 s.buffer=this.noise!;f.type=type;f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+length)
 s.connect(f);f.connect(this.envelope(at,length,volume));s.start(at,Math.random()*.4,length)
 }
 private bells(notes:number[],wait:number,gap:number,volume=.16){
 notes.forEach((n,i)=>{this.tone(n,n,wait+i*gap,.45,volume);this.tone(n*2.76,n*2.76,wait+i*gap,.16,volume*.3)})
 }
 // wait = seconds until the sound, used to match the moment a snowball lands.
 play(name:Sound,wait=0){
 if(!this.ctx||this.muted)return
 switch(name){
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
 }
 }
}
