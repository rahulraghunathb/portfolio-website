/* GLSL for the dust, its threads, the monitor, the haze and the final picture.
   Every form is placed straight into camera space, so two forms with entirely
   different cameras can still trade dust with each other. */

import { DUSK } from './shapes.js'

const head = `#version 300 es
precision highp float;
precision highp int;
`

const space = `
uniform vec4 lens;    // focal length x and y, near, far
uniform vec2 pixels;  // drawing size
uniform vec4 groups[36];
vec4 project(vec3 v, vec2 shift){
  float w=-v.z;
  return vec4(v.xy*lens.xy+shift*w, (w*(lens.w+lens.z)-2.*lens.w*lens.z)/(lens.w-lens.z), w);
}
vec3 pose(vec3 p, int g){
  g*=3; vec4 v=vec4(p,1.);
  return vec3(dot(groups[g],v),dot(groups[g+1],v),dot(groups[g+2],v));
}
vec3 flow(vec3 p){
  return vec3(sin(p.y*1.7+p.z*1.3)+cos(p.z*2.3-p.y*.7),
              sin(p.z*1.9+p.x*1.1)+cos(p.x*2.1-p.z*.9),
              sin(p.x*1.6+p.y*1.4)+cos(p.y*2.2-p.x*.8));
}
vec3 chance(int i){
  uvec3 v=uvec3(uint(i),uint(i)*7u+3u,19u)*1664525u+1013904223u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  return vec3(v)/4294967295.;
}
`

/* A dot is a small quad. It stretches along its path on screen while it moves,
   and widens and fades when it leaves the plane of focus. */
const spread = `
uniform vec4 look;     // focus distance, aperture, dot size, gain
uniform float shutter, least;
layout(location=0) in vec2 corner;
out vec3 at;           // offset in pixels and radius
flat out float trail;
flat out vec4 ink;
void stretch(vec4 c, vec2 s, vec2 d, float r, vec4 colour){
  float l=length(d), most=pixels.y*.2;
  if(l>most){ d*=most/l; l=most; }
  float blur=abs(1./c.w-1./look.x)*look.y*pixels.y;
  float full=max(sqrt(r*r+blur*blur),least);
  float gain=r*r/(full*full)*full/(full+l*.42);
  vec2 along=l>.35?d/l:vec2(1.,0.);
  if(l<=.35) l=0.;
  vec2 o=corner*vec2(full+l*.5,full);
  vec2 off=along*o.x+vec2(-along.y,along.x)*o.y;
  gl_Position=vec4((s-d/pixels+off*2./pixels)*c.w,c.zw);
  at=vec3(o,full);
  trail=l*.5;
  ink=vec4(colour.rgb*colour.a*gain*look.w,full/least);
}
void drop(){ gl_Position=vec4(2.,2.,2.,1.); at=vec3(0.); trail=0.; ink=vec4(0.); }
`

