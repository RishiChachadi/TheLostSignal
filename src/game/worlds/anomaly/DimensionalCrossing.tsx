import { railway } from './stationLayout'
import { endZ } from './span'
import { Lattice, Dust } from './Lattice'
import { wetRail, simpleWetRail } from './railWet'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useEffect } from 'react'
import * as T from 'three'
import { makeSpan } from './causeway'
import type { Quality } from '../../state/settings'
import type { Player } from '../../core/player'

export const cosmos = `
uniform float amount;
varying vec3 v;
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float mist(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 d=normalize(v);
 float h=smoothstep(-.04,.61,d.y);
 float cloud=sin(d.z*31.+sin(d.x*22.))*sin(d.y*25.+d.x*7.);
 vec3 city=mix(vec3(.33,.386,.44),vec3(.062,.107,.18),h)+.012*cloud;
 if(amount==0.){gl_FragColor=vec4(city,1.);return;}
 vec2 uv=vec2(atan(d.x,d.y),asin(d.z));
 vec2 p=uv*vec2(2.,4.)+3.;
 float n=mist(p)*.48+mist(2.04*p)*.29+mist(4.7*p)*.15+mist(11.*p)*.08;
 float belt=exp(-6.*abs(d.z-.35*d.x+(n-.52)*.84));
 vec3 c=vec3(.02,.037,.078)+vec3(.052,.056,.114)*n;
 c+=mix(vec3(.045,.29,.24),vec3(.36,.178,.419),mist(p*1.6))*n*belt*1.65;
 for(int i=1;i<=3;i++){
 vec2 s=uv*(92.+float(i)*131.);
 vec2 f=fract(s)-.5;float star=hash(floor(s));
 c+=vec3(.88,.865,.95)*smoothstep(.91,1.,star)*exp(-45.*dot(f,f));
 }
 float r=length(d-normalize(vec3(-.102,1.,-.025)));
 c+=vec3(1.,.52,.26)*(.092/(.058+r))*exp(-3.7*r)*(.62+n);
 c+=vec3(1.,.78,.48)*exp(-21.*r);
 gl_FragColor=vec4(mix(city,c,amount),1.);
}`
// Static etching on the shut diaphragm. No destination view or offscreen pass.
function Dial() {
  return (
    <mesh position={railway.point(0.35, 3.18, endZ + 0.655)} quaternion={railway.rotation(endZ)}>
      <circleGeometry args={[1.84, 96]} />
      <shaderMaterial
        vertexShader={`varying vec2 p;
 void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 p;
 void main(){
 float r=length(p),a=atan(p.y,p.x);
 float rim=abs(r-.811-.004*sin(7.*a));
 float width=max(.003,fwidth(r));
 float heat=.015/(.009+rim)*smoothstep(.726,.811,r);
 float ticks=smoothstep(.91,.99,cos(a*120.))*smoothstep(.925,.93,r)*(1.-smoothstep(.966,.971,r));
 vec3 color=vec3(.014,.018,.052)+vec3(1.,.68,.33)*(heat+.4*ticks+.64*exp(-rim/width));
 color+=vec3(.39,.22,.53)*exp(-10.*rim);
 color+=vec3(1.,.79,.55)*(.0025/(.002+abs(p.y)))*exp(-1.3*abs(p.x));
 gl_FragColor=vec4(color,1.);
 }`}
      />
    </mesh>
  )
}
type Props = {
  reduced: boolean
  player: Pick<Player, 'x' | 'z'>
  quality: Quality
  halo: T.Texture
  stone: T.Texture | null
  wood: T.Texture | null
}
export function Crossing({ reduced, player, quality, halo, stone, wood }: Props) {
  const group = useRef<T.Group>(null)
  const { batches, halos } = useMemo(() => makeSpan(quality), [quality])
  useEffect(() => () => batches.forEach((b) => b.geometry.dispose()), [batches])
  useFrame(() => (group.current!.visible = player.z < -151))
  return (
    <group ref={group}>
      <Dial />
      <Lattice quality={quality} />
      <Dust quality={quality} reduced={reduced} />
      {batches.map(({ geometry, finish }) => (
        <mesh key={geometry.uuid} geometry={geometry}>
          <meshBasicMaterial
            {...(geometry.hasAttribute('chart')
              ? { onBeforeCompile: quality === 'low' ? simpleWetRail : wetRail }
              : {})}
            vertexColors
            map={finish === 'wood' ? wood : finish === 'metal' || finish === 'stone' ? stone : null}
            transparent={finish === 'shade'}
            opacity={finish === 'shade' ? 0.44 : 1}
            depthWrite={finish !== 'shade'}
          />
        </mesh>
      ))}
      {halos
        .filter((_, i) => quality !== 'low' || i % 2 === 0)
        .map(({ pos, size, color }, i) => (
          <sprite key={i} position={pos} scale={[size, size, 1]}>
            <spriteMaterial
              map={halo}
              color={color}
              transparent
              depthWrite={false}
              blending={T.AdditiveBlending}
            />
          </sprite>
        ))}
    </group>
  )
}
