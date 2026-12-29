/* Orthographic ray/sphere intersections with advected solar emission.
   The texture is NASA/GSFC/SDO, October 28, 2021, 304/171 Å.
   Each star has its own spin axis, surface phase and colour temperature. */
import { plasmaVertex, plasmaFragment } from './plasma'
import { streams } from './streams'
import { makePortrait } from './portrait'
const vertex =
  '#version 300 es\n' +
  `
    in vec2 corner;
    uniform vec2 resolution, centre;
    uniform float radius;
    out vec2 v;
    void main(){
      v = corner * 2.85;
      gl_Position = vec4(((centre+radius*v)/resolution-.5)*vec2(2.,-2.),0.,1.);
    }`

const fragment =
  '#version 300 es\n' +
  `
    precision highp float;
    in vec2 v;
    out vec4 frag;
    uniform sampler2D solar, grain;
    uniform float t, seed, heat, alpha, rotation, radius, focus;
    uniform vec2 axes;
    uniform vec3 tint;
    mat2 turn(float a){
      vec2 cs = vec2(cos(a),sin(a));
      return mat2(cs.x,cs.y,-cs.y,cs.x);
    }
    float n(vec2 p) {return textureLod(grain, p / 256., 0.).r;}
    float fbm(vec2 p) {
      mat2 m=mat2(1.62,1.18,-1.18,1.62);
      float a=n(p)*.52;
      p=m*p+34.; a+=n(p)*.26;
      p=m*p+13.; a+=n(p)*.13;
      p=m*p+74.; a+=n(p)*.065;
      return a+.025*n(m*p);
    }
    // Filaments emerge from nearby magnetic footpoints and reconnect.
    float arches(vec2 dir, float h, float phase) {
      vec2 u=turn(seed*11.+phase*.16)*dir;
      float wave=abs(sin(atan(u.y,u.x)*8.+phase));
      float size=smoothstep(.3,.87,n(dir*5.4+seed))*0.22+.035;
      float loop=length(vec2(wave*1.25,h/size));
      float strand=fbm(dir*93.+h*4.+phase);
      float ring=abs(loop-.89+.18*strand);
      return (.23*exp(-ring*7.)+.6*exp(-ring*51.))*strand*strand*3.;
    }
    void main(){
      // The tide draws the star out along one line and squeezes it across.
      vec2 p=turn(-rotation)*v/axes;
      float r = length(p);
      if (r>2.85) discard;
      vec2 d=p/max(.0001,r);
      float q=t*.1 + seed*16.;
      vec2 axis=turn(seed*5.)*vec2(1.,0.);
      float spot=max(0.,dot(axis,d));
      float light=.6+.28*spot+.32*pow(spot,42.);
      vec3 warm = mix(tint, vec3(1.), .27);
      float rim=r-1.;
      vec3 col=vec3(0.);
      float coverage=0.;
      // Broad scattering, smaller hot loops and radial rays around the limb.
      if (r>.68) {
        float closeup=smoothstep(300.,730.,radius);
        float h=max(0.,rim)*(1.+1.05*closeup);
        float ray=fbm(d*28.+seed+q*.3);
        float rays=.38+ray*ray*2.65;
        float outer=(.19*exp(-h*2.7)+.27*exp(-h*6.)*rays)*light;
        outer*=1.-smoothstep(2.,2.84,r);
        col=tint*outer;
        if (r<1.75) {
          vec2 loc=d*8.+seed;
          vec2 w=vec2(fbm(loc+q-h*3.),fbm(loc*1.3-q+h*5.));
          vec2 f=p+(.069+.12*h)*(w-.5)-d*(h*.57+q*.14);
          float flick=fbm(f*47.+q*.9);
          float plume=fbm(loc*2.3-q+d*h*3.+2.7*w);
          float flare=pow(max(0.,1.54*plume+.6*flick-.445),3.);
          float fire=exp(-h*(7.+8.*(1.-plume)))*(flare*5.0+ray*.35);
          float wisps=arches(d,h,q*.4)+.8*arches(d,h,q*.6+2.7);
          float thread=pow(max(0.,ray*1.3),5.)*exp(-h*6.);
          col+=tint*(fire+.64*wisps+.92*thread)*light;
          col+=warm*(fire*fire*.17+wisps*.4+exp(-h*50.)*.51);
        }
        col*=smoothstep(.68,1.,r)*(1.-smoothstep(.84,1.5,h));
      }
      if (r<1.028){
        float z=sqrt(max(0.,1.-r*r));
        vec3 normal=vec3(p,z);
        normal.xy=turn(seed*3.77)*normal.xy;
        normal.yz=turn(.27*sin(seed*2.))*normal.yz;
        normal.xz=turn(.52*sin(.053*t+seed)+.38*heat)*normal.xz;
        vec2 uv=normal.xy;
        vec2 vortex=vec2(fbm(uv*7.+q),fbm(uv*8.-q));
        uv+=.045*(vortex-.5);
        vec3 a=textureLod(solar,.5+.382*uv,0.).rgb;
        vec3 b=textureLod(solar,.5+.315*turn(seed+2.)*normal.zy,0.).rgb;
        float plasma=dot(a,vec3(.6,1.2,.1))*.85+.36*b.g;
        float vein=fbm(uv*38.+4.*vortex-q*.4);
        plasma+=.43*(vein-.5)+.21*(n(uv*180.+q)-.5);
        float facing=dot(d,axis);
        float edge=pow(1.-z,1.25)*(1.-.47*smoothstep(300.,730.,radius));
        float charge=pow(max(.025,plasma),2.6);
        float body=(.09+.82*charge)*(.4+.64*r*r+.26*facing*r);
        body+=edge*(.45+light*vein*1.44)+pow(spot,18.)*r*r*.44;
        body*=1.+.25*smoothstep(300.,730.,radius)*(fbm(uv*130.+q)-.5);
        vec3 base=pow(tint,vec3(1.42))*body+warm*pow(body*.48,2.);
        base+=tint*(.05+.22*heat+.065*focus);
        base+=warm*pow(max(0.,1.-z),6.)*light;
        // Dampen emission through the optical centre behind the title.
        base*=1.-(.33+.12*focus)*(1.-smoothstep(.06,.78,r))*(1.-heat);
        float rad = rim+min(.016,3.2/radius)*(vein-.5);
        float aa = max(.0025,.78/radius);
        coverage = 1.-smoothstep(-aa,aa,rad);
        col=mix(col,base,coverage);
      }
      col*=1.+.36*focus+.88*heat;
      col=1.-exp(-col*1.55);
      // A stretched star reaches past its square, so the glow ends before the edge does.
      vec2 side=abs(v)/2.85;
      float shown=alpha*(1.-smoothstep(.72,.99,max(side.x,side.y)));
      frag=vec4(col*shown,coverage*shown);
    }`