export const dustVertex =
  head +
  space +
  spread +
  `
layout(location=1) in vec4 aPlace;
layout(location=2) in vec3 aFace;
layout(location=3) in vec4 aTint;
layout(location=4) in vec4 aTag;    // group, solid, loose, kind
layout(location=5) in vec4 bPlace;
layout(location=6) in vec3 bFace;
layout(location=7) in vec4 bTint;
layout(location=8) in vec4 bTag;
layout(location=9) in vec4 sPlace;
uniform mat4 viewA[2], viewB[2], viewS[2];  // this frame and the one before
uniform vec4 shift;
uniform vec2 morph, clock;
uniform vec4 pointer;   // position, strength, screen ratio
uniform vec4 state;     // rise A, rise B, pulse, wander
uniform vec3 veil;      // dust nearer than this is blown aside, and how much more so on the left
uniform float cover;
uniform vec4 lamp;      // a light inside the scene, in camera space, and its strength
uniform vec3 lampTint;
#ifdef SHEEN
uniform sampler2D ground;
uniform float wide;     // radius of the soft dots
#endif
#ifdef MASK
uniform vec2 fore;      // in front of this line a form has no gaps at all; 1 leaves out the rest of it
#endif

vec3 live(vec3 p, vec4 tag, vec3 h, float t, float rise){
  float kind=tag.w*255.;
  if(kind>4.5&&kind<5.5){ p.y=mix(-.42,p.y,smoothstep(0.,1.,rise*1.5-(p.x+1.72)/3.44*.5)); }
  else if(kind>2.5&&kind<3.5){
    float a=-t*.08/(.4+dot(p.xz,p.xz)*.4), c=cos(a), s=sin(a);
    p.xz=mat2(c,s,-s,c)*p.xz;
  } else if(kind>1.5&&kind<2.5){
    float age=fract(h.x+t*.15);
    p+=vec3(sin(age*7.+h.y*5.+t*.5)*.07*age,age*.7,cos(age*6.+h.z*5.)*.05*age);
  }
  return p+flow(p*1.2+vec3(h.z*2.,t*.23,0.))*tag.z*.085;
}
float phase(float m, float lead){ return clamp(m*1.5-.5*lead,0.,1.); }
vec3 fly(float e, vec3 a, vec3 s, vec3 b){
  float away=smoothstep(0.,.6,e), home=smoothstep(.36,1.,e);
  return mix(mix(a,s,away),b,home);
}
vec3 spin(vec3 v, vec3 n, float a){
  float c=cos(a), s=sin(a);
  return v*c+cross(n,v)*s+n*dot(n,v)*(1.-c);
}
// Off a flat picture, around the middle of the next form, and in turns to a place in it.
vec3 wind(vec3 a, vec3 b, mat4 eye, vec2 slide, float e, float turn, vec3 gust){
  a.xy+=slide*a.z/lens.xy;
  vec3 mid=eye[3].xyz, n=normalize(mat3(eye)*vec3(0.,1.,0.));
  float u=e*e*(3.-2.*e);
  return mid+(1.-u)*spin(a-mid,n,turn*u)+u*spin(b-mid,n,turn*(u-1.))+gust*sin(3.1416*pow(e,.75));
}
void main(){
  vec3 h=chance(gl_InstanceID);
  int gA=int(aTag.x*255.+.5), gB=int(bTag.x*255.+.5)+6;
  vec3 b0=bPlace.xyz*4.;
  vec3 b=pose(live(b0,bTag,h,clock.x,state.y),gB);
  vec3 now=(viewB[0]*vec4(b,1.)).xyz, was=(viewB[1]*vec4(b,1.)).xyz;
  float e=1., size=bPlace.w*8., kind=bTag.w*255.;
  vec3 rest=b0;
  vec4 tint=bTint;
  vec3 face=mat3(viewB[0])*(bFace*mat3(groups[gB*3].xyz,groups[gB*3+1].xyz,groups[gB*3+2].xyz));
  float solid=bTag.y;
  if((morph.x<1.||morph.y<1.)&&aTag.w*255.>5.5){
    // Out of the section above. A dot sets off when the change gets to it; before that, the page shows it.
    vec3 a0=aPlace.xyz*4.;
    // Some hurry and some take their time, so the words are drawn out into a stream.
    float start=aFace.x+aFace.y/127.+(h.x-.5)*.03, takes=mix(.56,.28,clamp(start/.72,0.,1.))*(.6+.4*h.z);
    e=clamp((morph.x-start)/takes,0.,1.);
    if(e<=0.){ drop(); return; }
    float turn=1.3+1.7*exp(-dot(b0,b0)*.9)+.5*h.y;
    vec3 gust=flow(a0*1.6+h*.7+vec3(0.,clock.x*.3,0.))*(.1+.5*h.z*h.z);
    now=wind((viewA[0]*vec4(a0,1.)).xyz,now,viewB[0],shift.xy,e,turn,gust);
    was=wind((viewA[1]*vec4(a0,1.)).xyz,was,viewB[1],shift.zw,clamp((morph.y-start)/takes,0.,1.),turn,gust);
    float late=smoothstep(.35,.95,e);
    size=mix(aPlace.w*8.,size,late);
    tint=mix(aTint,bTint,smoothstep(.1,.7,e));
    // So many at once would glare. Until they spread, most of them go dim and a few sparkle.
    float spark=pow(fract(h.y*17.3+h.z*5.7),12.)+mix(.045,.36,smoothstep(.12,.5,e));
    tint.a*=smoothstep(0.,.05,e)*mix(1.,spark,smoothstep(0.,.11,e)*(1.-smoothstep(.6,1.,e)));
  } else if(morph.x<1.||morph.y<1.){
    vec3 a0=aPlace.xyz*4.;
    vec3 a=pose(live(a0,aTag,h,clock.x,state.x),gA);
    vec3 s=sPlace.xyz*4.;
    s+=flow(s*.7+vec3(0.,clock.x*.5,h.x))*.16;
    float lead=clamp(h.x*.5+.5*(.5+.5*sin(a0.x*1.9+a0.y*1.3+b0.x)),0.,1.);
    e=phase(morph.x,lead);
    float e0=phase(morph.y,lead);
    vec3 aNow=(viewA[0]*vec4(a,1.)).xyz, aWas=(viewA[1]*vec4(a,1.)).xyz;
    vec3 sNow=(viewS[0]*vec4(s,1.)).xyz, sWas=(viewS[1]*vec4(s,1.)).xyz;
    sNow=mix(mix(aNow,now,.5),sNow,state.w);
    sWas=mix(mix(aWas,was,.5),sWas,state.w);
    now=fly(e,aNow,sNow,now);
    was=fly(e0,aWas,sWas,was);
    float half_=smoothstep(.35,.75,e);
    size=mix(aPlace.w*8.,size,half_);
    tint=mix(aTint,bTint,half_);
    tint.a*=1.+.9*sin(3.1416*e);
    vec3 af=mat3(viewA[0])*(aFace*mat3(groups[gA*3].xyz,groups[gA*3+1].xyz,groups[gA*3+2].xyz));
    if(e<.5){ face=af; kind=aTag.w*255.; rest=a0; }
    solid=e<.5?aTag.y*(1.-smoothstep(0.,.1,e)):bTag.y*smoothstep(.94,1.,e);
  }
  float gone=1.-smoothstep(veil.x,veil.y,now.x*veil.z-now.z);
  if(gone>0.){ vec3 gust=flow(rest*2.+h)*vec3(.34,.26,.3)*gone*gone; now+=gust; was+=gust; }
  // Dust gives way to the pointer.
  vec4 c=project(now,shift.xy);
  if(c.w<.09||gone>=1.){ drop(); return; }
  vec2 s=c.xy/c.w;
  vec2 gap=(s-pointer.xy)*vec2(pointer.w,1.);
  float push=pointer.z*exp(-dot(gap,gap)*22.);
  s+=normalize(gap+1e-4)/vec2(pointer.w,1.)*push*(.02+.05*h.y);
  face=normalize(face+1e-5);
#ifdef MASK
  float full=step(fore.x,rest.z);
  if(solid<.5||gone>.02||face.z<-.25||full<fore.y){ drop(); return; }
  // Wider squares close the gaps. They move inwards, so the outline keeps its size.
  float r=cover*(1.+full), k=lens.y*pixels.y*.5/c.w;
  s-=face.xy*cover*full*k*2./pixels;
  vec4 back=project(now-vec3(0.,0.,r*1.7),shift.xy);
  gl_Position=vec4((s+corner*max(r*k,.6)*2./pixels)*c.w,back.z*c.w/back.w,c.w);
  at=vec3(0.); trail=0.; ink=vec4(0.);
#else
  float key=max(0.,dot(face,normalize(vec3(-.42,.72,.55))));
  float rim=pow(1.-min(1.,abs(face.z)),3.);
  float deep=exp(-max(0.,c.w-look.x)*.2);
  vec3 toLamp=lamp.xyz-now;
  float reach=dot(toLamp,toLamp);
  vec3 lit=(tint.rgb*tint.rgb*.55+.3)*lampTint*(lamp.w*max(0.,dot(face,toLamp*inversesqrt(reach+1e-4)))/(.22+reach)*solid);
#ifdef SHEEN
  // The same dots once more, wide and soft: a translucent skin under the dust.
  if(solid<.9||gone>.02||face.z<.02||tint.a>.38){ drop(); return; }
  vec4 front=project(now+vec3(0.,0.,cover*1.4),shift.xy);
  if(textureLod(ground,s*.5+.5,0.).r*2.-1.<front.z/front.w){ drop(); return; }
  float w=wide*lens.y*pixels.y*.5/c.w;
  float ridge=min(tint.a*3.984,1.15);
  float body=ridge*mix(.35,1.,min(1.,ridge))*(.03+.42*key*key+1.05*rim)*deep*(1.+push*2.);
  gl_Position=vec4((s+corner*w*2./pixels)*c.w,0.,c.w);
  at=vec3(corner*w,w); trail=0.;
  vec3 skin=mix(mix(vec3(.04,.16,.75),tint.rgb*tint.rgb,smoothstep(.15,.9,ridge)),vec3(.42,.7,1.),rim*.4)*body;
  ink=vec4((skin+lit*ridge*.8)*look.w,1.);
#else
  float light=mix(1.,.2+.95*key+1.15*rim,solid)*deep;
  light*=mix(1.,smoothstep(-.35,.05,face.z),solid);
  if(kind>.5&&kind<1.5) light*=1.+state.z*1.5*pow(.5+.5*sin(rest.x*2.6+rest.y*1.7-clock.x*1.7+2.*sin(rest.z*2.+clock.x*.3)),9.);
  if(kind>3.5&&kind<4.5) light*=.55+.9*pow(.5+.5*sin(length(rest.xz)*7.-clock.x*1.5),4.);
  light*=.86+.28*sin(clock.x*(1.+2.*h.z)+h.y*40.);
  vec4 c0=project(was,shift.zw);
  vec2 d=c0.w>.09?(c.xy/c.w-c0.xy/c0.w)*pixels*.5*shutter:vec2(0.);
  float r=size*look.z*lens.y*pixels.y*.5/c.w;
  float near=smoothstep(.09,.5,c.w);
  float energy=tint.a*3.984*near*(1.-gone)*(1.+push*3.);
  stretch(c,s,d,r,vec4(tint.rgb*tint.rgb*light+lit,energy));
#endif
#endif
}`

