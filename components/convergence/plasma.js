// Extra emission around the photospheres. The same time and star coordinates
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
uniform vec3 stars[5];
uniform vec3 colours[5];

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
void main(){
  vec2 point=(screen-vec2(.5,.49))*size/min(size.x,size.y);
  float p=progress;
  float t=clock*.62+p*12.;
  vec3 light=vec3(0.);
  float dist=length(point);
  float feed=ramp(.105,.315)*(1.-ramp(.46,.59));
  // A hot narrow stream from each Roche lobe. The curve is tangent to the
  // orbit, the thin threads wander independently along the flow.
  if(feed>.001) {
    for(int i=0;i<5;i++){
      if(i==2)continue;
      vec2 a=stars[i].xy, b=stars[2].xy;
      // Once a star touches the core, its stream is swallowed by the disk.
      // Normalising a zero-length orbit would colour the entire viewport.
      float len=length(b-a);
      float outside=smoothstep(.62,1.28,len/(stars[i].z+stars[2].z));
      if(outside<=0. || len<.001) continue;
      vec2 dir=(b-a)/len;
      vec2 side=vec2(-dir.y,dir.x);
      vec2 delta=point-a;
      float x=dot(delta,dir)/len;
      if(x<0. || x>1.)continue;
      float h=sin(x*3.14159);
      float curve=.32*len*h*(1.-.38*x);
      float y=dot(delta,side)-curve;
      float width=.014+.032*(1.-h)+.016*feed;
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
      surface*=smoothstep(.75,1.18,length(point-b)/stars[2].z);
      vec3 colour=mix(colours[i],vec3(1.,.74,.45),.53*x*x);
      float fade=smoothstep(0.,.065,x)*(1.-smoothstep(.935,1.,x));
      fade*=1.-smoothstep(.09,.145,abs(y));
      light+=colour*rope*surface*feed*fade*outside*(.44+.6*strand);
    }
  }
  // Spiralling material in a tilted plane. The rear half is eclipsed
  // by the surviving core. Orbital speed increases towards the centre.
  float disk=ramp(.23,.5)*(1.-ramp(.64,.815));
  if(disk>.002) {
    vec2 q=rot(.33-.12*sin(p*14.))*point;
    float nearSide=smoothstep(-.04,.04,q.y);
    q.y/=.46-.18*ramp(.43,.69);
    float r=length(q);
    float scale=.63-.27*ramp(.31,.572)+.46*ramp(.57,.81);
    float u=r/scale;
    if(u<1.65 && u>.06){
      vec2 d=q/r;
      vec2 v=rot(6.3*u-1.42*t+1.2*log(u))*d;
      float f=cloud(v*5.+u*vec2(23.,16.)+clock*.17);
      float arc=cloud(v*13.+u*vec2(115.,90.)+2.*f);
      float detail=noise2(v*54.+u*273.);
      float e=smoothstep(.07,.4,u)*(1.-smoothstep(.51,1.62,u));
      float clip=mix(smoothstep(.118,.166,dist),smoothstep(.045,.118,dist),nearSide);
      float band=pow(max(0.,f+.6*arc+.16*detail-.28),3.);
      float beam=bell(31.*(u-.58-.18*v.y-.075*f));
      vec3 dye=mix(vec3(.39,.18,1.),vec3(.065,.67,1.),smoothstep(-.71,.05,v.y));
      dye=mix(dye,vec3(1.,.1,.29),smoothstep(-.6,.42,v.x));
      dye=mix(dye,vec3(.04,1.,.79),smoothstep(.32,1.,-v.y)*smoothstep(.08,.6,v.x));
      dye=mix(dye,vec3(1.,.39,.086),.85*ramp(.52,.71));
      light+=disk*clip*e*(dye*(band*2.7+beam*.78)+vec3(.92,.76,.62)*pow(band,3.)*.26);
    }
  }
  // Expanding shells of gas. Their fronts break into fine strands as the
  // shock cools. No discontinuity at the pole when reversing the timeline.
  if(p>.538 && p<.865) {
    float age=clamp((p-.538)/.327,0.,1.);
    float edge=.076+1.22*pow(age,.76);
    vec2 d=point/max(dist,.0001);
    float smoke=cloud(d*6.+.38*t);
    float n=cloud(d*31.+dist*5.+smoke*2.-t*.34);
    float front=edge*(.87+.19*smoke+.08*n);
    float signedDist=(dist-front)/max(.025,edge);
    float density=bell(5.8*signedDist);
    float dust=cloud(d*88.+dist*78.+n*4.-t);
    float filaments=bell((signedDist+.04*dust)*109.)+.6*bell((signedDist+.1*n)*51.);
    float fire=pow(max(0.,n*.8+smoke*.5+dust*.67-.55),3.);
    vec3 colour=mix(vec3(.28,.53,1.),vec3(1.,.36,.065),smoothstep(-.1,.12,-signedDist));
    float opacity=ramp(.538,.567)*(1.-ramp(.635,.865));
    light+=opacity*(colour*(filaments*(.4+fire)+density*fire*3.4)+vec3(.64,.73,.98)*filaments*fire);
    vec2 plane=rot(.27)*point;
    plane.y*=3.5;
    float ring=length(plane)/edge;
    light+=vec3(1.,.56,.24)*opacity*(bell((ring-1.48)*92.)+.38*bell((ring-1.46)*19.))*(.26+smoke);
  }
  pixel=vec4(1.-exp(-light*1.05),0.);
}`
