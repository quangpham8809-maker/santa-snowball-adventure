export type Category='characters'|'hats'|'outfits'|'snowballs'|'pets'|'decorations'
export interface Item{id:string,name:string,price:number,cat:Category,note?:string,exclusive?:boolean}
export const CATEGORIES:{id:Category,name:string,icon:string}[]=[
 {id:'characters',name:'Characters',icon:'characters'},{id:'hats',name:'Hats',icon:'hat'},{id:'outfits',name:'Outfits',icon:'outfit'},
 {id:'snowballs',name:'Snowballs',icon:'ball'},{id:'pets',name:'Pets',icon:'pets'},{id:'decorations',name:'Decorations',icon:'tree'}]
const make=(cat:Category,rows:[string,string,number,string?][]):Item[]=>rows.map(([id,name,price,note])=>({id,name,price,cat,note}))
export const CHARACTERS=make('characters',[['santa','Santa Claus',0,'Ho ho ho!'],['snowman','Snowman',10,'Cool and cuddly'],['penguin','Penguin',20,'Loves to waddle'],['reindeer','Reindeer',30,'Follow that nose!'],
 ['bear','Polar Bear',40,'Big warm hugs'],['robot','Christmas Robot',50,'Beep beep, merry!'],['dino','Christmas Dinosaur',60,'A tiny, happy roar'],['dragon','Ice Dragon',100,'Breathes snowflakes']])
export const HATS=make('hats',[['none','No extra hat',0],['berry','Berry Cap',5],['santahat','Santa Hat',8],['plum','Plum Beanie',12],['bunny','Bunny Ears',15],['treehat','Christmas Tree Hat',18],['rainbowhat','Rainbow Hat',20],
 ['crown','Golden Crown',25],['viking','Viking Helmet',28],['wizard','Wizard Hat',32],['dinohat','Dinosaur Helmet',36],['astrohat','Astronaut Helmet',45]])
export const OUTFITS=make('outfits',[['none','Own clothes',0],['candycoat','Candy Coat',5],['twilight','Twilight Coat',12],['pyjamas','Christmas Pyjamas',15],['rainbowsuit','Rainbow Suit',20],['honey','Honey Gold Coat',25],['ninja','Ninja Costume',30],
 ['hero','Superhero Costume',35],['dinosuit','Dinosaur Costume',40],['robotsuit','Robot Armour',45],['astrosuit','Astronaut Suit',50],['iceking','Ice King Armour',60],['goldsanta','Golden Santa',75]])
export const SNOWBALLS=make('snowballs',[['classic','Classic Snowball',0],['candyball','Candy Ball',8],['bubble','Bubble Ball',12],['rainbowball','Rainbow Ball',16],['starball','Star Ball',20],['ice','Ice Crystal',24],['giant','Giant Snowball',30],
 ['golden','Golden Ball',36],['magic','Magic Snowball',42],['galaxy','Galaxy Snowball',50]])
export const PETS=make('pets',[['none','No pet',0],['babypenguin','Baby Penguin',15],['puppy','Snow Puppy',20],['cat','Christmas Cat',25],['minisnowman','Mini Snowman',30],['fawn','Little Reindeer',35],['cub','Baby Polar Bear',40],['fox','Magical Snow Fox',50],['babydragon','Baby Dragon',60]])
export interface VillageItem extends Item{w:number,h:number,building:boolean}
const v=(building:boolean,w:number,h:number,rows:[string,string,number][]):VillageItem[]=>rows.map(([id,name,price])=>({id,name,price,cat:'decorations',w,h,building}))
// w and h are the ground area the item needs, used to stop overlaps.
export const VILLAGE:VillageItem[]=[
 ...v(true,150,62,[['santahouse',"Santa's House",15],['gingerhouse','Gingerbread House',20],['pethouse','Pet House',20],['bakery','Christmas Bakery',25],['candyshop','Candy Shop',30],['stable','Reindeer Stable',35],['workshopb','Christmas Workshop',40],['toyfactory','Toy Factory',50],['snowcastle','Snow Castle',60]]),
 ...v(false,62,34,[['xmastree','Christmas Tree',5],['snowmandeco','Snowman',5],['lights','Christmas Lights',6],['cane','Candy Cane',4],['presents','Presents',4],['sculpture','Snow Sculpture',8],['bells','Christmas Bells',6],['lantern','Magic Lantern',7],['sledge','Christmas Sledge',9]]),
 ...v(false,62,34,[['goldstar','Golden Star Statue',0],['rainbowarch','Rainbow Arch',0],['dinostatue','Dinosaur Statue',0]]).map(i=>({...i,exclusive:true}))]
export const EXCLUSIVE_HAT:Item={id:'partyhat','name':'Superstar Party Hat',price:0,cat:'hats',exclusive:true}
HATS.push(EXCLUSIVE_HAT)
export const ITEMS:Record<Category,Item[]>={characters:CHARACTERS,hats:HATS,outfits:OUTFITS,snowballs:SNOWBALLS,pets:PETS,decorations:VILLAGE}
export const findItem=(cat:Category,id:string)=>ITEMS[cat].find(i=>i.id===id)
export const MAX_UPGRADE=3
export const upgradePrice=(item:VillageItem,level:number)=>Math.round(item.price*.6*level)
