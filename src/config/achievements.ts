import type {SaveData} from '../storage/schema.ts'
import type {Category} from './items.ts'
import {WORLDS} from './worlds.ts'
export interface Achievement{id:string,name:string,hint:string,art:string,flakes:number,stars:number,item?:{cat:Category,id:string},goal:number,value:(s:SaveData)=>number}
const totalStars=(s:SaveData)=>Object.values(s.stars).reduce((a,b)=>a+b,0)+s.bonusStars
const real=(list:string[],free:string)=>list.filter(i=>i!==free).length
const a=(id:string,name:string,hint:string,art:string,flakes:number,stars:number,goal:number,value:(s:SaveData)=>number,item?:Achievement['item']):Achievement=>({id,name,hint,art,flakes,stars,goal,value,item})
// art is the picture used for the sticker.
export const ACHIEVEMENTS:Achievement[]=[
 a('firstball','First Snowball','Throw a snowball','ball_classic',2,1,1,s=>s.stats.throws),
 a('firstwin','First Victory','Finish a level','icon_star',5,2,1,s=>s.stats.wins),
 a('hit10','Hit 10 Elves','Hit 10 friends with snowballs','foe_village',5,1,10,s=>s.stats.hits),
 a('hit50','Hit 50 Elves','Hit 50 friends with snowballs','foe_candy',10,2,50,s=>s.stats.hits),
 a('hit100','Hit 100 Elves','Hit 100 friends with snowballs','foe_forest',20,3,100,s=>s.stats.hits),
 a('master','Snowball Master','Hit 500 friends with snowballs','ball_golden',50,5,500,s=>s.stats.hits,{cat:'decorations',id:'goldstar'}),
 a('perfect5','Five Perfect Hits','Hit 5 in a row','icon_target',8,2,5,s=>s.stats.bestStreak),
 a('duck20','Super Ducker','Duck 20 times','icon_duck',8,2,20,s=>s.stats.dodges),
 a('present10','Present Hunter','Open 10 presents','icon_present',10,2,10,s=>s.stats.presents),
 a('firstpet','First Pet','Get a pet','pet_puppy',5,2,1,s=>real(s.owned.pets,'none')),
 a('firstchar','First Character','Get a new character','head_penguin',5,2,1,s=>real(s.owned.characters,'santa')),
 a('firsthouse','Build Your First House','Place a building in My Village','v_santahouse_1',5,2,1,s=>s.village.filter(p=>p.item in BUILDINGS).length),
 a('builder','Christmas Builder','Place 10 things in My Village','v_snowcastle_1',15,3,10,s=>s.village.length),
 a('dinofan','Dinosaur Collector','Own the dinosaur, its helmet and its costume','head_dino',25,3,3,s=>+s.owned.characters.includes('dino')+ +s.owned.hats.includes('dinohat')+ +s.owned.outfits.includes('dinosuit'),{cat:'decorations',id:'dinostatue'}),
 a('rainbow','Rainbow Champion','Use Rainbow Power 5 times','ball_rainbowball',15,3,5,s=>s.stats.rainbow,{cat:'decorations',id:'rainbowarch'}),
 a('stars30','Superstar','Collect 30 stars','icon_star',15,3,30,totalStars,{cat:'hats',id:'partyhat'}),
 a('worlds','Unlock All Worlds','Open every world on the map','foe_dragon',50,5,WORLDS.length,s=>WORLDS.filter(w=>totalStars(s)>=w.stars).length)
]
const BUILDINGS=Object.fromEntries(['santahouse','gingerhouse','pethouse','bakery','candyshop','stable','workshopb','toyfactory','snowcastle'].map(k=>[k,1]))
export {totalStars}