export const dustFragment =
  head +
  `
in vec3 at;
flat in float trail;
flat in vec4 ink;
out vec4 frag;
void main(){
  vec2 q=vec2(max(abs(at.x)-trail,0.),at.y)/at.z;
  float r=dot(q,q);
  if(r>1.) discard;
  float soft=(1.-r)*(1.-r);
  // Far out of focus, a dot turns into a flat disc.
  float disc=.38*(1.-smoothstep(.8,1.,r))*(.75+.25*r);
  frag=vec4(ink.rgb*mix(soft,disc,smoothstep(3.5,9.,ink.a)),1.);
}`

export const maskFragment = head + 'out vec4 frag; void main(){ frag=vec4(1.); }'

export const sheenFragment =
  head +
  `
in vec3 at;
flat in float trail;
flat in vec4 ink;
uniform float sheen;
out vec4 frag;
void main(){
  float r=dot(at.xy,at.xy)/(at.z*at.z);
  if(r>1.) discard;
  frag=vec4(ink.rgb*(1.-r)*(1.-r)*sheen,1.);
}`

/* Free dust fills a box around the camera that repeats forever. */
export const moteVertex =
  head +
  space +
  spread +
  `
uniform vec4 drift, drift0;   // travel through the box, and roll
uniform vec3 hueA, hueB;
uniform float clock, fade, most;
vec3 box=vec3(9.,6.5,11.);
vec3 seat(vec3 h, vec4 d, vec3 w){
  vec3 p=fract(h+d.xyz/box)*box-box*vec3(.5,.5,1.)+vec3(0.,0.,.6);
  float c=cos(d.w), s=sin(d.w);
  p.xy=mat2(c,s,-s,c)*p.xy;
  return p+w;
}
void main(){
  vec3 h=chance(gl_InstanceID+90001), k=chance(gl_InstanceID+7);
  vec3 w=flow(h*9.+clock*.11)*.09;
  vec3 now=seat(h,drift,w), was=seat(h,drift0,w);
  if(-now.z<.12){ drop(); return; }
  if(abs(now.z-was.z)>5.||abs(now.x-was.x)>4.||abs(now.y-was.y)>3.) was=now;
  vec4 c=project(now,vec2(0.)), c0=project(was,vec2(0.));
  vec2 s=c.xy/c.w;
  vec2 d=c0.w>.1?(s-c0.xy/c0.w)*pixels*.5*shutter:vec2(0.);
  float rare=pow(k.x,14.);
  float r=min((.42+.9*k.y*k.y+rare*1.4)*look.z*lens.y*.5/c.w,most)*pixels.y;
  float dim=smoothstep(.12,1.3,c.w)*(1.-smoothstep(6.,10.4,c.w))*fade;
  vec3 colour=mix(hueA,hueB,k.z*k.z);
  float twinkle=.75+.5*sin(clock*(.5+k.y*2.)+k.z*50.);
  stretch(c,s,d,r,vec4(colour*colour,(.32+rare*4.5)*dim*twinkle));
}`

