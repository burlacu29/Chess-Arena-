/** The original world-space garden remains registered to the camera. Its
 * longitude wraps at ±PI and the same three approved sectors repeat. Taking
 * derivatives of atan() after that wrap selected a vastly too coarse mip
 * for one strip of pixels during the orbit. Differentiate the continuous
 * circle analytically instead, with both axes in the texture footprint. */
export const ZEN_GARDEN_REPEAT=3;
export const ZEN_GARDEN_U_SCALE=.94;
export const ZEN_GARDEN_Y_SCALE=.058;
export const ZEN_GARDEN_SEAM=.025;
const LOWER=.12,UPPER=.88,TAIL=.119;
// A hard UV clamp previously repeated the top/bottom row across visible
// parts of the garden in wide/mobile views. Retain the approved central
// projection exactly; use C1 monotone compression only outside it.
export const ZEN_GARDEN_VERTICAL_GLSL=`
       float rawY=.79+(hit.y+3.20)*.058;
       float y=rawY;
       if(rawY>.88){float tail=rawY-.88;y=.88+.119*tail/(.119+tail);}
       else if(rawY<.12){float tail=.12-rawY;y=.12-.119*tail/(.119+tail);}
`;
export const ZEN_GARDEN_GRADIENT_GLSL=`
       vec2 hx=dFdx(hit.xz);
       vec2 hy=dFdy(hit.xz);
       float angularScale=${ZEN_GARDEN_U_SCALE.toFixed(2)}*${ZEN_GARDEN_REPEAT.toFixed(1)}/(6.2831853*max(.0001,dot(hit.xz,hit.xz)));
       vec2 tangent=vec2(-hit.z,hit.x)*angularScale;
       vec2 du=vec2(dot(tangent,hx),dFdx(y));
       vec2 dv=vec2(dot(tangent,hy),dFdy(y));`;
export type ZenHit={x:number;y:number;z:number};
export function zenGardenU(hit:ZenHit){
 const continuous=.533+ZEN_GARDEN_REPEAT*Math.atan2(hit.x,-hit.z)/(2*Math.PI);
 return ZEN_GARDEN_U_SCALE*(continuous-Math.floor(continuous));
}
export function zenGardenY(hit:ZenHit){
 const raw=.79+(hit.y+3.20)*ZEN_GARDEN_Y_SCALE;
 if(raw>UPPER){const tail=raw-UPPER;return UPPER+TAIL*tail/(TAIL+tail);}
 if(raw<LOWER){const tail=LOWER-raw;return LOWER-TAIL*tail/(TAIL+tail);}
 return raw;
}
export function zenGardenGradient(hit:ZenHit,delta:ZenHit){
 const scale=ZEN_GARDEN_U_SCALE*ZEN_GARDEN_REPEAT/(2*Math.PI*Math.max(.0001,hit.x*hit.x+hit.z*hit.z));
 const rawY=.79+(hit.y+3.20)*ZEN_GARDEN_Y_SCALE;
 const outside=Math.max(0,rawY-UPPER,LOWER-rawY);
 return {u:(-hit.z*delta.x+hit.x*delta.z)*scale,v:delta.y*ZEN_GARDEN_Y_SCALE*(TAIL/(TAIL+outside))**2};
}
