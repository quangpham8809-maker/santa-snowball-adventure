export type Power='life'|'shield'|'rapid'|'freeze'|'double'|'triple'|'magnet'|'golden'|'giant'|'rainbow'
// time 0 = instant
export const POWERS:Record<Power,{name:string,time:number,color:number}>={
 life:{name:'Extra Life!',time:0,color:0xff5d73},shield:{name:'Magic Shield!',time:5000,color:0x65d6ff},rapid:{name:'Rapid Fire!',time:5000,color:0xffa336},
 freeze:{name:'Freeze!',time:3000,color:0xa8ecff},double:{name:'Double Points!',time:10000,color:0xffd84a},triple:{name:'Triple Shot!',time:8000,color:0x7be07b},
 magnet:{name:'Snowflake Magnet!',time:8000,color:0xff7db8},golden:{name:'Golden Present!',time:0,color:0xffc933},giant:{name:'Giant Snowball!',time:8000,color:0xe8f4ff},rainbow:{name:'Rainbow Power!',time:8000,color:0xb98bff}}
export const POWER_IDS=Object.keys(POWERS) as Power[]
/** Kids Mode has unlimited lives, so a present never holds a useless extra life there. */
export const powerPool=(kids:boolean)=>kids?POWER_IDS.filter(p=>p!=='life'):POWER_IDS