/* Threads: quads a pixel or two wide with soft sides. */
export const threadVertex =
  head +
  space +
  `
layout(location=0) in vec2 corner;
layout(location=1) in vec3 a;
layout(location=2) in vec3 b;
layout(location=3) in vec4 tint;
layout(location=4) in vec2 range;
layout(location=5) in vec4 tag;    // group, style, seed, width
uniform mat4 view;
uniform vec2 shift;
uniform vec4 play;   // clock, reveal, drawn, order
uniform float hop, thick, offset;
out vec2 at;
flat out vec4 ink;
flat out vec3 mark;  // style, seed, half width
vec3 weave(vec3 p, float u){
  float loose=(1.-play.w)*sin(u*3.1416);
  return p+flow(p*1.6+tag.z*.21+play.x*.14)*loose*.27;
}
float raise(vec3 p){ return mix(-.42,p.y,smoothstep(0.,1.,play.z*1.5-(p.x+1.72)/3.44*.5)); }
void main(){
  int g=int(tag.x+.5)+int(offset);
  float style=tag.y;
  vec3 pa=a, pb=b;
  if(style>2.5&&style<3.5){ pa=weave(a,range.x); pb=weave(b,range.y); }
  if(style>6.5){ pa.y=raise(a); pb.y=raise(b); }
  vec3 va=(view*vec4(pose(pa,g),1.)).xyz, vb=(view*vec4(pose(pb,g),1.)).xyz;
  float vis=clamp(play.y*1.8-.8*fract(tag.z*.6180339),0.,1.);
  if(style>3.5&&style<6.5) vis*=1.-smoothstep(.1,.42,abs(hop-(style-3.5)));
  if((-va.z<.1&&-vb.z<.1)||vis<=0.){ gl_Position=vec4(2.,2.,2.,1.); at=vec2(0.); ink=vec4(0.); mark=vec3(0.); return; }
  if(-va.z<.1) va=mix(va,vb,(.1+va.z)/(va.z-vb.z));
  if(-vb.z<.1) vb=mix(vb,va,(.1+vb.z)/(vb.z-va.z));
  vec4 ca=project(va,shift), cb=project(vb,shift);
  vec2 sa=ca.xy/ca.w, sb=cb.xy/cb.w;
  vec2 d=(sb-sa)*pixels;
  d=length(d)>1e-3?normalize(d):vec2(1.,0.);
  float w=tag.w/40.*thick, w2=w*2.6+1.;
  vec4 c=mix(ca,cb,corner.x);
  gl_Position=vec4(c.xy+vec2(-d.y,d.x)*corner.y*w2*2./pixels*c.w,c.zw);
  at=vec2(mix(range.x,range.y,corner.x),corner.y*w2);
  ink=vec4(tint.rgb*tint.rgb,tint.a*vis);
  if(style>2.5&&style<3.5) ink.rgb=mix(ink.rgb,vec3(1.,.62,.24),play.w*.72);
  mark=vec3(style,tag.z/255.,w);
}`

