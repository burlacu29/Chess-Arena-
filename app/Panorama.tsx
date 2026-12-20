"use client";
import {useLayoutEffect, useMemo, useRef} from "react";
import {useLoader, useThree} from "@react-three/fiber";
import * as THREE from "three";

// Blend the two ends of a single panorama before generating mipmaps and reflections.
export function usePanorama(path:string) {
  const source = useLoader(THREE.TextureLoader,path);
  const scene = useThree(s=>s.scene);
  const [map,env] = useMemo(()=>{
    const image = source.image as HTMLImageElement;
    const overlap = Math.round(image.width*.045);
    const canvas = document.createElement("canvas");
    canvas.width = image.width-overlap;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image,0,0);
    for(let i=0;i<overlap;i++){
      ctx.globalAlpha = .5+.5*Math.cos(Math.PI*i/(overlap-1));
      ctx.drawImage(image,canvas.width+i,0,1,canvas.height,i,0,1,canvas.height);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    const reflection = texture.clone();
    reflection.mapping = THREE.EquirectangularReflectionMapping;
    return [texture,reflection];
  },[source]);
  useLayoutEffect(()=>{
    const previous=scene.environment;
    scene.environment=env;
    return ()=>{scene.environment=previous;map.dispose();env.dispose();};
  },[scene,env,map]);
  return map;
}

export function Panorama({map,angle,zen=false,lowerFade=false,glassSill=-1}:{map:THREE.Texture;angle:number;zen?:boolean;lowerFade?:boolean;glassSill?:number}){
  const uniforms=useMemo(()=>({pan:{value:map},offset:{value:0},garden:{value:zen},fadeLower:{value:lowerFade},sill:{value:glassSill}}),[map,zen,lowerFade,glassSill]);
  const material = useRef<THREE.ShaderMaterial>(null);
  useLayoutEffect(()=>{
    if(material.current) material.current.uniforms.offset.value=(zen ? .53 : .46)-angle/(2*Math.PI);
  },[angle,zen]);
  return <mesh frustumCulled={false} renderOrder={-100} raycast={()=>{}}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={material} depthTest={false} depthWrite={false} uniforms={uniforms}
      vertexShader={`
        varying vec2 uv0;
        void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}
      `}
      fragmentShader={`
        uniform sampler2D pan;
        uniform float offset;
        uniform bool garden,fadeLower;
        uniform float sill;
        varying vec2 uv0;
        void main(){
          float x=uv0.x-.5;
          float u=offset+atan(x*2.7)/6.2831853;
          float v=garden ? .24+.73*uv0.y : -.82+1.69*uv0.y;
          gl_FragColor=texture2D(pan,vec2(u,clamp(v,.001,.999)));
          // Only the visible backdrop: the original map still feeds glass
          // and piece reflections. Do not introduce any floor geometry.
          if(fadeLower){
            float remaining=.025+.975*smoothstep(.66,.775,uv0.y);
            gl_FragColor.rgb=mix(vec3(.002,.006,.014),gl_FragColor.rgb,remaining);
          }
          if(sill>=0.){
            float px=fwidth(uv0.y);
            float d=uv0.y-sill;
            float contact=exp(-pow((d+1.35*px)/(1.65*px),2.));
            float trim=1.-smoothstep(.20*px,.99*px,abs(d));
            gl_FragColor.rgb*=1.-.44*contact;
            gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.20,.30,.40),trim*.69);
          }
          #include <colorspace_fragment>
        }`}/>
  </mesh>;
}
