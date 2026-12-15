import { railway } from './stationLayout'
import type { Player } from '../../core/player'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, ShaderMaterial, Vector3, Frustum, Matrix4, Sphere } from 'three'
import { makeRoom } from './rooms'
import type { Quality } from '../../state/settings'
import { clearApproach, echoes, panes, type Pane } from './glimpses'

// Sky directions follow the actual view (including the reflected camera).
const sky = `
varying vec3 direction;
uniform float time;
uniform bool night;
uniform float horizonTilt;
float hash(vec2 p){return fract(sin(dot(p,vec2(45.12,78.4)))*4192.34);}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
void main(){
 vec3 ray=normalize(direction);
 vec2 uv=vec2(atan(ray.x,-ray.z),asin(ray.y));
 vec3 c;
 if(night){
   vec2 p=uv+vec2(.0015*time,0.);
   float w=exp(-7.*abs(p.y-.27-.41*p.x))*noise(p*6.)*noise(p*14.);
   c=vec3(.022,.034,.095)+vec3(.54,.32,.56)*w;
   for(int i=1;i<=3;i++){
     vec2 cell=p*(31.+float(i)*19.);
     float a=hash(floor(cell));
     float star=smoothstep(.94,1.,a)*exp(-110.*dot(fract(cell)-.5,fract(cell)-.5));
     c+=vec3(.9,.82,.69)*star*(.8+.18*sin(time*.34+a*79.));
   }
 }else{
   float y=uv.y-horizonTilt;
   float haze=exp(-17.*abs(y));
   vec3 horizon=vec3(.74,.80,.80);
   if(y>0.){
     c=mix(horizon,vec3(.27,.52,.71),smoothstep(0.,.42,y));
     vec2 clouds=vec2(uv.x*5.-time*.007,y*13.);
     float cloud=noise(clouds)*.74+noise(clouds*2.4)*.26;
     c=mix(c,vec3(.93,.91,.85),smoothstep(.52,.82,cloud)*(1.-haze));
   }else{
     vec2 sea=ray.xz*1.64/max(.004,-y);
     float swell=sin(sea.y*.76+sin(sea.x*.68)*1.1-time*.62);
     float broken=sin(sea.y*2.7+sea.x*1.4+time*.42);
     float ripple=(.74*swell+.26*broken)*(1.-smoothstep(.65,1.32,fwidth(sea.y)));
     c=mix(vec3(.085,.29,.36),vec3(.26,.43,.48),ripple*.44+.46);
     c=mix(c,horizon,haze*.86);
     c+=.077*smoothstep(.39,.91,ripple)*vec3(.85,.94,1.);
   }
 }
 gl_FragColor=vec4(c,1.);
}`
const vertex = `varying vec3 direction;
void main(){
 vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 direction=position-eye;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

export function windowRate(distance: number, quality: Quality, reduced: boolean) {
  if (reduced || distance > 16) return 0
  if (distance > 9) return 6
  return quality === 'low' ? 12 : quality === 'standard' ? 24 : 48
}
type Props = { quality: Quality; reduced: boolean; player: Pick<Player, 'x' | 'z'> }
function Glimpse({ pane: p, quality, reduced, player, echo }: Props & { pane: Pane; echo: Pane }) {
  const group = useRef<Group>(null),
    arm = useRef<Mesh>(null),
    horizon = useRef<ShaderMaterial>(null)
  const room = useMemo(() => makeRoom(p.kind, quality === 'low'), [p, quality])
  const night = p.kind === 'space',
    y = p.sill + p.h / 2
  const uniforms = useMemo(() => ({ time: { value: 0 }, night: { value: night }, horizonTilt: { value: .445 } }), [night])
  const elapsed = useRef(0),
    last = useRef(0)
  const bounds = useMemo(() => new Sphere(new Vector3(p.x, p.base + y, p.z), Math.hypot(p.w, p.h) / 2), [p, y])
  const outer = useRef<Group>(null)
  const other = useMemo(
    () => new Sphere(railway.point(echo.x, echo.base + y, echo.z), bounds.radius),
    [echo, bounds, y],
  )
  const reflected = useMemo(() => {
    const b = bounds.clone()
    b.center.y *= -1
    return b
  }, [bounds])
  const view = useMemo(() => new Frustum(), [])
  const projection = useMemo(() => new Matrix4(), [])
  useEffect(() => () => room.dispose(), [room])
  useFrame(({ camera }, dt) => {
    const far = player.z < -174
    if (horizon.current) horizon.current.uniforms.horizonTilt.value = far ? .045 : .445
    const active = far ? echo : p
    const volume = far ? other : bounds
    const d = volume.center.distanceTo(camera.position)
    outer.current!.visible = d < 34
    if (d >= 34) return
    if (far) railway.point(echo.x, echo.base, echo.z, outer.current!.position)
    else outer.current!.position.set(p.x, p.base, p.z)
    outer.current!.rotation.set(far ? railway.angle(echo.z) : 0, (-Math.sign(active.x) * Math.PI) / 2, 0, 'XYZ')
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const visible =
      d < 26 &&
      (far || clearApproach(p, camera.position.x, camera.position.z)) &&
      (active.x - camera.position.x) * Math.sign(active.x) > 0 &&
      (view.intersectsSphere(volume) || (!far && view.intersectsSphere(reflected)))
    group.current!.visible = visible
    const rate = windowRate(d, quality, reduced)
    if (!visible || !rate) return
    elapsed.current += Math.min(dt, 0.1)
    if (elapsed.current - last.current < 1 / rate) return
    const t = (last.current = elapsed.current)
    if (arm.current && room.motion) {
      if (p.kind === 'records') arm.current.rotation.z = 0.105 * Math.sin(t * 1.37)
      else arm.current.position.x = 0.19 * Math.sin(t * 0.59)
    }
    if (horizon.current) horizon.current.uniforms.time.value = t
  })
  return (
    <group ref={outer}>
      <group ref={group}>
        <mesh geometry={room.body}>
          <meshBasicMaterial vertexColors />
        </mesh>
        {room.motion && (
          <mesh ref={arm} geometry={room.motion.moving} position={room.motion.pivot}>
            <meshBasicMaterial vertexColors />
          </mesh>
        )}
        {(night || p.kind === 'sea') && (
          <mesh position={[0, night ? 1.43 : y + .22, night ? -2.97 : -.77]}>
            <planeGeometry args={night ? [2.44, 2.69] : [2.93, 2.02]} />
            <shaderMaterial ref={horizon} uniforms={uniforms} vertexShader={vertex} fragmentShader={sky} />
          </mesh>
        )}
      </group>
      <mesh position={[0, y, 0.008]}>
        <planeGeometry args={[p.w, p.h]} />
        <meshBasicMaterial color="#aec8d5" transparent opacity={0.052} depthWrite={false} />
      </mesh>
    </group>
  )
}
export function Windows({ quality, reduced, player }: Props) {
  const group = useRef<Group>(null)
  const override = import.meta.env.DEV ? new URLSearchParams(location.search).get('windows') : null
  const budget = override === 'low' || override === 'standard' || override === 'high' ? override : quality
  useEffect(() => {
    if (!import.meta.env.DEV) return
    Object.assign(window, { streetWindows: group.current })
    return () => {
      Reflect.deleteProperty(window, 'streetWindows')
    }
  }, [])
  return (
    <group ref={group}>
      {panes.map((p, i) => (
        <Glimpse player={player} echo={echoes[i]} key={p.kind} pane={p} reduced={reduced} quality={budget} />
      ))}
    </group>
  )
}
