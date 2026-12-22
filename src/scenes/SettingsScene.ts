import {BaseScene} from './BaseScene.ts'
import {COLORS} from '../components/ui.ts'
import {WORLDS} from '../config/worlds.ts'
import {MODES,modeName} from '../config/difficulty.ts'
import {exportSave,importSave} from '../storage/SaveStore.ts'
import {quality} from '../utils/view.ts'
import {worldKeys} from '../art/textures.ts'
import {Capacitor} from '@capacitor/core'
type Volume='master'|'music'|'sfx'|'voice'
export class SettingsScene extends BaseScene{
 constructor(key='Settings'){super(key)}
 create(){
  this.begin();this.keepOnly(worldKeys('village'));void this.scenery(WORLDS[0]);this.header('Settings','Menu');this.plate(0,60,1080,560,COLORS.navy,'panel').setAlpha(.94)
  const rows:[Volume,string,string][]=[['master','icon_master','All sounds'],['music','icon_music','Music'],['sfx','icon_ball','Effects'],['voice','icon_voice','Voices']]
  rows.forEach(([k,icon,name],i)=>this.volume(k,icon,name,-158+i*92))
  const a=this.save.audio
  this.toggle(-345,232,310,'icon_soundoff','Mute all',()=>a.muted,v=>{a.muted=v;this.audio.apply(a)});this.toggle(-15,232,310,'icon_vibration','Vibration',()=>a.vibration,v=>{a.vibration=v;if(v)this.audio.vibrate(60)})
  this.btn(325,232,{w:320,h:88,icon:'icon_parent',label:'Grown-ups',color:COLORS.purple},()=>this.parentGate(()=>this.go('Parent')))
 }
 private volume(k:Volume,icon:string,name:string,y:number){
  const a=this.save.audio;this.fit(-470,y,icon,64);this.text(-420,y,name,{size:32}).setOrigin(0,.5);const g=this.add.graphics()
  const draw=()=>{g.clear();const n=Math.round(a[k]*10);for(let i=0;i<10;i++)g.fillStyle(i<n?0x5fe08a:0x26356e).fillRoundedRect(-98+i*42,y-20,34,40,9)}
  const set=(d:number)=>{a[k]=Math.round(Math.max(0,Math.min(10,Math.round(a[k]*10)+d)))/10;this.audio.apply(a);this.progress.changed();draw();if(k==='voice')this.audio.play('hoho');else if(k!=='music')this.audio.play('hit')}
  this.btn(-152,y,{w:82,h:76,icon:'icon_minus',color:COLORS.red,name:k+'-'},()=>set(-1));this.btn(376,y,{w:82,h:76,icon:'icon_plus',color:COLORS.green,name:k+'+'},()=>set(1));draw()
 }
 protected toggle(x:number,y:number,w:number,icon:string,label:string,get:()=>boolean,set:(v:boolean)=>void){
  const b=this.btn(x,y,{w,h:88,icon,label,size:28,color:COLORS.blue},()=>{set(!get());this.progress.changed();mark()}),tick=this.fit(w/2-14,-32,'icon_check',52);b.add(tick);const mark=()=>tick.setVisible(get());mark();return b
 }
}
/** Only reachable through the question for grown-ups. */
export class ParentScene extends SettingsScene{
 constructor(){super('Parent')}
 create(){
  this.begin();void this.scenery(WORLDS[0]);this.header('For grown-ups','Settings');this.plate(0,60,1160,570,COLORS.navy,'panel').setAlpha(.95);const p=this.save.parent
  this.text(-540,-178,'Hardest level allowed',{size:27}).setOrigin(0,.5)
  this.choice(MODES.map(m=>[modeName(m),m]),-120,-178,()=>p.maxMode,v=>p.maxMode=v)
  this.text(-540,-80,'Play time (minutes)',{size:27}).setOrigin(0,.5)
  this.choice([['No limit',0],['15',15],['30',30],['45',45],['60',60]],-120,-80,()=>p.sessionMinutes,v=>p.sessionMinutes=v)
  this.toggle(-365,20,350,'icon_kids','Only Kids Mode',()=>p.kidsOnly,v=>p.kidsOnly=v);this.toggle(0,20,350,'icon_duck','Kids: auto duck',()=>p.autoDuck,v=>p.autoDuck=v)
  this.toggle(365,20,350,'icon_clock','Fewer effects',()=>this.save.effects==='reduced',v=>{this.save.effects=v?'reduced':'full';quality.reduced=v})
  this.btn(-365,124,{w:350,h:88,icon:'icon_next',label:'Save a copy',size:28,color:COLORS.teal,name:'Export'},()=>this.copyBox(true));this.btn(0,124,{w:350,h:88,icon:'icon_back',label:'Load a copy',size:28,color:COLORS.teal,name:'Import'},()=>this.copyBox(false))
  this.btn(365,124,{w:350,h:88,icon:'icon_trash',label:'Reset progress',size:28,color:COLORS.red,name:'Reset'},()=>this.parentGate(()=>this.ask('Delete all progress?','icon_trash','Delete',()=>{this.progress.reset();this.toast('Progress was reset','icon_check')},'This cannot be undone.')))
  const s=this.save.stats;this.text(0,226,`Rounds: ${s.rounds}     Hits: ${s.hits}     Played: ${Math.round(s.playedMs/60000)} min     Everything is stored only on this device.`,{size:23,wrap:1080})
  this.text(0,282,'The game has no ads, no purchases and no internet connection.',{size:22,color:'#ffe27a'})
 }
 private choice<T>(list:[string,T][],x:number,y:number,get:()=>T,set:(v:T)=>void){
  const ticks=list.map(([label,v],i)=>{const b=this.btn(x+i*142,y,{w:134,h:78,label,size:27,color:COLORS.blue,name:'choice-'+label},()=>{set(v);this.progress.changed();mark()}),t=this.fit(52,-28,'icon_check',46);b.add(t);return [t,v] as const})
  const mark=()=>ticks.forEach(([t,v])=>t.setVisible(get()===v));mark()
 }
 /** Export and import use an ordinary text box, which works both in browsers and in the Android app. */
 private copyBox(out:boolean){
  const box=document.createElement('div');box.className='copybox'
  const h=document.createElement('h2'),info=document.createElement('p'),area=document.createElement('textarea'),row=document.createElement('div')
  h.textContent=out?'Save a copy':'Load a copy';info.textContent=out?'Copy this text and keep it somewhere safe.':'Paste a saved copy here. It replaces the progress on this device.'
  area.spellcheck=false;area.readOnly=out;area.value=out?exportSave(this.save):''
  const add=(label:string,fn:()=>void,cls='')=>{const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;row.append(b)},close=()=>{box.remove();this.input.enabled=true}
  if(out){
   add('Copy',()=>{area.select();const ok=()=>{info.textContent='Copied!'};navigator.clipboard?.writeText(area.value).then(ok,()=>{if(document.execCommand('copy'))ok()})??(document.execCommand('copy')&&ok())})
   if(!Capacitor.isNativePlatform())add('Download file',()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([area.value],{type:'application/json'}));a.href=u;a.download='santa-snowball-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)})
  }else{
   if(!Capacitor.isNativePlatform()){const f=document.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=async()=>{const file=f.files?.[0];if(file&&file.size<500000)area.value=await file.text()};row.append(f)}
   add('Load',()=>{try{const d=importSave(area.value);this.progress.replace(d);this.audio.apply(d.audio);close();this.go('Menu')}catch(e){info.textContent=(e as Error).message+'. Nothing was changed.'}},'go')
  }
  add('Close',close);box.append(h,info,area,row);document.body.append(box);this.input.enabled=false;this.events.once('shutdown',close)
 }
}
