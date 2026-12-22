/** Trail and impact of every snowball type. */
export const BALLS:Record<string,{trail:string,hit:string,colors:number[],size?:number,spin?:number}>={
 classic:{trail:'p_dot',hit:'p_circle',colors:[0xffffff,0xd8ecff]},
 candyball:{trail:'p_circle',hit:'p_heart',colors:[0xff4f7d,0xffffff,0xffb0cc],spin:1},
 bubble:{trail:'p_bubble',hit:'p_bubble',colors:[0xffffff,0xb8f0ff,0xffc8f4]},
 rainbowball:{trail:'p_circle',hit:'p_star',colors:[0xff5d6e,0xffa23c,0xffe04d,0x5fd675,0x4fb4ff,0xa77bff],spin:.5},
 starball:{trail:'p_star',hit:'p_star',colors:[0xffe27a,0xffc62e,0xffffff]},
 ice:{trail:'p_spark',hit:'p_flake',colors:[0xffffff,0x9fe4ff,0x5fb8f5],spin:.8},
 giant:{trail:'p_dot',hit:'p_flake',colors:[0xffffff,0xe3f1ff],size:1.65},
 golden:{trail:'p_spark',hit:'p_star',colors:[0xffcf3a,0xfff3b0,0xffa92e]},
 magic:{trail:'p_heart',hit:'p_spark',colors:[0xd79bff,0xff9fe8,0xffffff],spin:-.6},
 galaxy:{trail:'p_spark',hit:'p_dot',colors:[0xb98bff,0xff8ae0,0x6b8cff,0xffffff],spin:.3}}
