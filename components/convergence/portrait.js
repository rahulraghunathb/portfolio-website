/* A shallow relief for the finest grains, plus independent motes in front of
   and behind it. Both use the same camera and the same positions at rest. */
const vertex = `#version 300 es
precision highp float;
uniform sampler2D portrait;
uniform vec2 viewport, gaze;
uniform vec3 target;  // centre and width in CSS pixels
uniform float clock, arrive, leave, density, grid;
uniform bool particles;
out vec2 uv;
out vec3 energy;

vec3 random3(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
float dome(vec2 p, vec2 radius){
  vec2 q=p/radius;
  return max(0.,1.-dot(q,q));
}
vec3 relief(vec2 at){
  vec2 p=at-.5;
  float head=dome(p+vec2(.007,.18),vec2(.222,.29));
  float nose=dome(p+vec2(.007,.128),vec2(.054,.076));
  float cheeks=dome(vec2(abs(p.x+.006)-.1,p.y+.115),vec2(.08,.062));
  float collar=dome(p-vec2(0.,.235),vec2(.43,.19));
  return vec3(p,.145*sqrt(head)+.036*nose+.014*cheeks+.066*collar-.062);
}
void main(){
  energy=vec3(0.);
  gl_PointSize=1.;
  gl_Position=vec4(2.,2.,0.,1.);
  vec3 seed=vec3(0.);
  if(particles){
    vec2 cell=vec2(mod(float(gl_VertexID),grid),floor(float(gl_VertexID)/grid));
    seed=random3(cell+14.);
    uv=(cell+seed.xy)/grid;
  }else{
    // Two triangles per cell, displaced in depth around the brow, nose and jaw.
    int i=gl_VertexID/6, k=gl_VertexID%6;
    vec2 corner=vec2(k==1||k==4||k==5, k==2||k==3||k==5);
    uv=(vec2(i%48,i/48)+corner)/48.;
  }
  vec3 p=relief(uv);
  vec2 lean=gaze*vec2(.11,.065)+vec2(sin(clock*.57),sin(clock*.34))*.012;
  float drift=0.;
  if(particles){
    vec3 light=textureLod(portrait,uv,0.).rgb;
    float value=max(light.r,max(light.g,light.b));
    if(value<.075) return;
    vec3 luck=random3(seed.yz*617.);
    float phase=6.283185*luck.x;
    // Lower, warm grains settle first. The face resolves before the outer wisps.
    float rise=.38*uv.x+.62*(1.-uv.y);
    float land=smoothstep(0.,1.,1.57*arrive-.49*rise-.31*seed.z);
    float lift=smoothstep(0.,1.,1.65*leave-.41*uv.x-.26*luck.y);
    if(land<.005 || lift>.996) return;
    float loose=pow(luck.y,5.)*(.09+smoothstep(.09,.27,length(p.xy+vec2(0.,.16))));
    float wind=clock*(.19+.14*luck.z)+phase;
    vec3 trail=vec3(cos(wind),sin(wind)*.7,sin(wind+phase));
    p+=trail*loose*.19;
    p.z+=(seed.z-.5)*(.025+.15*loose);

    // The streams approach on curved paths from the bright side of the rim.
    float flight=1.-land;
    float turn=flight*5.1+6.283185*floor(luck.x*5.)/5.;
    float tall=step(viewport.x,viewport.y);
    vec2 rim=(vec2(viewport.x*mix(.53,.82,tall),viewport.y*.83)-target.xy)/target.z;
    rim.x+=(seed.x-.5)*.34;
    rim.y-=.19*seed.y;
    p.xy=mix(p.xy,rim,flight);
    p+=vec3(cos(turn),-.55+.38*sin(turn),sin(turn))*
       (sin(flight*3.141593)*(.17+.24*luck.z));
    // When the type breaks apart, curl the dust back toward the galaxy.
    float spin=lift*4.3+phase;
    p+=lift*(vec3(-.46,-.12,.08)+vec3(cos(spin),sin(spin),cos(spin*2.))*(.16+.74*luck.z));
    drift=flight+lift;
    float flare=pow(seed.z,11.);
    float shine=.66+.34*sin(clock*(1.1+2.*luck.y)+phase);
    vec3 ice=vec3(.42,.69,1.);
    vec3 ember=vec3(1.,.51,.18);
    vec3 hue=mix(ember,ice,smoothstep(.32,.76,uv.x+luck.x*.26-.13));
    vec3 tint=mix(light/value,hue,min(.95,.46+drift*.42+loose*.4));
    energy=mix(tint,vec3(1.),.53*flare)*(.38+1.8*flare+1.47*drift+.46*loose)*shine*sqrt(value)
        *smoothstep(.01,.35,land)*(1.-smoothstep(.28,.98,lift));
    gl_PointSize=max(1.4,target.z*density/grid*(.61+1.04*flare+.6*drift+.68*loose));
  }
  vec2 projected=(p.xy+lean*p.z)/(1.-.29*drift*p.z);
  vec2 pixel=target.xy+target.z*projected;
  gl_Position=vec4((pixel/viewport-.5)*vec2(2.,-2.),0.,1.);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec3 energy;
uniform sampler2D portrait, grain;
uniform float arrive, leave;
uniform bool particles;
out vec4 frag;
void main(){
  if(particles){
    vec2 q=gl_PointCoord*2.-1.;
    float radius=dot(q,q);
    vec3 light=min(vec3(1.),energy*max(0.,exp(-radius*3.1)-.045));
    frag=vec4(light,max(light.r,max(light.g,light.b)));
    return;
  }
  vec3 c=texture(portrait,uv).rgb;
  float fleck=textureLod(grain,uv*2.25,0.).r;
  float rise=.38*uv.x+.62*(1.-uv.y);
  float form=smoothstep(.4,.87,1.65*arrive-.46*rise-.29*fleck);
  float shed=smoothstep(.02,.51,1.65*leave-.41*uv.x-.29*fleck);
  float show=form*(1.-shed);
  // Absorb the background stars in the face, letting them through around its edges.
  vec2 q=(uv-vec2(.49,.315))/vec2(.202,.267);
  float shadow=1.-smoothstep(.72,1.19,length(q));
  float coverage=max(.93*shadow,smoothstep(.055,.44,max(c.r,max(c.b,c.g)))*.9);
  vec3 glow=pow(c,vec3(1.28))*(.23+1.04*fleck);
  glow=mix(glow,vec3(1.,.91,.74)*glow.r,.24*smoothstep(.2,.9,c.r));
  frag=vec4(glow,max(coverage,max(glow.r,max(glow.g,glow.b))))*show;
}`

