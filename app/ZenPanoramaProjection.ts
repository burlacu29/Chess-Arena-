/** The original world-space garden remains registered to the camera. Its
 * longitude wraps at ±PI and the same three approved sectors repeat. Taking
 * derivatives of atan() after that wrap selected a vastly too coarse mip
 * for one strip of pixels during the orbit. Differentiate the continuous
 * circle analytically instead, with both axes in the texture footprint. */
export const ZEN_GARDEN_REPEAT=3;
export const ZEN_GARDEN_U_SCALE=.94;
export const ZEN_GARDEN_Y_SCALE=.058;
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
export function zenGardenY(hit:ZenHit){return Math.max(.001,Math.min(.999,.79+(hit.y+3.20)*ZEN_GARDEN_Y_SCALE));}
export function zenGardenGradient(hit:ZenHit,delta:ZenHit){
 const scale=ZEN_GARDEN_U_SCALE*ZEN_GARDEN_REPEAT/(2*Math.PI*Math.max(.0001,hit.x*hit.x+hit.z*hit.z));
 const rawY=.79+(hit.y+3.20)*ZEN_GARDEN_Y_SCALE;
 return {u:(-hit.z*delta.x+hit.x*delta.z)*scale,v:rawY>.001&&rawY<.999?delta.y*ZEN_GARDEN_Y_SCALE:0};
}
