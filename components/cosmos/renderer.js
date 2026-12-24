/* A small WebGL2 renderer for one job: tens of thousands of glowing dots that
   change places, the threads between them, and one curved monitor. */
import * as glsl from './shaders.js'
import { POINT, LINE } from './shapes.js'
import { smooth } from './math.js'

const LENS = { near: 0.05, far: 40 }

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const float = gl.getExtension('EXT_color_buffer_float')
  const later = gl.getExtension('KHR_parallel_shader_compile')
  const smoothing = gl.getExtension('EXT_texture_filter_anisotropic')

  /* Programs. They compile one by one in the background, so the page keeps moving. */
  const programs = {}
  function program(name, vertex, fragment, define = '') {
    const p = gl.createProgram()
    const shaders = [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ].map(([kind, source]) => {
      const s = gl.createShader(kind)
      gl.shaderSource(s, source.replace('precision highp int;', 'precision highp int;\n' + define))
      gl.compileShader(s)
      gl.attachShader(p, s)
      return s
    })
    gl.linkProgram(p)
    programs[name] = { p, shaders, u: null }
  }
  const recipes = [
    ['dust', glsl.dustVertex, glsl.dustFragment],
    ['mask', glsl.dustVertex, glsl.maskFragment, '#define MASK'],
    ['sheen', glsl.dustVertex, glsl.sheenFragment, '#define SHEEN'],
    ['mote', glsl.moteVertex, glsl.dustFragment],
    ['thread', glsl.threadVertex, glsl.threadFragment],
    ['screen', glsl.screenVertex, glsl.screenFragment],
    ['haze', glsl.fullVertex, glsl.hazeFragment],
    ['copy', glsl.fullVertex, glsl.copyFragment],
    ['down', glsl.fullVertex, glsl.downFragment],
    ['up', glsl.fullVertex, glsl.upFragment],
    ['keep', glsl.fullVertex, glsl.keepFragment],
    ['finish', glsl.fullVertex, glsl.finishFragment],
  ]

  function settle(entry) {
    if (!gl.getProgramParameter(entry.p, gl.LINK_STATUS)) {
      const log = entry.shaders.map((s) => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(entry.p)
      throw new Error('Cosmos shader: ' + log)
    }
    entry.shaders.forEach((s) => gl.deleteShader(s))
    const find = {}
    const total = gl.getProgramParameter(entry.p, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < total; i++) {
      const { name } = gl.getActiveUniform(entry.p, i)
      find[name.replace('[0]', '')] = gl.getUniformLocation(entry.p, name)
    }
    entry.u = find
  }
  async function ready(wait) {
    for (const recipe of recipes) {
      program(...recipe)
      await wait()
    }
    const list = Object.values(programs)
    if (later) while (!list.every((e) => gl.getProgramParameter(e.p, later.COMPLETION_STATUS_KHR))) await wait()
    for (const entry of list) {
      settle(entry)
      await wait()
    }
  }
  let u = null
  function take(name) {
    gl.useProgram(programs[name].p)
    u = programs[name].u
  }
  const f1 = (n, v) => u[n] && gl.uniform1f(u[n], v)
  const f2 = (n, a, b) => u[n] && gl.uniform2f(u[n], a, b)
  const f3 = (n, v) => u[n] && gl.uniform3f(u[n], v[0], v[1], v[2])
  const f4 = (n, a, b, c, d) => u[n] && gl.uniform4f(u[n], a, b, c, d)
  const sampler = (n, unit) => u[n] && gl.uniform1i(u[n], unit)

  /* Geometry */
  const buffer = (data, target = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer()
    gl.bindBuffer(target, b)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return b
  }
  const quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]))
  const strip = buffer(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]))
  const corner = (from) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, from)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }
  const none = gl.createVertexArray(),
    motes = gl.createVertexArray(),
    dust = gl.createVertexArray()
  gl.bindVertexArray(motes)
  corner(quad)
  gl.bindVertexArray(dust)
  corner(quad)
  for (let i = 1; i < 10; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribDivisor(i, 1)
  }
  const forms = new Map()
  let bound = ''
  function attach(first, form) {
    gl.bindBuffer(gl.ARRAY_BUFFER, form.points)
    gl.vertexAttribPointer(first, 4, gl.SHORT, true, POINT, 0)
    if (first === 9) return
    gl.vertexAttribPointer(first + 1, 3, gl.BYTE, true, POINT, 8)
    gl.vertexAttribPointer(first + 2, 4, gl.UNSIGNED_BYTE, true, POINT, 12)
    gl.vertexAttribPointer(first + 3, 4, gl.UNSIGNED_BYTE, true, POINT, 16)
  }
  function bind(a, b) {
    gl.bindVertexArray(dust)
    const key = a + '>' + b
    if (key === bound) return
    bound = key
    attach(1, forms.get(a))
    attach(5, forms.get(b))
    attach(9, forms.get('scatter') ?? forms.get(b))
  }
  function upload(form) {
    if (forms.has(form.name)) return
    gl.bindVertexArray(null)
    const entry = { count: form.count, points: buffer(form.points), segments: form.segments, threads: null }
    if (form.segments) {
      entry.threads = gl.createVertexArray()
      gl.bindVertexArray(entry.threads)
      corner(strip)
      gl.bindBuffer(gl.ARRAY_BUFFER, (entry.lines = gl.createBuffer()))
      gl.bufferData(gl.ARRAY_BUFFER, form.lines, gl.STATIC_DRAW)
      const parts = [
        [3, gl.FLOAT, false, 0],
        [3, gl.FLOAT, false, 12],
        [4, gl.UNSIGNED_BYTE, true, 24],
        [2, gl.SHORT, true, 28],
        [4, gl.UNSIGNED_BYTE, false, 32],
      ]
      parts.forEach(([size, type, norm, at], i) => {
        gl.enableVertexAttribArray(i + 1)
        gl.vertexAttribPointer(i + 1, size, type, norm, LINE, at)
        gl.vertexAttribDivisor(i + 1, 1)
      })
      gl.bindVertexArray(null)
    }
    forms.set(form.name, entry)
    if (form.name === 'scatter') bound = ''
  }

  /* The monitor: a bent sheet, and the picture on it. */
  let sheet = null,
    picture = null
  function monitor(place, image) {
    const columns = 40,
      data = [],
      index = []
    for (let i = 0; i <= columns; i++)
      for (const v of [-1, 1]) {
        const at = (i / columns) * 2 - 1
        data.push(at, v, ...place(at, v))
      }
    for (let i = 0; i < columns; i++) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    sheet = { vao: gl.createVertexArray(), size: index.length }
    gl.bindVertexArray(sheet.vao)
    buffer(new Float32Array(data))
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8)
    buffer(new Uint16Array(index), gl.ELEMENT_ARRAY_BUFFER)
    gl.bindVertexArray(null)
    picture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, picture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (smoothing)
      gl.texParameterf(
        gl.TEXTURE_2D,
        smoothing.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(smoothing.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      )
  }

  /* The last row of pixels of another canvas, so that this picture can carry on from it. */
  const ROW = 512
  let row = null
  function follow(source) {
    if (row?.broken || !source.width || source.height < 2) return
    const look = (near) => {
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR)
    }
    gl.activeTexture(gl.TEXTURE0)
    const first = !row
    if (first) {
      const sides = [0, 1].map(() => {
        const tex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, ROW, 1)
        look()
        const fbo = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.generateMipmap(gl.TEXTURE_2D)
        return { tex, fbo, w: ROW, h: 1 }
      })
      row = { sides, raw: gl.createTexture(), broken: false }
      while (gl.getError());
    }
    gl.bindTexture(gl.TEXTURE_2D, row.raw)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, source.height - 2)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, source.width, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    if (first && gl.getError()) {
      row.broken = true
      return
    }
    look()
    gl.generateMipmap(gl.TEXTURE_2D)
    row.sides.reverse()
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(none)
    onto(row.sides[0])
    take('keep')
    read(0, row.raw)
    read(1, row.sides[1].tex)
    sampler('fresh', 0)
    sampler('old', 1)
    f1('level', Math.max(0, Math.log2(source.width / ROW)))
    pass()
    read(0, row.sides[0].tex)
    gl.generateMipmap(gl.TEXTURE_2D)
  }

  /* Drawing surfaces */
  let W = 0,
    H = 0,
    dense = 1,
    scene = null,
    haze = null,
    glow = []
  function surface(w, h, depth) {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texStorage2D(gl.TEXTURE_2D, 1, float ? gl.R11F_G11F_B10F : gl.RGBA8, w, h)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.LINEAR)
    const fbo = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    let ground = null
    if (depth) {
      ground = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, ground)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h)
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
      for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.NEAREST)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, ground, 0)
    }
    return { tex, fbo, ground, w, h }
  }
  function free(s) {
    if (!s) return
    gl.deleteTexture(s.tex)
    gl.deleteFramebuffer(s.fbo)
    if (s.ground) gl.deleteTexture(s.ground)
  }
  function resize(w, h, scale) {
    dense = scale
    if (w === W && h === H) return
    W = w
    H = h
    canvas.width = w
    canvas.height = h
    ;[scene, haze, ...glow].forEach(free)
    scene = surface(w, h, true)
    const small = Math.max(3, Math.round(h / 190))
    haze = surface(Math.ceil(w / small), Math.ceil(h / small))
    glow = []
    for (let i = 1; i <= 6; i++) glow.push(surface(Math.max(2, w >> i), Math.max(2, h >> i)))
  }
  function onto(target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null)
    gl.viewport(0, 0, target ? target.w : W, target ? target.h : H)
  }
  function read(unit, tex) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
  }
  const pass = () => gl.drawArrays(gl.TRIANGLES, 0, 3)

  const groups = new Float32Array(144)
  function draw(s) {
    const { to } = s,
      from = s.from ?? to
    const a = forms.get(from.form),
      b = forms.get(to.form)
    groups.set(from.groups, 0)
    groups.set(to.groups, 72)
    const [fx, fy] = s.focal
    const common = () => {
      f4('lens', fx, fy, LENS.near, LENS.far)
      f2('pixels', W, H)
      f4('look', s.look.focus, s.look.aperture, s.look.dot, s.look.gain)
      f1('least', 0.72 * dense)
      f1('shutter', s.shutter)
      if (u.groups) gl.uniform4fv(u.groups, groups)
    }
    const count = b ? Math.floor(b.count * s.share) : 0
    // A form hides what is behind it. As it falls apart its surface thins out, dot by dot.
    const m = s.morph[0],
      whole = m < 0.5 ? 1 - smooth(0, 0.3, m) : smooth(0.7, 1, m),
      cover = (m < 0.5 ? from : to).cover * whole
    let setDust = null
    if (a && b)
      setDust = () => {
        common()
        gl.uniformMatrix4fv(u.viewA, false, from.views)
        gl.uniformMatrix4fv(u.viewB, false, to.views)
        gl.uniformMatrix4fv(u.viewS, false, s.scatter)
        f4('shift', s.shift[0], s.shift[1], s.shift[2], s.shift[3])
        f2('morph', s.morph[0], s.morph[1])
        f2('clock', s.time, s.before)
        f4('pointer', s.pointer[0], s.pointer[1], s.pointer[2], W / H)
        f4('state', from.rise, to.rise, Math.max(from.pulse, to.pulse), s.wander)
        f3('veil', s.veil)
        f1('cover', cover)
        f4('lamp', s.lamp.at[0], s.lamp.at[1], s.lamp.at[2], s.lamp.power)
        f3('lampTint', s.lamp.tint)
      }

    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    const screen = sheet && s.screen && s.screen.here > 0.004
    if (screen) {
      // The builder blocks the light of the monitor. Their outline is drawn small, on a surface that is free at this point.
      onto(glow[1])
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (setDust && cover > 0) {
        bind(from.form, to.form)
        take('mask')
        setDust()
        f2('fore', 0.3, 1)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count >> 1)
      }
    }
    gl.bindVertexArray(none)
    onto(haze)
    take('haze')
    f4('frame', W / H, s.time, s.haze.x, s.haze.y)
    f4('air', s.haze.travel, s.haze.roll, s.haze.density, s.haze.rush)
    f3('hueA', s.haze.a)
    f3('hueB', s.haze.b)
    f3('hueC', s.haze.c)
    pass()

    onto(scene)
    gl.depthMask(true)
    gl.clearDepth(1)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    take('copy')
    read(0, haze.tex)
    sampler('tex', 0)
    pass()

    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    if (screen) {
      take('screen')
      common()
      gl.uniformMatrix4fv(u.view, false, s.screen.view)
      f2('shift', s.shift[0], s.shift[1])
      f4('glass', s.screen.boot, s.screen.light, s.time, s.screen.near)
      f1('here', s.screen.here)
      read(1, glow[1].tex)
      sampler('shade', 1)
      read(0, picture)
      sampler('picture', 0)
      gl.bindVertexArray(sheet.vao)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.drawElements(gl.TRIANGLES, sheet.size, gl.UNSIGNED_SHORT, 0)
      gl.disable(gl.BLEND)
    }

    if (setDust) {
      bind(from.form, to.form)
      if (cover > 0) {
        take('mask')
        setDust()
        f2('fore', screen ? 0.3 : 99, 0)
        gl.colorMask(false, false, false, false)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count >> 1)
        gl.colorMask(true, true, true, true)
      }
      gl.depthMask(false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      take('dust')
      setDust()
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)

      take('thread')
      common()
      f1('thick', dense)
      for (const [part, form, offset] of s.from
        ? [
            [from, a, 0],
            [to, b, 6],
          ]
        : [[to, b, 6]]) {
        if (!form.threads || part.reveal <= 0.002) continue
        gl.uniformMatrix4fv(u.view, false, part.views.subarray(0, 16))
        f2('shift', s.shift[0], s.shift[1])
        f4('play', s.time, part.reveal, part.drawn, part.order)
        f1('hop', part.hop)
        f1('offset', offset)
        gl.bindVertexArray(form.threads)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, form.segments)
      }
    }
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    take('mote')
    common()
    f4('look', s.motes.focus, s.motes.aperture, s.motes.size, s.motes.gain)
    f1('shutter', s.motes.shutter)
    gl.uniform4fv(u.drift, s.motes.now)
    gl.uniform4fv(u.drift0, s.motes.before)
    f3('hueA', s.motes.a)
    f3('hueB', s.motes.b)
    f1('clock', s.time)
    f1('fade', s.motes.fade)
    gl.bindVertexArray(motes)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.motes.count)

    // Glow: shrink step by step, then add each step back on the way up.
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(none)
    take('down')
    sampler('tex', 0)
    let source = scene
    glow.forEach((level, i) => {
      onto(level)
      read(0, source.tex)
      gl.uniform3f(u.texel, 1 / source.w, 1 / source.h, i === 0 ? 1 : 0)
      pass()
      source = level
    })
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    // Finished forms get a soft skin, added at a quarter of the size.
    const sheen = (m < 0.5 ? from : to).sheen * whole
    if (setDust && cover > 0 && sheen > 0.01) {
      onto(glow[1])
      gl.bindVertexArray(dust)
      take('sheen')
      setDust()
      f1('sheen', sheen)
      f1('wide', m < 0.5 ? from.cover * from.skin : to.cover * to.skin)
      read(0, scene.ground)
      sampler('ground', 0)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count >> 1)
      gl.bindVertexArray(none)
    }
    take('up')
    sampler('tex', 0)
    for (let i = glow.length - 2; i >= 0; i--) {
      onto(glow[i])
      read(0, glow[i + 1].tex)
      gl.uniform3f(u.texel, 0.5 / glow[i + 1].w, 0.5 / glow[i + 1].h, 0.92)
      pass()
    }
    gl.disable(gl.BLEND)
    onto(null)
    take('finish')
    const joined = row && !row.broken && s.join
    read(0, scene.tex)
    read(1, glow[0].tex)
    read(2, joined ? row.sides[0].tex : glow[0].tex)
    sampler('scene', 0)
    sampler('bloom', 1)
    sampler('edge', 2)
    if (joined) f4('join', ...s.join)
    else f4('join', 0, 0, 0, 1)
    f4('film', s.film.glow, s.film.exposure, s.film.split, s.time)
    f4('frame', W / H, s.haze.x, s.haze.y, s.film.fade)
    pass()
  }

  return {
    gl,
    ready,
    upload,
    monitor,
    follow,
    resize,
    draw,
    has: (name) => forms.has(name),
    get size() {
      return [W, H]
    },
    dispose() {
      ;[scene, haze, ...glow].forEach(free)
      for (const f of forms.values()) {
        gl.deleteBuffer(f.points)
        if (f.lines) gl.deleteBuffer(f.lines)
        if (f.threads) gl.deleteVertexArray(f.threads)
      }
      for (const e of Object.values(programs)) gl.deleteProgram(e.p)
      if (picture) gl.deleteTexture(picture)
      if (row) [row.raw, ...row.sides.map((s) => s.tex)].forEach((t) => gl.deleteTexture(t))
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
