import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { useSurfaceMaterials } from '../../rendering/materials/surfaceLibrary'
import type { Quality } from '../../state/settings'
import diffuse from '../../../assets/materials/street-diff.webp?no-inline'
import small from '../../../assets/materials/street-small.webp?no-inline'
import normalMap from '../../../assets/materials/street-nor_gl.webp?no-inline'
import roughnessMap from '../../../assets/materials/street-rough.webp?no-inline'
import { lights } from './layout'

const detailed = { road: { maps: { map: diffuse, normalMap, roughnessMap }, roughness: 1 } }
const simple = { road: { maps: { map: small }, roughness: 1 } }
const vertexShader = `
uniform mat4 textureMatrix;
varying vec3 world;
varying vec4 reflected;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 reflected=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

const fragmentShader = `
varying vec3 world;
varying vec4 reflected;
uniform sampler2D tDiffuse, asphalt, relief, roughness;
uniform float time;
uniform vec3 lamps[COUNT], power[COUNT];
float hash(vec2 p){
 uvec2 bits=uvec2(ivec2(p));
 uint h=(bits.x*0x9e3779b9u)^(bits.y*0x85ebca6bu);
 h=(h^(h>>16u))*0x7feb352du;
 h=(h^(h>>15u))*0x846ca68bu;
 return float(h^(h>>16u))/4294967296.;
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=world.xz;
 vec3 view=normalize(cameraPosition-world);
 float dist=distance(cameraPosition,world);
 vec2 uv=p*.29+vec2(.17,.4);
 float repair=smoothstep(.0,.018,min(1.2-abs(p.x+.72),1.28-abs(p.y+6.36))+.018*noise(p*19.));
 uv+=vec2(.34,.52)*repair;
 float grain=texture2D(asphalt,uv).r*(1.-.35*repair);
 float grit=texture2D(asphalt,p*1.37).r;
 float basin=noise(p*vec2(1.65,2.2))*.66+noise(p*6.)*.21+noise(p*17.)*.13;
 float gutter=smoothstep(1.4,2.18,abs(p.x));
 float arcade=smoothstep(-79.,-78.,p.y)*(1.-smoothstep(-70.,-69.,p.y))*smoothstep(2.16,2.75,p.x);
 float wet=smoothstep(.535,.693,basin+.13*grain+.045*gutter-.19*arcade);
 float line=1.-smoothstep(.044,.061+fwidth(p.x),abs(abs(p.x)-1.94));
 line*=(smoothstep(-44.,-43.91,p.y)+1.-smoothstep(-49.1,-49.,p.y))*smoothstep(.023,.159,grain+grit*.42+.044*(noise(p*38.)-.5));
 vec3 paint=mix(vec3(.87,.92,1.),vec3(5.7,5.55,5.),line);
 vec3 base=paint*(.33+grain*5.4+grit*1.55)*(1.-.41*wet);
 vec2 n=vec2(grit-.1,grain-.1);
 float rough=.77;
 #ifdef DETAILED
 n=texture2D(relief,uv).rg-.5;
 rough=texture2D(roughness,uv).r;
 #endif
 float gloss=(1.-.75*wet)*rough;
 #ifdef HIGH
 vec2 cell=p*3.;
 float seed=hash(floor(cell));
 vec2 v=fract(cell)-.5;
 float age=fract(time*.78+seed);
 n+=wet*normalize(v+.0001)*.085*(1.-age)*sin(95.*(length(v)-age*.39))*exp(-42.*abs(length(v)-age*.39));
 #endif
 vec3 illumination=vec3(.011,.014,.017);
 vec3 shine=vec3(0.);
 for(int i=0;i<COUNT;i++){
   vec3 l=lamps[i]-world;
   float d2=dot(l,l);if(d2>196.)continue;
   illumination+=power[i]*.086*l.y*inversesqrt(d2)/(1.+d2);
   vec3 halfDir=normalize(normalize(l)+view);
   vec2 delta=halfDir.xz+n*gloss*1.18;
   float spec=1./(1.+dot(delta,delta)*250.);
   shine+=power[i]*spec*spec*5.2/(1.+d2*.22);
 }
 vec3 sky=vec3(.058,.088,.13);
 #ifdef DETAILED
 vec2 st=reflected.xy/reflected.w;
 vec2 jitter=(n+vec2(grit-.11,grain-.11)*.32)*vec2(.075,.192)*gloss;
 sky=texture2D(tDiffuse,clamp(st+jitter,.002,.998)).rgb;
 #ifdef HIGH
 sky=(sky*2.+texture2D(tDiffuse,clamp(st+jitter*.68,.002,.998)).rgb+
      texture2D(tDiffuse,clamp(st+jitter*1.32,.002,.998)).rgb)*.25;
 #endif
 #endif
 float fresnel=.029+.22*pow(1.-view.y,3.);
 vec3 col=base*illumination+shine*.83+sky*(fresnel+.31*wet)*(.15+grain*2.+grit*3.);
 float stone=hash(floor(p*312.));
 col*=1.+(stone-.5)*.27*(1.-wet*.64)*(1.-smoothstep(6.,17.,dist));
 col=mix(col,vec3(.051,.065,.073),1.-exp(-.00043*dist*dist));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
export function WetStreet({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const low = quality === 'low',
    high = quality === 'high'
  const { road } = useSurfaceMaterials(low ? simple : detailed, !low)
  const mesh = useMemo(() => {
    const g = new T.PlaneGeometry(32, 126)
    const shader = {
      uniforms: { color: { value: null }, textureMatrix: { value: new T.Matrix4() }, tDiffuse: { value: null } },
      vertexShader,
      fragmentShader:
        '#define COUNT ' +
        lights.length +
        '\n' +
        (low ? '' : '#define DETAILED\n') +
        (high ? '#define HIGH\n' : '') +
        fragmentShader,
    }
    const obj = low
      ? new T.Mesh(g, new T.ShaderMaterial(shader))
      : new Reflector(g, {
          shader,
          textureWidth: high ? 1024 : 512,
          textureHeight: high ? 576 : 288,
          multisample: 0,
        })
    Object.assign((obj.material as T.ShaderMaterial).uniforms, {
      asphalt: { value: road.map },
      relief: { value: road.normalMap },
      roughness: { value: 'roughnessMap' in road ? road.roughnessMap : null },
      time: { value: 0 },
      lamps: { value: lights.map(([x, y, z]) => new T.Vector3(x, y, z)) },
      power: { value: lights.map(([, , , r, g, b, p]) => new T.Vector3(r * p, g * p, b * p)) },
    })
    obj.rotation.x = -Math.PI / 2
    obj.position.z = -47
    return obj
  }, [road, high, low])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      if (mesh instanceof Reflector) mesh.dispose()
      else mesh.material.dispose()
    },
    [mesh],
  )
  useFrame((_, dt) => {
    if (!reduced) (mesh.material as T.ShaderMaterial).uniforms.time.value += dt
  })
  return <primitive object={mesh} />
}
