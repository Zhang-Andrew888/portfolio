import { Color, Matrix3, MeshStandardMaterial, ShaderMaterial, Vector3, DoubleSide } from 'three';
import { COAT_PATTERNS, type MochiCoat } from './coats';
import { HEAD_PIVOT } from './shape';

/** Mochi is lit for a bright studio; this much of its own color keeps white fur white on the dim floor. */
const FILL = 0.3;

function addFill(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*float(${FILL});`,
  );
}

/** Matte, unmapped tones: Mochi's colors are authored for display as they are. */
export function matte(color: number | string, roughness = 0.78): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color, roughness });
  material.toneMapped = false;
  material.onBeforeCompile = addFill;
  material.customProgramCacheKey = () => 'mochi-matte';
  return material;
}

/** The live values the fur shader reads: the coat, and the motion that deforms the skin. */
export function furUniforms() {
  return {
    pattern: { value: 0 },
    baseColorFur: { value: new Color() },
    accentFur: { value: new Color() },
    pawOffset: { value: Array.from({ length: 4 }, () => new Vector3()) },
    jaw: { value: new Vector3() },
    pivot: { value: new Vector3(...HEAD_PIVOT) },
    turn: { value: new Matrix3() },
  };
}

export type FurUniforms = ReturnType<typeof furUniforms>;

export function dyeFur(uniforms: FurUniforms, coat: MochiCoat): void {
  uniforms.pattern.value = COAT_PATTERNS[coat.pattern];
  uniforms.baseColorFur.value.set(coat.base);
  uniforms.accentFur.value.set(coat.accent ?? coat.base);
}

// Use a smooth bending zone across the shoulders. Transform the normals
// with the same deformation so light stays continuous during head tilts.
const BEND_NORMALS = `#include <beginnormal_vertex>
 vec3 axis=vec3(0.,.76,.83);
 float t=clamp((dot(position,axis)-1.02)/1.08,0.,1.);
 float amount=t*t*(3.-2.*t);
 mat3 delta=turn-mat3(1.);
 vec3 shift=delta*(position-pivot);
 mat3 jac=mat3(1.)+amount*delta+outerProduct(shift,axis*(6.*t*(1.-t)/1.08));
 objectNormal=transpose(inverse(jac))*objectNormal;`;

const BEND_SKIN = `#include <begin_vertex>
 localP=rootPosition;
 transformed+=amount*shift;
 int pawIndex=(rootPosition.x>0.?2:0)+(rootPosition.z<0.?1:0);
 vec2 center=vec2(rootPosition.z<0.?.548:.514,rootPosition.z<0.?-1.074:.77);
 float radius=length(vec2(abs(rootPosition.x),rootPosition.z)-center);
 float influence=(1.-smoothstep(.17,.63,rootPosition.y))*(1.-smoothstep(.183,.45,radius));
 transformed+=pawOffset[pawIndex]*influence;
 vec3 rel=rootPosition-pivot;
 float chin=(1.-smoothstep(-.457,-.345,rel.y))*smoothstep(.2,.76,rel.z)*(1.-smoothstep(.08,.55,abs(rel.x)));
 float cheekFlex=exp(-dot((rel-vec3(0.,-.39,.72))*vec3(1.4,5.,3.),(rel-vec3(0.,-.39,.72))*vec3(1.4,5.,3.)));
 transformed+=turn*(jaw*chin+vec3(-rel.x*jaw.y*.98,0.,0.)*cheekFlex);`;

// Patches are painted in local coordinates so the edges flow around the cheeks.
const MARKINGS = `#include <color_fragment>
 float x=abs(localP.x),y=localP.y,z=localP.z;
 float rump=-z-.559-.1*(y-1.)-.025*sin(6.*y);
 y-=1.511;
 z-=.986;
 float stripe=.222+.066*exp(-pow(abs((y+.33)/.25),2.))+.022*y;
 float a=x-stripe,b=y+.61-.104*x*x,c=z+.29+.225*y;
 float r=.46;
 float h=max(r-abs(a-b),0.)/r;
 float d=min(a,b)-r*h*h*.25;
 r=.47;
 h=max(r-abs(c-d),0.)/r;
 float edge=max(rump,min(c,d)-r*h*h*.25);
 float w=max(.004,fwidth(edge));
 vec3 coatColor=baseColorFur;
 if(pattern==0){
  coatColor=mix(accentFur,baseColorFur,smoothstep(-w,w,edge));
 }else if(pattern==1){
  // Alternating black, red and white patches run around the flanks.
  float side=localP.x+.08*sin(localP.z*5.+y*3.)+.045*sin(y*8.);
  float split=smoothstep(-.012,.012,side);
  float band=localP.z+.48+.18*side+.12*sin(3.*y+side);
  float blaze=min(c,d)-r*h*h*.25+.029*sin(6.*y+localP.x*4.)+.018*sin(7.*z);
  vec3 rear=mix(accentFur,baseColorFur,split);
  vec3 middle=mix(vec3(1.),accentFur,split);
  vec3 mask=mix(baseColorFur,accentFur,split);
  float collar=localP.z-.245-.08*sin(4.*y+side);
  vec3 flank=mix(rear,middle,smoothstep(-.014,.014,band));
  coatColor=mix(flank,vec3(1.),smoothstep(-.014,.014,collar));
  coatColor=mix(coatColor,mask,smoothstep(-.012,.012,blaze));
 }else if(pattern==2){
  // Short, fine light tips over a darker base, with a lighter belly.
  vec3 grain=localP*vec3(91.,98.,45.);
  grain.y+=sin(localP.z*3.)*10.;
  vec3 cell=floor(grain);
  float tip=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
  float tick=mix(.155,.49*pow(tip,2.3),1.-.9*smoothstep(1.25,4.2,length(fwidth(grain))));
  float bellyMark=1.-smoothstep(.3,.54,localP.y+.14*x);
  coatColor=mix(baseColorFur,accentFur,mix(tick,.83,bellyMark));
 }
 diffuseColor.rgb*=coatColor;`;

export function furMaterial(uniforms: FurUniforms): MeshStandardMaterial {
  const material = matte(0xffffff, 0.91);
  material.vertexColors = true;
  material.customProgramCacheKey = () => 'mochi-fur';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'attribute vec3 rootPosition; varying vec3 localP; uniform vec3 pawOffset[4]; uniform vec3 jaw,pivot; uniform mat3 turn;\n' +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', BEND_NORMALS)
        .replace('#include <begin_vertex>', BEND_SKIN);
    addFill(shader);
    shader.fragmentShader =
      'varying vec3 localP; uniform vec3 baseColorFur,accentFur; uniform int pattern;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', MARKINGS);
  };
  return material;
}

/**
 * Glossy cornea over a deep brown iris. Reflections track the surface normal in camera space.
 * `closed` runs from 0 (open) to 1 (shut).
 */
export function eyeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { closed: { value: 0 } },
    vertexShader: `
   varying vec3 n,p;
   void main(){
    n=normalMatrix*normal;
    p=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   uniform float closed;
   varying vec3 n,p;
   void main(){
    float span=sqrt(max(0.,1.-p.x*p.x));
    float seam=-.21*span*span;
    float upper=mix(span,seam,closed);
    float lower=mix(-span,seam,closed);
    if(p.y>upper||p.y<lower||p.z<-.16) discard;
    vec3 N=normalize(n);
    vec3 R=reflect(vec3(0.,0.,-1.),N);
    float r=mix(length(p.xy*vec2(1.,1.05)),length(N.xy)*1.14,.55);
    float angle=atan(p.y,p.x);
    float fiber=.93+.09*sin(83.*angle+5.*r)+.06*sin(121.*angle);
    vec3 iris=vec3(.073,.028,.012)*fiber*(.69-.43*p.y);
    vec3 eye=mix(vec3(.003,.0025,.004),iris,smoothstep(.679,.779,r));
    eye=mix(eye,vec3(.009,.005,.006),smoothstep(.86,1.,r));
    eye*=smoothstep(0.,.26,upper-p.y)*.64+.36;
    float fresnel=pow(1.-clamp(N.z,0.,1.),3.);
    eye+=vec3(.029,.036,.053)*smoothstep(.02,.78,R.y)*(.62+.38*N.z);
    eye+=vec3(.084,.095,.11)*fresnel;
    vec2 offset=(R.xy-vec2(-.43,.53))*vec2(.89,1.18);
    float l=length(offset);
    float front=smoothstep(.04,.49,R.z);
    eye+=front*vec3(1.,.98,.94)*(.94*(1.-smoothstep(.152,.264,l))+.24*exp(-16.*l*l));
    eye+=front*vec3(.84,.91,1.)*.78*(1.-smoothstep(.04,.109,length(R.xy-vec2(.38,.42))));
    eye+=vec3(.009,.011,.015)*exp(-95.*pow(abs(R.y+.62),2.))*front;
    gl_FragColor=vec4(eye,1.);
    #include <colorspace_fragment>
   }`,
  });
}

/** Camera-facing ribbons at least .85px wide, so whiskers survive at any size. */
export function whiskerMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { pixelsPerUnit: { value: 1 }, unit: { value: 1 } },
    vertexShader: `
 attribute vec3 tangentDir;
 attribute vec3 profile;
 uniform float pixelsPerUnit,unit;
 varying vec3 ribbon;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec2 t=(modelViewMatrix*vec4(tangentDir,0.)).xy;
  vec2 across=vec2(-t.y,t.x)/max(length(t),.0001);
  float radius=mix(.0047,.00065,profile.y)*unit;
  float halfWidth=max(radius, .85/pixelsPerUnit);
  p.xy+=across*profile.x*halfWidth;
  ribbon=vec3(profile.x,profile.y,profile.z*radius/halfWidth);
  gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 ribbon;
 void main(){
  float coverage=1.-smoothstep(.22,1.,abs(ribbon.x));
  float alpha=coverage*abs(ribbon.z)*(1.-smoothstep(.81,1.,ribbon.y));
  vec3 shade=ribbon.z>0.?vec3(.985,.917,.806):vec3(.09,.057,.042);
  gl_FragColor=vec4(shade,alpha);
  #include <colorspace_fragment>
 }`,
  });
}
