import { CylinderGeometry, Group, Matrix4, TorusGeometry, Vector3 } from 'three'
import { arches, bearing, benchS, eastDoor, length, scopes, vestibule, walk, width } from './horizon'
import { band, connector, panel } from './kit'
import { brass, bronze, dark, ivory, limestone, silver, createKit } from './structure'
import { ribs, type Workshop } from './masonry'
import { engravings } from './engravings'
import type { Triplet } from '../receiver/layout'

export function promenade(shop: Workshop) {
  const root = new Group()
  const k = createKit()
  for (const [p,size] of vestibule) k.stone.box(p,size,limestone)
  k.stone.box([13.7,-.2,eastDoor],[4.6,.4,3.45],ivory)
  k.stone.box([13.7,3.29,eastDoor],[4.6,.3,3.62],limestone)
  for (const side of [-1,1]) k.trim.box([13.7,.007,eastDoor+side*1.21],[4.6,.012,.05],brass)
  for (const x of [11.5,12.9,14.3,15.87]) {
    for (const side of [-1,1]) {
      k.stone.box([x,.8,eastDoor+side*1.55],[.23,1.6,.24],ivory)
    }
    for (const [r,w,depth,batch,color] of [[1.43,.26,.23,k.stone,ivory],[1.41,.023,.06,k.glow,'#ffe5bd']] as const)
      band(batch,(t,u,v)=>[x+(v-.5)*depth,1.58+(r+w*u)*Math.sin(t*Math.PI),
        eastDoor+(r+w*u)*Math.cos(t*Math.PI)],32,color)
  }
  const count = 216
  const floor = panel((u,v)=>walk(v*length,(2*u-1)*width(v*length)), 6,count)
  const uv = floor.attributes.uv
  for (let i=0;i<uv.count;i++) uv.setXY(i,.5+(uv.getX(i)-.5)*width(uv.getY(i)*length)/5,1-uv.getY(i))
  shop.floor(root,floor,engravings(shop.low))
  band(k.stone,(t,u,v)=>walk(length*t,(2*u-1)*(width(length*t)+.14),-.018-.56*v),count,limestone)
  band(k.panel,(t,u,v)=>walk(length*t,(2*u-1)*(width(length*t)-.13),-.55-.54*v),count,'#48494b')
  for (const side of [-1,1]) {
    for (const [y,w,h,color,batch] of [
      [-.13,.33,.29,ivory,k.stone], [.15,.08,.039,bronze,k.trim], [.54,.026,.026,silver,k.trim],
      [1.035,.082,.061,'#e0bd86',k.trim],[-.37,.31,.07,bronze,k.trim],
    ] as const) band(batch,(t,u,v)=>walk(length*t,side*(width(length*t)+(u-.5)*w),y+v*h),count,color)
    for (let i=0;i<=80;i++) {
      const s=length*i/80
      const edge=side*width(s)
      const rot: Triplet=[0,bearing(s),0]
      k.trim.box(walk(s,edge,.564),[.053,.99,.047],brass,rot)
      k.trim.box(walk(s,edge,.195),[.102,.183,.091],bronze,rot)
      if (!(i%2)) {
        const l=edge-side*.39
        k.trim.box(walk(s,l,.008),[.28,.015,.11],bronze,rot)
        k.glow.box(walk(s,l,.018),[.21,.01,.075],i%4?'#b8e6ff':'#ffe5b7',rot)
      }
    }
  }
  const placements = arches.map((s,i)=>{
    const scale = [1,1.09,1.09,.97,1.07,1.13,1.04,.99,1.08,1.04,1,.96][i]
    const rot = bearing(s)-Math.PI/2
    k.stone.chamferBox(walk(s,0,-.55),[16.5*scale,.92,1.25],.1,limestone,[0,rot,0])
    for (const side of [-1,1]) {
      connector(k.stone,walk(s,side*2,-1.7),walk(s,side*7.94*scale,-.74),.45,.48,limestone)
      k.trim.box(walk(s,side*6.52*scale,-.05),[3.67*scale,.109,1],bronze,[0,rot,0])
    }
    return new Matrix4().makeRotationY(rot).scale(new Vector3(scale,scale,1)).setPosition(...walk(s))
  })
  ribs(shop,root,placements)
  const rot: Triplet = [0,bearing(benchS),0]
  k.stone.chamferBox(walk(benchS,-2.65,.438),[2.36,.16,.72],.06,ivory,rot)
  k.trim.box(walk(benchS,-2.65,.34),[2.18,.052,.61],bronze,rot)
  k.panel.chamferBox(walk(benchS,-2.65,.536),[2.22,.079,.62],.038,'#795e49',rot)
  for(const d of [-.91,.91]) k.stone.chamferBox(walk(benchS+d,-2.65,.17),[.25,.34,.66],.04,limestone,rot)
  for (const [s,l] of scopes) {
    for (const [h,r,top,d,color,batch] of [
      [.07,.46,.4,.14,limestone,k.stone],[.17,.39,.39,.06,bronze,k.trim],
      [.52,.34,.19,.65,ivory,k.stone],[.86,.27,.27,.07,brass,k.trim],
      [1,.11,.11,.29,bronze,k.trim],[1.14,.16,.13,.06,brass,k.trim],
    ] as const) batch.add(new CylinderGeometry(top,r,d,24),walk(s,l,h),color)
    const [x,,z]=walk(s,l)
    const angle=.46
    const tube = (d:number): Triplet => [x,1.39+d*Math.sin(angle),z-d*Math.cos(angle)]
    k.trim.add(new TorusGeometry(.26,.021,6,36),tube(0),brass,[0,Math.PI/2,0])
    for (const [d,r,h,color] of [[0,.086,.86,'#ca9f61'],[-.49,.053,.17,bronze],[.4,.124,.18,brass],
      [.495,.095,.017,dark],[-.57,.071,.055,brass],[-.3,.094,.051,bronze],[.19,.095,.036,bronze]] as const)
      k.trim.add(new CylinderGeometry(r,r,h,18),tube(d),color,[angle-Math.PI/2,0,0])
  }
  shop.finish(root,k)
  return root
}
