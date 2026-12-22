// The game is laid out in units where the screen is always at least 1280 x 720 and (0,0) is the centre.
export const BASE_W=1280,BASE_H=720
export const INK=0x2b2459
export const FONT='Fredoka, "Trebuchet MS", sans-serif'
/** Real pixels per unit. Set once at start: sharp on good screens, cheap in reduced mode. */
export const quality={res:1,reduced:false}
export function chooseQuality(reduced:boolean){
 quality.reduced=reduced
 const px=Math.max(innerWidth/BASE_W,innerHeight/BASE_H)*(devicePixelRatio||1)
 quality.res=reduced?1:Math.max(1,Math.min(1.6,Math.round(px*10)/10))
}
export interface Insets{l:number,r:number,t:number,b:number}
/** Notches and rounded corners, in CSS pixels. */
export function safeInsets():Insets{
 const s=getComputedStyle(document.documentElement),n=(k:string)=>parseFloat(s.getPropertyValue(k))||0
 return {l:n('--sl'),r:n('--sr'),t:n('--st'),b:n('--sb')}
}
export const pick=<T>(a:readonly T[])=>a[Math.floor(Math.random()*a.length)]
export const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0')
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
