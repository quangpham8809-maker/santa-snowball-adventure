import {Capacitor,registerPlugin} from '@capacitor/core'
import {BrowserStorage,type KeyValue} from './SaveStore.ts'
interface Prefs{get(o:{key:string}):Promise<{value:string|null}>,set(o:{key:string,value:string}):Promise<void>}
/** Android: the app's own private storage. Used because a web view may clear localStorage when space runs low. */
class AndroidStorage implements KeyValue{
 private prefs=registerPlugin<Prefs>('Preferences')
 async get(key:string){return (await this.prefs.get({key})).value}
 async set(key:string,value:string){await this.prefs.set({key,value})}
}
export const deviceStorage=():KeyValue=>Capacitor.isNativePlatform()?new AndroidStorage():new BrowserStorage()