function renderer(canvas, image, signal, room) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false })
  if (!gl) return null
  function shader(kind, source) {
    const s = gl.createShader(kind)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const programs = []
  function link(v, f) {
    const program = gl.createProgram()
    for (const sh of [shader(gl.VERTEX_SHADER, v), shader(gl.FRAGMENT_SHADER, f)]) {
      gl.attachShader(program, sh)
      gl.deleteShader(sh)
    }
    gl.bindAttribLocation(program, 0, 'corner')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    programs.push(program)
    return program
  }
  const program = link(vertex, fragment)
  const gas = link(plasmaVertex, plasmaFragment)
  gl.useProgram(gas)
  const field = Object.fromEntries(
    ['size', 'clock', 'progress', 'grain', 'hole', 'mood'].map((name) => [
      name,
      gl.getUniformLocation(gas, name),
    ]),
  )
  gl.uniform1i(field.grain, 1)
  const rgb = new Float32Array(15)
  rgb.set([0.72, 0.8, 1], 12)
  gl.useProgram(program)
  const uniforms = {}
  for (const key of 't seed rotation heat alpha tint focus axes resolution radius centre solar grain'.split(
    ' ',
  )) {
    uniforms[key] = gl.getUniformLocation(program, key)
  }
  const pos = gl.getAttribLocation(program, 'corner')
  const quad = gl.createBuffer()
  const textures = []
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  function texture(unit, name, pixels) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    const tex = gl.createTexture()
    textures.push(tex)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (unit === 0) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, pixels)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.uniform1i(uniforms[name], unit)
  }
  let rng = 422
  const noise = Uint8Array.from(
    { length: 65536 },
    () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) >>> 24,
  )
  texture(0, 'solar', image)
  texture(1, 'grain', noise)
  const flow = streams(gl, link, room)
  gl.disable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  signal.addEventListener(
    'abort',
    () => {
      flow.drop()
      gl.deleteBuffer(quad)
      textures.forEach((handle) => gl.deleteTexture(handle))
      programs.forEach((handle) => gl.deleteProgram(handle))
    },
    { once: true },
  )
  function bodies(width, height, time, stars) {
    gl.useProgram(program)
    gl.uniform2f(uniforms.resolution, width, height)
    gl.uniform1f(uniforms.t, time)
    for (const body of stars) {
      if (body.alpha < 0.004) continue
      gl.uniform2f(uniforms.centre, body.x, body.y)
      gl.uniform3fv(uniforms.tint, body.tint)
      for (const key of ['radius', 'seed', 'alpha', 'heat', 'focus', 'rotation'])
        gl.uniform1f(uniforms[key], body[key])
      gl.uniform2f(uniforms.axes, body.long, body.thin)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }
  function draw(width, height, time, stars, progress, hole, scene) {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    // From far to near: sky, specks, stars beyond the disk, the hole, stars in front, loose gas.
    flow.sky(width, height, hole, scene.sky)
    flow.dots(width, height, scene.specks)
    bodies(
      width,
      height,
      time,
      stars.filter((star) => star.height < 0),
    )
    const dim = Math.min(width, height)
    const across = (x) => (x - width * 0.5) / dim
    const down = (y) => (y - height * 0.49) / dim
    gl.useProgram(gas)
    gl.uniform2f(field.size, width, height)
    gl.uniform1f(field.clock, time)
    gl.uniform1f(field.progress, progress)
    gl.uniform3f(field.hole, across(hole.x), down(hole.y), hole.radius / dim)
    gl.uniform3f(field.mood, hole.light, hole.flare, hole.near)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    bodies(
      width,
      height,
      time,
      stars.filter((star) => star.height >= 0),
    )
    stars.forEach((star, i) => rgb.set(star.tint, i * 3))
    flow.gas(width, height, hole, scene.moment, scene.gas, rgb)
  }
  return Object.assign(draw, {
    specks: flow.list,
    picture: flow.picture,
    fill: flow.fill,
    portrait: (photo) => makePortrait(gl, link, photo, signal),
  })
}

