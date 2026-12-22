export interface World{id:string,name:string,stars:number,foe:string,tint:number,fx:'snow'|'candy'|'leaf'|'bubble'|'gear'|'ember'|'star',key:number,tempo:number,hit:'bell'|'pop'|'wood'|'splash'|'toy'|'drum'|'zap'|'gong',map:[number,number]}
export const WORLDS:World[]=[
 {id:'village',name:'Christmas Village',stars:0,foe:'Elves',tint:0xffffff,fx:'snow',key:60,tempo:112,hit:'bell',map:[-500,170]},
 {id:'candy',name:'Candy Land',stars:20,foe:'Gingerbread Friends',tint:0xffb3de,fx:'candy',key:65,tempo:124,hit:'pop',map:[-320,-30]},
 {id:'forest',name:'Frozen Forest',stars:40,foe:'Forest Foxes',tint:0xbdf5e4,fx:'leaf',key:57,tempo:92,hit:'wood',map:[-150,175]},
 {id:'penguin',name:'Penguin Island',stars:60,foe:'Playful Seals',tint:0xb8ecff,fx:'bubble',key:62,tempo:118,hit:'splash',map:[0,-60]},
 {id:'workshop',name:"Santa's Workshop",stars:80,foe:'Teddy Bears',tint:0xffdc8a,fx:'gear',key:67,tempo:128,hit:'toy',map:[150,170]},
 {id:'dino',name:'Dinosaur Snow World',stars:100,foe:'Baby Dinosaurs',tint:0xd6f7a3,fx:'leaf',key:55,tempo:104,hit:'drum',map:[300,-30]},
 {id:'space',name:'Space Christmas',stars:150,foe:'Star Aliens',tint:0xd8b8ff,fx:'star',key:64,tempo:96,hit:'zap',map:[440,170]},
 {id:'dragon',name:'Dragon Kingdom',stars:200,foe:'Little Dragons',tint:0xffb999,fx:'ember',key:58,tempo:108,hit:'gong',map:[530,-60]}
]
