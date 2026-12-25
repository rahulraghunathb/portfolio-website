// The black hole and the matter that falls into it. The same time and star coordinates
// drive the scrolling interaction, autoplay and manual frame scrubbing.
export const plasmaVertex = `#version 300 es
in vec2 corner;
out vec2 screen;
void main(){
  screen = vec2(corner.x,-corner.y)*.5+.5;
  gl_Position=vec4(corner,0.,1.);
}`

export const plasmaFragment = `#version 300 es
precision highp float;
in vec2 screen;
out vec4 pixel;
uniform sampler2D grain;
uniform float progress, clock;
uniform vec2 size;
uniform vec3 stars[4];
uniform vec3 colours[4];
uniform vec3 hole;   // centre and radius of the shadow, in units of the shorter side
uniform vec3 mood;   // light of the disk, flare, how close the camera is

mat2 rot(float a){
  vec2 c=vec2(cos(a),sin(a));
  return mat2(c.x,c.y,-c.y,c.x);
}
float noise2(vec2 x){return textureLod(grain,x/256.,0.).r;}
float cloud(vec2 v){
  mat2 m=mat2(1.57,1.31,-1.31,1.57);
  float z=.54*noise2(v);
  v=m*v+23.; z+=.26*noise2(v);
  v=m*v-17.; z+=.13*noise2(v);
  return z+.07*noise2(m*v);
}
float bell(float x){return exp(-abs(x));}
float ramp(float a,float b){return smoothstep(a,b,progress);}
// Ember red, orange, gold, white-hot.
vec3 ember(float h){
  vec3 c=mix(vec3(.24,.014,.004),vec3(1.,.2,.018),smoothstep(.0,.42,h));
  c=mix(c,vec3(1.,.47,.1),smoothstep(.36,.74,h));
  return mix(c,vec3(1.,.88,.66),smoothstep(.72,1.25,h));
}
// Threads of gas wound around the hole. The inner orbits run faster, so two copies
// take turns: each one is replaced before it is wound up too tightly.
float threads(vec2 d, float r, float t){
  float speed=2.6*pow(r,-1.5), sum=0.;
  for(int k=0;k<2;k++){
    float age=fract(t/11.+float(k)*.5);
    vec2 v=rot(-(age-.5)*11.*speed-5./r)*d;
    float w=1.-abs(2.*age-1.);
    float f=cloud(v*5.+r*vec2(5.6,4.1)+float(k)*37.);
    float g=cloud(v*11.+r*vec2(27.,21.)+f*2.+float(k)*11.);
    sum+=w*(.48*f+.62*g+.12*(noise2(v*46.+r*61.)-.5));
  }
  return sum;
}
void main(){
  vec2 point=(screen-vec2(.5,.49))*size/min(size.x,size.y);
  float t=clock*.62+progress*12.;
  vec3 light=vec3(0.);
  // A hot narrow stream from each star. The curve is tangent to the orbit,
  // and the thin threads wander independently along the flow.
  float feed=ramp(.07,.25)*(1.-ramp(.53,.64));
  if(feed>.001) {
    for(int i=0;i<4;i++){
      vec2 a=stars[i].xy, b=hole.xy;
      float len=length(b-a), reach=hole.z*2.1;
      float outside=smoothstep(.62,1.28,len/(stars[i].z+reach));
      if(outside<=0. || len<.001) continue;
      vec2 dir=(b-a)/len;
      vec2 side=vec2(-dir.y,dir.x);
      vec2 delta=point-a;
      float x=dot(delta,dir)/len;
      if(x<0. || x>1.)continue;
      float h=sin(x*3.14159);
      float curve=.32*len*h*(1.-.38*x);
      float y=dot(delta,side)-curve;
      float width=.012+.03*(1.-h)+.016*feed;
      if(abs(y)>.145) continue;
      float seed=float(i)*11.79;
      vec2 st=vec2(7.*x-t*2.+seed,36.*y);
      float strand=cloud(st);
      float wave=.33*sin(x*15.+seed-t*1.9)+.66*(strand-.5);
      float v=y/width+wave;
      float flow=cloud(st*vec2(1.12,3.9)+wave*1.8);
      float rope=bell(v*1.1)*(.17+pow(flow,3.)*4.2);
      rope+=bell((v+.44*sin(st.x+seed))*17.)*(.45+flow);
      rope+=bell((v-.52*cos(x*10.+seed+t))*25.)*.55;
      float surface=smoothstep(.68,1.17,length(delta)/stars[i].z);
      surface*=smoothstep(.55,1.1,length(point-b)/reach);
      vec3 colour=mix(colours[i],vec3(1.,.42,.09),smoothstep(.2,.95,x));
      float fade=smoothstep(0.,.065,x)*(1.-smoothstep(.935,1.,x));
      fade*=1.-smoothstep(.09,.145,abs(y));
      light+=colour*rope*surface*feed*fade*outside*(.44+.6*strand);
    }
  }

  // Distances are now measured in shadow radii.
  vec2 q=rot(.19*(1.-mood.z))*(point-hole.xy)/hole.z;
  float b=max(length(q),.0005);
  vec2 e=vec2(q.x,-q.y)/b;
  float near=mood.z;
  float soft=max(.006,1.6/(hole.z*min(size.x,size.y)));
  float cover=1.-smoothstep(1.-soft,1.+soft,b);
  // Light from behind is bent around the hole.
  float out1=max(0.,b-1.);
  float tilt=.62-.38*e.x;
  float grainy=cloud(e*(7.+60.*near)+vec2(0.,b*9.)-t*.12);
  vec3 halo=ember(1.18)*bell((b-mix(1.018,1.0016,near))*mix(74.,330.,near))*(1.9*tilt+near*.5);
  halo+=ember(.62)*exp(-out1*8.)*(.3+.46*tilt)*(.5+grainy)*mix(1.,.95,near);
  halo+=ember(.3)*exp(-out1*2.5)*.16*(1.-.35*near);
  light=light*(1.-cover)+halo*(1.-cover)*mood.x*(1.+1.3*mood.y);
  // Close up, fire runs along the edge and the glow falls off into the dark.
  if(near>.001 && b>.55 && b<1.6){
    float d=(b-1.)*hole.z;
    vec2 along=e*hole.z;
    float drift=clock*.05;
    float w1=cloud(along*7.+drift*2.);
    float w2=cloud(vec2(along.x*44.,d*26.-drift*9.)+w1*7.);
    float w3=cloud(vec2(along.x*96.+w1*11.,d*62.-drift*22.)+w2*5.);
    float inner=exp(min(0.,d)*mix(7.,15.,w1));
    float fibre=pow(max(0.,.3*w1+.56*w2+.52*w3-.3),1.9);
    vec3 fire=ember(.2+.42*inner+1.1*inner*fibre)*inner*(.2+3.1*fibre)*step(d,0.);
    fire+=ember(.9)*exp(-abs(d)*70.)*(.35+1.1*w2);
    fire*=vec3(1.12,.74,.62);
    float plume=pow(max(0.,1.35*w1+.5*w2-.62),2.4);
    fire+=ember(.6)*exp(-max(0.,d)*mix(30.,9.,plume))*(.16+2.4*plume)*step(0.,d);
    light+=fire*smoothstep(.25,.95,near);
  }

  // The disk, seen from just above its plane. For each point of the picture this finds where
  // its bent path of light meets the disk (Beloborodov's approximation for a hole at rest),
  // so the far side of the disk rises over the hole.
  float strength=mood.x*(1.-smoothstep(.12,.62,near));
  float B=b*2.598;
  if(strength>.002 && B<17.){
    float ci=.155, si=.988;
    float D=sqrt(ci*ci+si*si*e.y*e.y);
    float c=-si*e.y/D, s=ci/D;
    float m=max(1.-c,.0006);
    float r=(B*B/m)/(sqrt(m*m*.25+B*B*max(0.,1.+c)/m)+m*.5);
    vec2 d=vec2(s*e.x, s*e.y*ci-c*si);
    d/=max(length(d),.0001);
    float inner=2.35, rim=12.4;
    if(r>inner && r<rim){
      float n=threads(d,r,clock+progress*9.);
      float beta=.66*sqrt(.5/(r-1.));
      float shift=sqrt(max(.05,1.-1.25/r))/(1.+beta*si*d.x);
      float beam=shift*shift*shift;
      float x=inner/r;
      float body=smoothstep(inner,inner+.42,r)*(1.-smoothstep(5.2,rim,r+4.2*(n-.5)));
      float gas=pow(max(0.,n*1.6-.24),2.1);
      float heat=pow(x,.72)*(.42+.62*gas)*shift*1.12+.16*mood.y;
      vec3 glow=ember(heat)*body*(.06+1.9*gas)*(.22+2.7*pow(x,1.35))*beam*1.7;
      float veil=clamp(body*(.25+1.1*gas)*(.35+x),0.,.93)*min(1.,strength);
      light=light*(1.-veil)+glow*strength*(1.+.9*mood.y);
      cover=max(cover,veil*.86);
    }
  }
  vec3 colour=1.-exp(-light*1.08);
  colour+=(noise2(gl_FragCoord.xy)-.5)*.006*step(.004,max(colour.r,cover));
  pixel=vec4(max(colour,0.),cover);
}`