// Canvas fallback for browsers where hardware acceleration is unavailable.
function fallback(canvas, image) {
  const ctx = canvas.getContext('2d')
  const cache = new Map()
  // The same hole in flat shapes: a glow, a dark disc, and a ring of gas that passes in front.
  function drawHole(width, height, { x, y, radius, light, near }) {
    const ring = ctx.createRadialGradient(x, y, radius * 0.97, x, y, radius * (2.6 - 1.25 * near))
    ring.addColorStop(0, 'rgba(255,226,176,.98)')
    ring.addColorStop(0.03, 'rgba(255,152,58,.85)')
    ring.addColorStop(0.2, 'rgba(255,92,18,.36)')
    ring.addColorStop(1, 'rgba(160,30,4,0)')
    ctx.globalAlpha = Math.min(1, light)
    ctx.fillStyle = ring
    ctx.fillRect(0, 0, width, height)
    // The far half of the disc goes behind the hole, the near half in front of it.
    disc(x, y, radius, light, near, Math.PI, 0.5)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    const inside = ctx.createRadialGradient(x, y, radius * 0.86, x, y, radius)
    inside.addColorStop(0, '#030407')
    inside.addColorStop(0.55, '#0b0503')
    inside.addColorStop(1, near > 0.3 ? '#8c2f08' : '#050304')
    ctx.fillStyle = inside
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, 7)
    ctx.fill()
    disc(x, y, radius, light, near, 0, 1)
  }
  function disc(x, y, radius, light, near, turn, dim) {
    if (near > 0.6) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.19)
    ctx.scale(1, 0.17)
    ctx.globalCompositeOperation = 'screen'
    for (let k = 0; k < 26; k++) {
      const f = k / 25
      ctx.globalAlpha = Math.min(1, (1 - near / 0.6) * light * dim * (0.75 - 0.6 * f))
      ctx.strokeStyle = `rgb(255,${Math.round(214 - 168 * f)},${Math.round(150 * (1 - f) ** 2)})`
      ctx.lineWidth = radius * 0.13
      ctx.beginPath()
      ctx.arc(0, 0, radius * (1.25 + 2.9 * f), turn, turn + Math.PI)
      ctx.stroke()
    }
    ctx.restore()
  }
  return (width, height, time, stars, progress, hole) => {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'screen'
    for (const b of stars) {
      if (!cache.has(b.seed)) {
        const tile = document.createElement('canvas')
        tile.width = tile.height = 800
        const c = tile.getContext('2d')
        c.drawImage(image, 0, 0, 800, 800)
        const pixels = c.getImageData(0, 0, 800, 800),
          data = pixels.data
        for (let i = 0; i < data.length; i += 4) {
          const r = Math.hypot(((i / 4) % 800) - 400, Math.floor(i / 3200) - 400) / 317
          const lum = (data[i] * 0.72 + data[i + 1] * 1.15) / 255
          // Transparent image edges keep the rotated crop out of the star field.
          const edge = Math.max(0, Math.min(1, (r - 0.98) / 0.25))
          data[i + 3] = 255 * (1 - edge * edge * (3 - 2 * edge))
          const k = lum ** 2 * (0.23 + 0.95 * r * r)
          for (let j = 0; j < 3; j++) data[i + j] = 255 * (1 - Math.exp(-k * (1.4 * b.tint[j] + 0.12 * k)))
        }
        c.putImageData(pixels, 0, 0)
        cache.set(b.seed, tile)
      }
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.rotation)
      ctx.scale(b.radius * b.long, b.radius * b.thin)
      ctx.rotate(b.seed * 3.1 + time * 0.024)
      ctx.globalAlpha = b.alpha
      const glow = ctx.createRadialGradient(0, 0, 0.9, 0, 0, 2.6)
      const rgb = b.tint.map((x) => Math.floor(255 * x)).join(',')
      glow.addColorStop(0, 'rgba(' + rgb + ',.37)')
      glow.addColorStop(0.23, 'rgba(' + rgb + ',.09)')
      glow.addColorStop(1, 'rgba(' + rgb + ',0)')
      ctx.fillStyle = glow
      ctx.fillRect(-3, -3, 6, 6)
      ctx.drawImage(cache.get(b.seed), -1.26, -1.26, 2.52, 2.52)
      const limb = ctx.createRadialGradient(0, 0, 0.87, 0, 0, 1.48)
      limb.addColorStop(0, 'rgba(' + rgb + ',0)')
      limb.addColorStop(0.21, 'rgba(' + rgb + ',.42)')
      limb.addColorStop(0.36, 'rgba(' + rgb + ',.15)')
      limb.addColorStop(1, 'rgba(' + rgb + ',0)')
      ctx.fillStyle = limb
      ctx.fillRect(-1.5, -1.5, 3, 3)
      ctx.restore()
    }
    drawHole(width, height, hole)
  }
}

