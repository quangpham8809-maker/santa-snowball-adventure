import {newSave,readSave,type SaveData} from './schema.ts'
export interface KeyValue{get(key:string):Promise<string|null>,set(key:string,value:string):Promise<void>}
export const MAIN='santa-save',BACKUP='santa-save-previous',LEGACY='polar4'
export class MemoryStorage implements KeyValue{
 data=new Map<string,string>()
 async get(k:string){return this.data.get(k)??null}
 async set(k:string,v:string){this.data.set(k,v)}
}
export class BrowserStorage implements KeyValue{
 async get(k:string){return localStorage.getItem(k)}
 async set(k:string,v:string){localStorage.setItem(k,v)}
}
export type LoadSource='main'|'previous'|'legacy'|'new'
/** Loads and writes the save. The last good save is kept in a second slot and used if the main one is damaged. */
export class SaveStore{
 private kv:KeyValue
 private queue:Promise<void>=Promise.resolve()
 private lastGood:string|null=null
 working=true
 constructor(kv:KeyValue){this.kv=kv}
 async load():Promise<{data:SaveData,source:LoadSource}>{
  for(const [key,source] of [[MAIN,'main'],[BACKUP,'previous'],[LEGACY,'legacy']] as const){
   try{
    const text=await this.kv.get(key)
    if(!text)continue
    const data=readSave(JSON.parse(text))
    if(source!=='legacy')this.lastGood=JSON.stringify(data)
    return {data,source}
   }catch{/* damaged: try the next one */}
  }
  return {data:newSave(),source:'new'}
 }
 save(data:SaveData){
  const text=JSON.stringify(data)
  this.queue=this.queue.then(async()=>{
   if(text===this.lastGood)return
   // Written one at a time: if the app closes in the middle, one of the two slots is still complete.
   if(this.lastGood)await this.kv.set(BACKUP,this.lastGood)
   await this.kv.set(MAIN,text)
   this.lastGood=text;this.working=true
  }).catch(()=>{this.working=false})
  return this.queue
 }
}
export const exportSave=(d:SaveData)=>JSON.stringify(d,null,1)
export function importSave(text:string){
 if(text.length>500000)throw new Error('Not a save file')
 let raw:unknown
 try{raw=JSON.parse(text)}catch{throw new Error('Not a save file')}
 return readSave(raw)
}