export function makePortrait(gl, link, image, signal) {
  const program = link(vertex, fragment)
  const names = 'portrait grain viewport gaze target clock arrive leave density grid particles'
  const u = Object.fromEntries(names.split(' ').map((key) => [key, gl.getUniformLocation(program, key)]))
  const texture = gl.createTexture()
  const empty = gl.createVertexArray()
  gl.activeTexture(gl.TEXTURE4)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.useProgram(program)
  gl.uniform1i(u.portrait, 4)
  gl.uniform1i(u.grain, 1)
  signal.addEventListener(
    'abort',
    () => {
      gl.deleteTexture(texture)
      gl.deleteVertexArray(empty)
    },
    { once: true },
  )

  return (width, height, time, box, mouse, arrive, leave) => {
    if (arrive <= 0 || leave >= 1) return
    const grid = box.size < 400 ? 164 : 248
    gl.bindVertexArray(empty)
    gl.useProgram(program)
    gl.uniform2f(u.viewport, width, height)
    gl.uniform2f(u.gaze, mouse.x, mouse.y)
    gl.uniform3f(u.target, box.x, box.y, box.size)
    gl.uniform1f(u.clock, time)
    gl.uniform1f(u.arrive, arrive)
    gl.uniform1f(u.leave, leave)
    gl.uniform1f(u.density, gl.drawingBufferWidth / width)
    gl.uniform1f(u.grid, grid)
    gl.uniform1i(u.particles, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 48 * 48 * 6)
    gl.uniform1i(u.particles, 1)
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArrays(gl.POINTS, 0, grid * grid)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(null)
  }
}