export async function prepareSuns(canvas, backup, signal, room, markDirty) {
  let img = document.getElementById('solar-map')
  // Some browsers restrict texture sampling when the multi-file source is
  // opened from disk. The portable HTML uses an embedded image instead.
  const local = location.protocol === 'file:' && !img.src.startsWith('data:')
  if (
    local ||
    !(await img.decode().then(
      () => true,
      () => false,
    ))
  ) {
    img = document.createElement('canvas')
    img.width = img.height = 512
    const ctx = img.getContext('2d')
    const light = ctx.createRadialGradient(256, 256, 0, 256, 256, 228)
    light.addColorStop(0, '#712000')
    light.addColorStop(0.84, '#b72f05')
    light.addColorStop(0.89, '#ff823a')
    light.addColorStop(1, '#000')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 512, 512)
  }
  if (signal.aborted) return
  let render, portrait
  try {
    render = renderer(canvas, img, signal, room)
  } catch (err) {
    console.warn('Switching to 2D solar renderer.', err)
  }
  function switchToCanvas() {
    canvas.hidden = true
    backup.hidden = false
    portrait = null
    render = fallback(backup, img)
    markDirty()
  }
  if (!render) switchToCanvas()
  canvas.addEventListener('webglcontextlost', switchToCanvas, { signal })
  // The sky is bent around the hole once its picture is there.
  const sky = document.querySelector('.sky')
  sky
    .decode()
    .then(() => !signal.aborted && render.picture?.(sky))
    .catch(() => {})
  // The opening can play while the low-priority portrait is still loading.
  const photo = document.getElementById('stardust')
  photo
    .decode()
    .then(() => {
      if (signal.aborted || !render.portrait) return
      portrait = render.portrait(photo)
      markDirty()
    })
    .catch((err) => {
      if (!signal.aborted) console.warn('Using the still portrait where available.', err)
    })
  return {
    draw: (...args) => render(...args),
    fill: (gas) => render.fill?.(gas),
    get portrait() {
      return portrait
    },
    get specks() {
      return render.specks
    },
  }
}