export const threadFragment =
  head +
  `
in vec2 at;
flat in vec4 ink;
flat in vec3 mark;
uniform vec4 play;
out vec4 frag;
void main(){
  float v=abs(at.y);
  float glow=1.-smoothstep(mark.z*.5-.4,mark.z*.5+.6,v)+.16*exp(-v*v/(mark.z*mark.z*1.6+.4));
  float a=ink.a;
  float s=mark.x;
  if(s>.5&&s<1.5){
    float k=fract(at.x-play.x*.17-mark.y);
    a*=.5+2.6*exp(-pow((k-.5)*13.,2.));
  } else if(s>1.5&&s<2.5){
    float left=play.z-at.x;
    a*=smoothstep(0.,.004,left)*(.62+2.4*exp(-left*left*900.));
  } else if(s>2.5&&s<3.5){
    float k=fract(at.x-play.x*(.13+.16*play.w)-mark.y);
    a*=.45+(1.2+2.4*play.w)*exp(-pow((k-.5)*10.,2.));
  } else if(s>3.5&&s<6.5){
    a*=.35+.65*step(.45,fract(at.x*9.-play.x*.6));
  }
  frag=vec4(ink.rgb*a*glow*1.5,1.);
}`

/* The picture on the curved monitor. */
export const screenVertex =
  head +
  space +
  `
layout(location=0) in vec2 uv;
layout(location=1) in vec3 place;
uniform mat4 view;
uniform vec2 shift;
out vec2 at;
out vec3 spot;       // where it lands in the finished picture
void main(){
  at=uv;
  vec4 c=project((view*vec4(place,1.)).xyz,shift);
  spot=c.xyw;
  gl_Position=c;
}`

