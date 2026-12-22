import {AudioManager} from '../audio/AudioManager.ts'
import {SaveStore,type LoadSource} from '../storage/SaveStore.ts'
import {Progress} from './Progress.ts'
import {deviceStorage} from '../storage/deviceStorage.ts'
/** The things every scene needs. Created once before the first scene starts. */
export const services={} as {progress:Progress,audio:AudioManager,store:SaveStore,loadedFrom:LoadSource,session:{ms:number}}
export async function startServices(){
 const store=new SaveStore(deviceStorage()),{data,source}=await store.load()
 const progress=new Progress(data,d=>void store.save(d))
 Object.assign(services,{progress,store,audio:new AudioManager(data.audio),loadedFrom:source,session:{ms:0}})
}
export const sessionOver=()=>{const m=services.progress.data.parent.sessionMinutes;return m>0&&services.session.ms>=m*60000}
