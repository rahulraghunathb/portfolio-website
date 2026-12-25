/* Draws what infall.js worked out, and the sky behind it.
   `lens` bends the photograph of the sky around the hole, `specks` are the nearer stars,
   and `gas` draws each piece of a star as a short streak along its own orbit. */
import { AXIS, FRAMES, LINES, SPAN } from './infall'

const skyVertex = `#version 300 es
in vec2 corner;
uniform vec2 size;
uniform vec3 hole;     // centre and shadow radius in pixels
out vec2 at;
void main(){
  at=corner*hole.z*10.;
  gl_Position=vec4(((hole.xy+at)/size-.5)*vec2(2.,-2.),0.,1.);
}`
const skyFragment = `#version 300 es
precision highp float;
in vec2 at;
out vec4 pixel;
uniform sampler2D sky;
uniform vec2 size, slide;
uniform vec3 hole;
uniform float zoom, power;
void main(){
  float b=length(at)/hole.z;
  if(b<.9||b>10.) discard;
  // Light from the sky passes on both sides of the hole. It shows as a ring where the two meet.
  float ring=2.05*power;
  float shift=ring*ring/b*(1.-smoothstep(5.,9.5,b));
  vec2 seen=hole.xy+at*(1.-shift/b);
  // The same crop, zoom and tone as the picture in the page.
  vec2 centred=(seen-size*.5)/zoom-slide;
  vec2 full=vec2(1672.,941.);
  float cover=max(size.x/full.x,size.y/full.y);
  vec2 uv=centred/(full*cover)+.5;
  uv=1.-abs(1.-mod(uv,2.));
  vec3 c=textureLod(sky,uv,0.).rgb;
  c=mat3(1.2204,-.0596,-.0596,-.2002,1.0798,-.2002,-.0202,-.0202,1.2598)*min(c*1.65,1.);
  vec3 back=vec3(5.,9.,17.)/255.;
  c=1.-(1.-back)*(1.-clamp(c,0.,1.));
  float stretched=1.+.5*power*exp(-pow((b-ring)*1.6,2.));
  float shown=power>0.?1.-smoothstep(8.5,9.9,b):0.;
  pixel=vec4(min(c*stretched,1.)*shown,shown);
}`

const speckVertex = `#version 300 es
layout(location=0) in vec4 ends;
layout(location=1) in vec2 look;   // width, brightness
uniform vec2 size;
out float light;
void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 way=ends.zw-ends.xy;
  float far=length(way);
  way=far>.01?way/far:vec2(1.,0.);
  vec2 p=ends.xy+way*(q.x*(far+look.x)-look.x*.5)+vec2(-way.y,way.x)*(q.y-.5)*look.x;
  light=look.y;
  gl_Position=vec4((p/size-.5)*vec2(2.,-2.),0.,1.);
}`
const speckFragment = `#version 300 es
precision mediump float;
in float light;
out vec4 pixel;
void main(){pixel=vec4(vec3(.862,.914,1.)*light,light);}`