export const screenFragment =
  head +
  `
in vec2 at;
in vec3 spot;
uniform sampler2D picture, shade;   // and the outline of whoever sits in front of it
uniform vec4 glass;  // boot, brightness, clock, how close
uniform float here;
out vec4 frag;
float rnd(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
void main(){
  vec2 p=at*.5+.5;
  // The picture gathers from grains and falls apart into them again. The next ones to go light up.
  vec3 spark=vec3(0.);
  if(here<1.){
    float late=.62*rnd(floor(p*vec2(340.,104.)))+.19+.19*sin(p.x*11.+3.*sin(p.y*4.+p.x*5.));
    if(late>here) discard;
    spark=vec3(.1,.22,.5)*(1.-smoothstep(0.,.12,here-late))*min(1.,(1.-here)*8.);
  }
  if(!gl_FrontFacing){ frag=vec4(vec3(.0035,.007,.018)+spark,1.); return; }
  // Starts as a bright line that opens up and down.
  float open=smoothstep(0.,.75,glass.x), tall=mix(.012,1.02,open*open);
  if(abs(at.y)>tall||glass.x<=.001) { frag=vec4(vec3(.002,.004,.009)+spark,1.); return; }
  vec3 col=texture(picture,vec2(p.x,1.-p.y)).rgb;
  float edge=(1.-smoothstep(0.,.06,tall-abs(at.y)))*(1.-open);
  float sweep=exp(-pow((p.x-fract(glass.z*.09)*1.6+.3)*7.,2.))*.05;
  col=col*glass.y*(.96+.04*sin(at.y*340.)*(1.-glass.w))+vec3(.012,.026,.052)*(1.+2.*sweep*8.)*(1.-glass.w*.8);
  col+=vec3(.5,.75,1.)*(edge*2.+(1.-open)*.7);
  vec2 q=spot.xy/spot.z*.5+.5, o=.7/vec2(textureSize(shade,0));
  float dark=texture(shade,q+o).r+texture(shade,q-o).r+texture(shade,q+vec2(o.x,-o.y)).r+texture(shade,q+vec2(-o.x,o.y)).r;
  // Where they block it, the haze behind stays visible instead.
  float seen=1.-.25*dark;
  frag=vec4((col+spark)*seen,seen);
}`

export const fullVertex =
  head +
  `
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`

