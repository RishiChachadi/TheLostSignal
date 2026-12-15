import type { WebGLProgramParametersWithUniforms } from 'three'
import { railway } from './stationLayout'

// Analytic highlights from the two shelter rows and the lamps on the open bend.
// Use local derivatives for the surface mask and the physical world ray for grazing incidence.
export function wetRail(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader =
    'attribute vec3 chart; varying vec3 coord;varying vec3 ray;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 coord=chart;ray=cameraPosition-position;
 `,
    )
  shader.fragmentShader =
    `
 varying vec3 coord;
 varying vec3 ray;
 float fleck(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
 }
 float puddle(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(fleck(i),fleck(i+vec2(1,0)),f.x),mix(fleck(i+vec2(0,1)),fleck(i+1.),f.x),f.y);
 }
 ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 norm=normalize(cross(dFdx(coord),dFdy(coord)));
 if(coord.y<.06&&coord.y> -1.21&&norm.y>.58&&coord.z< -111.95){
 float angle=clamp((${railway.start.toFixed(2)}-coord.z)/${railway.radius.toFixed(2)},0.,1.57079633);
 ${railway.turns.map((t) => 'angle-=clamp((' + t.start.toFixed(2) + '-coord.z)/' + t.radius.toFixed(2) + ',0.,1.57079633);').join('\n')}
 float cs=cos(angle),sn=sin(angle);
 vec3 view=normalize(vec3(ray.x,cs*ray.y+sn*ray.z,cs*ray.z-sn*ray.y));
 vec2 p=coord.xz;
 bool span=p.y< -212.;
 float grain=fleck(floor(p*183.));
 float pool=puddle(p*vec2(1.6,2.2))+.31*puddle(p*5.1)+grain*.123;
 float shelter=1.-smoothstep(.51,1.24,abs(coord.x-2.63));
 float roof=span?smoothstep(-259.,-255.,p.y)*(1.-smoothstep(-226.,-223.,p.y))
                :smoothstep(-151.,-147.,p.y)*(1.-smoothstep(-116.,-113.,p.y));
 float wet=smoothstep(.60,.94,pool-.19*roof*shelter);
 bool rail=coord.y<-.7;
 bool steel=coord.y>-.83&&rail;
 float edge=pow(clamp(1.-abs(view.y),0.,1.),3.);
 float splash=0.;
 bool covered=span?(p.y> -259.&&p.y< -223.):(p.y> -151.&&p.y< -114.8);
 float stepZ=covered?5.6:8.;
 float first=span?(covered?-227.:-215.):(covered?-118.8:-154.);
 float mirrorZ=p.y-view.z*(3.2-coord.y)/max(.08,abs(view.y));
 float nearest=clamp(floor((first-mirrorZ)/stepZ+.5),0.,covered?5.:(span?35.:7.));
 for(int j=0;j<3;j++){
 float x=covered?(j==0?1.14:j==1?3.86:-10.9):(j==0?-1.47:j==1?3.68:-10.56);
 if(span&&!covered&&j>0)break;
 if(span&&!covered)x=-1.;
 float z=first-nearest*stepZ;
 vec3 l=vec3(x,3.2,z)-coord;
 vec3 halfV=normalize(normalize(l)+view);
 vec2 slope=halfV.xz+(grain-.5)*.061;
 splash+=exp(-dot(slope,slope)*mix(240.,780.,wet))/(1.+.006*dot(l,l));
 }
 if(rail)outgoingLight+=vec3(.039,.033,.029)*(.45+grain);
 if(steel)outgoingLight+=vec3(.34,.41,.49)*(.37+edge);
 outgoingLight*=.86-.31*wet+.24*grain;
 outgoingLight+=(.013+edge*.175)*vec3(.37,.53,.71)*(.21+wet);
 outgoingLight+=vec3(.97,.88,.68)*splash*(.061+wet*.85)*(.62+.38*grain);
 }
 #include <opaque_fragment>
 `,
    )
}

// Low keeps one analytic lamp sample per wet fragment.
export function simpleWetRail(shader: WebGLProgramParametersWithUniforms) {
  wetRail(shader)
  shader.fragmentShader = shader.fragmentShader.replace('for(int j=0;j<3;j++)', 'for(int j=0;j<1;j++)')
}