const gasVertex = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D orbits;
uniform vec2 size, middle;
uniform float unit, moment, shown, pixels;
uniform int streaks;
uniform vec3 colours[5];
uniform vec3 axis;
out vec2 q;
out vec4 tone;
const float LAST=${FRAMES - 1}.;
const float LINES=${LINES}.;
vec4 stop(int row,int f){return texelFetch(orbits,ivec2(clamp(f,0,${FRAMES - 1}),row),0);}
// Place and light on one orbit, and the velocity: a smooth curve through the known positions.
vec4 ride(int row,float when,out vec3 vel){
  float at=clamp(when/${SPAN}.,0.,1.)*LAST;
  int f=int(min(at,LAST-.001));
  float x=at-float(f);
  vec4 b=stop(row,f), c=stop(row,f+1);
  vec3 a=stop(row,f-1).xyz, d=stop(row,f+2).xyz;
  vec3 m0=(c.xyz-a)*.5, m1=(d-b.xyz)*.5;
  vec3 k2=3.*(c.xyz-b.xyz)-2.*m0-m1, k3=2.*(b.xyz-c.xyz)+m0+m1;
  vel=(m0+x*(2.*k2+x*3.*k3))*LAST/${SPAN}.;
  return vec4(b.xyz+x*(m0+x*(k2+x*k3)),mix(b.w,c.w,x));
}
vec3 project(vec3 p){
  float r=length(p), flat_=max(length(p.xy),1e-5);
  float away=1.-p.z/r;
  float near=80./(80.-p.z);
  return vec3(p.xy*sqrt(flat_*flat_+r*away*away)/flat_*near,near);
}
vec4 chance(uint n){
  uvec4 v=n*uvec4(1597334673u,3812015801u,2798796415u,1979697957u)+uvec4(17u,59u,83u,29u);
  v^=v>>15; v*=2246822519u; v^=v>>13; v*=3266489917u; v^=v>>16;
  return vec4(v)/4294967295.;
}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  tone=vec4(0.); q=vec2(0.);
  vec4 luck=chance(uint(gl_InstanceID));
  bool dust=gl_InstanceID>=streaks;
  bool haze=!dust&&gl_InstanceID%11==0;
  int who=dust?4:gl_InstanceID%4;
  vec3 pos, vel, flow;
  float light;
  if(dust){
    vec4 here=ride(4*${LINES}+gl_InstanceID-streaks,moment,vel);
    pos=here.xyz; light=here.w;
    flow=vel*(1.6+luck.w);
  } else {
    // Where in the star this gas was: across the line to the hole, along the path, and up.
    float side=(luck.x+luck.y+luck.z)*2./3.-1.;
    float left=sqrt(max(0.,1.-side*side));
    float line=(side*.5+.5)*(LINES-1.);
    int row=int(min(line,LINES-1.001));
    vec4 facts=texelFetch(orbits,ivec2(${FRAMES},who*${LINES}+row),0);
    float age=moment-facts.x;
    if(age<=0.) return;
    float ahead=(fract(luck.x*917.3)*2.-1.)*left*facts.z/facts.y*.8;
    // In the disk the gas has spread around its whole orbit.
    ahead*=mix(1.,.4,smoothstep(15.,70.,age))+5.*smoothstep(70.,140.,age)*smoothstep(14.,8.,length(stop(who*${LINES}+row,int(moment/${SPAN}.*LAST)).xyz));
    vec3 v1,v2;
    vec4 one=ride(who*${LINES}+row,moment+ahead,v1), two=ride(who*${LINES}+row+1,moment+ahead,v2);
    // Gas lies between neighbouring orbits until they part. Then it stays with the nearer one.
    vec3 gap=two.xyz-one.xyz;
    float apart=smoothstep(.16,.34,length(gap)/max(2.,length(one.xyz)));
    float x=fract(line);
    x=mix(x,step(.5,x),apart);
    pos=mix(one.xyz,two.xyz,x); vel=mix(v1,v2,x);
    // The strands lie along the stream, which is not quite the way each piece moves.
    vec3 lie=normalize(gap+vel*.02);
    if(dot(lie,vel)<0.) lie=-lie;
    flow=mix(lie*length(vel),vel,max(apart,smoothstep(6.,4.,length(pos))))*(haze?2.5:3.+7.*luck.w);
    // Drawn out over a longer stream, the same gas would be hard to see: the eye adapts.
    light=mix(one.w,two.w,x)*smoothstep(0.,10.,age)*mix(.2,1.6,smoothstep(.015,.3,length(gap)));
    // Its own gravity keeps the stream thin.
    vec3 n=normalize(cross(pos,vel)+1e-5);
    float up=(fract(luck.y*713.9)*2.-1.)*left;
    pos+=n*up*facts.z*mix(.9,.1,smoothstep(0.,45.,age))*min(1.,length(pos)/8.);
  }
  light*=shown;
  if(light<.004) return;
  float r=length(pos);
  // Inside the last stable orbit it drops in too fast, and too reddened, to be seen.
  light*=smoothstep(1.9,3.,r);
  if(light<.004) return;
  vec3 head=project(pos), tail=project(pos-flow*.2);
  vec2 h=middle+head.xy*vec2(1.,-1.)*unit, e=middle+tail.xy*vec2(1.,-1.)*unit;
  vec2 way=h-e;
  float far=length(way);
  way=far>.001?way/far:vec2(1.,0.);
  // Behind the hole the bent light sweeps around it, so a streak is never longer than its curve allows.
  far=min(far*5.,.4*length(h-middle));
  e=h-way*far;
  float wide=(haze?20.+22.*luck.w:.95+1.1*luck.z*luck.z)*pixels*head.z;
  q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 p=mix(e,h,q.x*.5+.5)+way*q.x*wide*.5+vec2(-way.y,way.x)*q.y*wide;
  gl_Position=vec4((p/size-.5)*vec2(2.,-2.),0.,1.);

  // Gas on the far side is seen through the disk, where the line of sight crosses it.
  float height=dot(pos,axis);
  float cross_=length(pos-vec3(0.,0.,1.)*height/axis.z);
  float veil=smoothstep(.05,.9,-height)*smoothstep(2.3,3.2,cross_)*(1.-smoothstep(6.,11.,cross_));
  light*=1.-.86*veil;
  // Gravity reddens the light and motion towards us brightens it.
  float shift=sqrt(max(.02,1.-1./r))/(1.-clamp(vel.z,-.6,.6));
  light*=min(2.4,shift*shift*shift);
  // Compressed and heated on the way in: the colour of the star gives way to that of the disk.
  float hot=smoothstep(9.,3.4,r);
  vec3 fire=mix(vec3(1.,.3,.04),vec3(1.,.72,.38),smoothstep(6.,2.8,r)*min(shift,1.2));
  vec3 star=mix(colours[who],vec3(1.),.12+.3*luck.z*luck.z*float(!haze));
  vec3 colour=mix(star,fire,hot*(dust?1.:.8));
  float spread=dust?.4:haze?.03:.1+.34*luck.w*luck.w;
  spread*=1.-.7*smoothstep(18.,46.,r);
  // The inner disk is bright enough already.
  if(!dust) spread*=1.-.55*smoothstep(6.,3.,r);
  tone=vec4(colour*spread*light,1.);
}`
const gasFragment = `#version 300 es
precision highp float;
in vec2 q;
in vec4 tone;
out vec4 pixel;
void main(){
  float side=exp(-q.y*q.y*4.)-.018;
  float along=smoothstep(-1.,.5,q.x)*(1.-smoothstep(.8,1.,q.x));
  pixel=vec4(tone.rgb*max(0.,side)*along,0.);
}`

export function streams(gl, link, room) {
  const names = (program, list) =>
    Object.fromEntries(list.split(' ').map((name) => [name, gl.getUniformLocation(program, name)]))
  const lens = link(skyVertex, skyFragment),
    lensAt = names(lens, 'size hole sky slide zoom power')
  const specks = link(speckVertex, speckFragment),
    speckAt = names(specks, 'size')
  const gas = link(gasVertex, gasFragment),
    gasAt = names(gas, 'orbits size middle unit moment shown pixels streaks colours[0] axis')
  const textures = [gl.createTexture(), gl.createTexture()]
  const [photo, orbits] = textures
  const blank = gl.createVertexArray(),
    dots = gl.createVertexArray(),
    store = gl.createBuffer()
  const list = new Float32Array(room * 6)
  gl.bindVertexArray(dots)
  gl.bindBuffer(gl.ARRAY_BUFFER, store)
  gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW)
  for (const [slot, length, from] of [
    [0, 4, 0],
    [1, 2, 16],
  ]) {
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot, length, gl.FLOAT, false, 24, from)
    gl.vertexAttribDivisor(slot, 1)
  }
  gl.bindVertexArray(null)
  function hold(unit, texture, filter) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  let pictured = false,
    motes = 0
  return {
    list,
    get lensed() {
      return pictured
    },
    picture(image) {
      hold(2, photo, gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      pictured = true
    },
    fill({ data, rows, dust }) {
      hold(3, orbits, gl.NEAREST)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, FRAMES + 1, rows, 0, gl.RGBA, gl.FLOAT, data)
      motes = dust
    },
    sky(width, height, hole, view) {
      if (!pictured || view.power < 0.01) return
      gl.useProgram(lens)
      gl.uniform1i(lensAt.sky, 2)
      gl.uniform2f(lensAt.size, width, height)
      gl.uniform3f(lensAt.hole, hole.x, hole.y, hole.radius)
      gl.uniform2f(lensAt.slide, view.x, view.y)
      gl.uniform1f(lensAt.zoom, view.zoom)
      gl.uniform1f(lensAt.power, view.power)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    dots(width, height, count) {
      if (!count) return
      gl.useProgram(specks)
      gl.uniform2f(speckAt.size, width, height)
      gl.bindVertexArray(dots)
      gl.bindBuffer(gl.ARRAY_BUFFER, store)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, list.subarray(0, count * 6))
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
      gl.bindVertexArray(null)
    },
    gas(width, height, hole, moment, shown, colours) {
      if (!motes || shown < 0.01 || moment <= 0) return
      gl.useProgram(gas)
      gl.uniform1i(gasAt.orbits, 3)
      const streaks = width < 700 ? 22000 : 52000
      gl.uniform1i(gasAt.streaks, streaks)
      gl.uniform2f(gasAt.size, width, height)
      gl.uniform2f(gasAt.middle, hole.x, hole.y)
      gl.uniform1f(gasAt.unit, hole.unit)
      gl.uniform1f(gasAt.moment, moment)
      gl.uniform1f(gasAt.shown, shown)
      gl.uniform1f(gasAt.pixels, Math.max(0.62, Math.min(1.5, hole.unit / 27)))
      gl.uniform3fv(gasAt['colours[0]'], colours)
      gl.uniform3f(gasAt.axis, ...AXIS)
      gl.bindVertexArray(blank)
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, streaks + motes)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindVertexArray(null)
    },
    drop() {
      textures.forEach((handle) => gl.deleteTexture(handle))
      gl.deleteVertexArray(blank)
      gl.deleteVertexArray(dots)
      gl.deleteBuffer(store)
    },
  }
}