/* This picture lies on top of the last frame of the opening and takes over from it bit by bit:
   the sky from its far corners inwards, then the flames, then the sun, which burns away from its rim. */
const number = (v) => v.toFixed(4)
const due = DUSK.slice(1).reduce(
  (code, [to, late], i) => `mix(${code},${number(late)},clamp((g-(${number(DUSK[i][0])}))/${number(to - DUSK[i][0])},0.,1.))`,
  number(DUSK[0][1]),
)
const dusk = `
uniform vec4 over;    // progress, height of the opening in this picture, strength
float rnd(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);
}
// Uneven at every size, and turned a little each time, so that no edge runs along the pixels.
float scorched(vec2 p, float t){
  mat2 turn=mat2(.8,.6,-.6,.8);
  p=turn*p*10.; float a=vn(p+t*.05);
  p=turn*p*2.9+a*1.6; float b=vn(p-t*.09);
  p=turn*p*3.1+b*1.1; return a*.52+b*.31+vn(p+t*.2)*.17;
}
// How much is taken over here, how far from the edge of the sun this is, and for how long it has been dark.
vec3 dusk(vec2 at, float ratio, float t){
  if(over.x>=1.) return vec3(1.,9.,9.);
  float R=max(.77*ratio/over.y,.84);
  vec2 p=vec2((at.x-.5)*ratio,1.-at.y)/over.y, q=p-vec2(0.,.842+R);
  float g=length(q)-R, way=atan(q.x,-q.y)*R;
  float scorch=scorched(p,t);
  float tongue=vn(vec2(way*7.,g*2.2-t*.35))*.65+vn(vec2(way*19.+3.,g*5.-t*.6))*.35;
  float n=mix(scorch,tongue,smoothstep(-.015,.05,g))-.5;
  float age=over.x-${due}-n*mix(.13,.2,smoothstep(0.,.3,g));
  // The flames die down softly. The sun behind them keeps its edge until it burns.
  float soft=mix(mix(.016,.05,smoothstep(0.,.02,g)),.1,smoothstep(0.,.35,g));
  return vec3(smoothstep(-soft,soft,age),g,age);
}
`

/* Slow blue haze behind everything, drawn small and enlarged. */
export const hazeFragment =
  head +
  dusk +
  `
in vec2 uv;
uniform vec4 frame;    // screen ratio, clock, centre
uniform vec4 air;     // travel, roll, density, rush
uniform vec3 hueA, hueB, hueC;
out vec4 frag;
float fbm(vec2 p){
  float a=0., w=.5;
  for(int i=0;i<5;i++){ a+=w*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+17.3; w*=.5; }
  return a;
}
void main(){
  vec2 p=(uv*2.-1.)*vec2(frame.x,1.);
  vec2 q=p-frame.zw*vec2(frame.x,1.);
  float c=cos(air.y), s=sin(air.y);
  vec2 r=mat2(c,s,-s,c)*p*(1.-.1*air.w);
  float t=frame.y*.012+air.x*.06;
  vec2 w=vec2(fbm(r*.9+t),fbm(r*.9-t+5.2));
  float a=fbm(r*1.15+w*1.9+vec2(t,-t*.6));
  float b=fbm(r*2.1-w*1.4-vec2(t*.7,2.));
  float body=exp(-dot(q,q)*.62);
  float cloud=smoothstep(.36,.86,a)*(.2+.95*body);
  float vein=pow(max(0.,1.-abs(b-.5)*4.4),3.)*smoothstep(.4,.7,a)*(.12+.9*body);
  vec3 col=hueA*cloud+hueB*vein*.55+hueC*pow(body,3.)*(.35+.65*b)*.6;
  col*=air.z*(1.+.5*air.w);
  col+=vec3(.0004,.001,.0044)*(1.+.8*a);
  // Where the sun has just gone, the air stays warm for a moment.
  vec3 d=dusk(uv,frame.x,frame.y);
  col+=vec3(.2,.052,.01)*exp(-max(0.,d.y)*5.-max(0.,d.z)*9.)*(.4+a);
  frag=vec4(col*d.x,1.);
}`

export const copyFragment =
  head + 'in vec2 uv; uniform sampler2D tex; out vec4 frag; void main(){ frag=vec4(textureLod(tex,uv,0.).rgb,1.); }'

export const downFragment =
  head +
  `
in vec2 uv;
uniform sampler2D tex;
uniform vec3 texel;   // size of a source pixel, and first pass
out vec4 frag;
vec3 s(vec2 o){ return min(textureLod(tex,uv+o*texel.xy,0.).rgb,vec3(18.)); }
void main(){
  vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));
  c/=8.;
  if(texel.z>.5){ float l=max(c.r,max(c.g,c.b)); c*=l/(l+.28); }
  frag=vec4(c,1.);
}`

export const upFragment =
  head +
  `
in vec2 uv;
uniform sampler2D tex;
uniform vec3 texel;
out vec4 frag;
vec3 s(vec2 o){ return textureLod(tex,uv+o*texel.xy,0.).rgb; }
void main(){
  vec3 c=s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.));
  c+=2.*(s(vec2(-1.,1.))+s(vec2(1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)));
  frag=vec4(c/12.*texel.z,1.);
}`

/* Lens, film curve and grain. */
export const finishFragment =
  head +
  dusk +
  `
in vec2 uv;
uniform sampler2D scene, bloom;
uniform vec4 film;   // glow, exposure, colour split, clock
uniform float ratio;
out vec4 frag;
void main(){
  vec2 p=uv-.5;
  vec3 c;
  if(film.z>.0005){
    vec2 o=p*film.z*(.4+dot(p,p)*2.);
    c=vec3(textureLod(scene,uv+o,0.).r,textureLod(scene,uv,0.).g,textureLod(scene,uv-o,0.).b);
  } else c=textureLod(scene,uv,0.).rgb;
  c+=textureLod(bloom,uv,0.).rgb*film.x*vec3(.88,.95,1.12);
  vec2 v=p*vec2(min(ratio,1.6),1.);
  c*=1.-smoothstep(.35,1.25,length(v))*.62;
  c*=film.y;
  // Bright blue rolls off to white the way it does on film.
  float l=max(c.r,max(c.g,c.b));
  c=mix(c,vec3(l),smoothstep(.9,7.,l)*.55);
  c=pow(1.-exp(-c),vec3(1./2.2));
  // Space stays deep: darker darks that lean to blue, and richer colour in the half-light.
  float tone=dot(c,vec3(.2,.6,.2));
  c=mix(c,c*c*(3.-2.*c),.4);
  c=max(vec3(0.),mix(vec3(dot(c,vec3(.2,.6,.2))),c,1.+.3*(1.-tone)));
  c*=mix(vec3(.74,.86,1.12),vec3(1.),smoothstep(0.,.45,tone));
  vec3 d=dusk(uv,ratio,film.w);
  if(over.x<1.){
    // The rim where the sun burns away, hotter in some places than in others, and the sparks it leaves.
    float disc=smoothstep(.014,-.004,d.y);
    if(disc>0.&&d.z>-.06&&d.z<.2){
      vec2 q=uv*vec2(ratio,1.);
      float hot=vn(q*31.+vec2(film.w*.8,-film.w*.5)), spark=vn(mat2(.8,.6,-.6,.8)*q*230.+film.w*1.3);
      float rim=exp(-d.z*d.z*2600.)*(.3+.75*hot), core=exp(-d.z*d.z*30000.)*smoothstep(.3,.85,hot);
      float ash=smoothstep(0.,.02,d.z)*exp(-max(0.,d.z)*20.);
      c+=(vec3(1.,.36,.07)*rim*.8+vec3(1.,.8,.52)*core*.75+vec3(1.,.4,.1)*ash*(.1+smoothstep(.62,.95,spark)*1.3))*disc;
    }
  }
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(film.w)*61.,vec2(.06711056,.00583715))));
  // Darkness covers what lies below, and light adds to it.
  float a=max(d.x,max(c.r,max(c.g,c.b)));
  frag=vec4(c+(n-.5)/255.*1.6*a,a)*over.z;
}`
