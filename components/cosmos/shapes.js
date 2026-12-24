/* Every form the dust takes, written as plain point and line data.
   Runs inside shapes.worker.js, so nothing here may touch the page.

   A point is 20 bytes: position and size, normal, colour and energy, and tags.
   All forms share one shuffled order. The first half of a buffer is therefore an
   even, thinner copy of the whole form, and slower machines simply draw less. */

export const POINT = 20
export const LINE = 36

const TAU = Math.PI * 2
const { sin, cos, sqrt, abs, min, max, floor, exp, PI } = Math
// Many times faster than Math.hypot, which guards against sizes that never occur here.
const hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z)
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

const ICE = [224, 239, 255]
const SKY = [134, 188, 255]
const AZURE = [56, 122, 252]
const DEEP = [28, 64, 196]
const VIOLET = [142, 122, 255]
const TEAL = [96, 232, 214]
const AMBER = [255, 146, 66]
const GOLD = [255, 204, 128]
const ROSE = [255, 128, 138]
const blend = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

function generator(seed) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.gauss = () => sqrt(-2 * Math.log(1 - next())) * cos(TAU * next())
  next.pick = (list) => list[floor(next() * list.length)]
  next.sphere = () => {
    const y = next() * 2 - 1,
      a = next() * TAU,
      q = sqrt(1 - y * y)
    return [q * cos(a), y, q * sin(a)]
  }
  return next
}

const lattice = (i, j, k) => {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
function noise(x, y, z) {
  const i = floor(x),
    j = floor(y),
    k = floor(z)
  let u = x - i,
    v = y - j,
    w = z - k
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  w = w * w * (3 - 2 * w)
  const row = (b, c) => lerp(lattice(i, j + b, k + c), lattice(i + 1, j + b, k + c), u)
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w)
}
// Each component ignores its own axis, so the flow has no sources or sinks.
const flow = (x, y, z) => [
  sin(y * 1.7 + z * 1.3) + cos(z * 2.3 - y * 0.7),
  sin(z * 1.9 + x * 1.1) + cos(x * 2.1 - z * 0.9),
  sin(x * 1.6 + y * 1.4) + cos(y * 2.2 - x * 0.8),
]

class Cloud {
  constructor(size, r) {
    this.size = size
    this.n = 0
    this.r = r
    this.p = new Float32Array(size * 3)
    this.d = new Float32Array(size * 3)
    this.s = new Float32Array(size)
    this.c = new Uint8ClampedArray(size * 4)
    this.k = new Uint8ClampedArray(size * 4)
  }
  // energy 1 is a normal dot. solid dots hide what is behind them, loose ones drift.
  add(x, y, z, normal, colour, energy = 1, size = 1, { group = 0, solid = 0, loose = 0, kind = 0 } = {}) {
    if (this.n >= this.size) return
    const i = this.n++,
      j = i * 3,
      k = i * 4
    this.p[j] = x
    this.p[j + 1] = y
    this.p[j + 2] = z
    this.d[j] = normal[0]
    this.d[j + 1] = normal[1]
    this.d[j + 2] = normal[2]
    this.s[i] = size
    this.c[k] = colour[0]
    this.c[k + 1] = colour[1]
    this.c[k + 2] = colour[2]
    this.c[k + 3] = energy * 64
    this.k[k] = group
    this.k[k + 1] = solid * 255
    this.k[k + 2] = loose * 255
    this.k[k + 3] = kind
  }
  // Repeats random dots until every form has exactly the same number.
  fill() {
    const { r } = this,
      had = this.n
    while (this.n < this.size) {
      const a = floor(r() * had),
        i = this.n++
      for (let q = 0; q < 3; q++) {
        this.p[i * 3 + q] = this.p[a * 3 + q] + (r() - 0.5) * 0.012
        this.d[i * 3 + q] = this.d[a * 3 + q]
      }
      this.s[i] = this.s[a]
      for (let q = 0; q < 4; q++) {
        this.c[i * 4 + q] = this.c[a * 4 + q]
        this.k[i * 4 + q] = this.k[a * 4 + q]
      }
    }
    return this
  }
}

class Lines {
  constructor() {
    this.list = []
  }
  // from and to place the piece on its path, 0 to 1. Style: 0 still, 1 pulse, 2 drawn by scrolling.
  add(a, b, colour, alpha = 0.5, from = 0, to = 1, { group = 0, style = 0, seed = 0, width = 1 } = {}) {
    this.list.push([a, b, colour, alpha, from, to, group, style, seed, width])
  }
  curve(at, pieces, colour, alpha, options = {}) {
    let last = at(0)
    for (let i = 1; i <= pieces; i++) {
      const p = at(i / pieces)
      this.add(last, p, colour, alpha, (i - 1) / pieces, i / pieces, options)
      last = p
    }
  }
}

/* ---------- Sculpting: soft unions of simple solids, sampled evenly ---------- */

const limb = (a, b, ra, rb = ra, blendBy = 0.03, tone) => ({ t: 0, a, b, ra, rb, k: blendBy, tone })
const blob = (c, s, blendBy = 0.03, tone) => ({ t: 1, c, s, k: blendBy, tone })
const slab = (c, h, round = 0.01, blendBy = 0.005, tone, tilt = 0) => ({
  t: 2,
  c,
  h,
  round,
  k: blendBy,
  tone,
  cs: cos(tilt),
  sn: sin(tilt),
})

function distance(o, x, y, z) {
  if (o.t === 0) {
    const ax = o.a[0],
      ay = o.a[1],
      az = o.a[2]
    const bx = o.b[0] - ax,
      by = o.b[1] - ay,
      bz = o.b[2] - az
    const px = x - ax,
      py = y - ay,
      pz = z - az
    const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))
    return hypot(px - bx * h, py - by * h, pz - bz * h) - lerp(o.ra, o.rb, h)
  }
  const px = x - o.c[0]
  let py = y - o.c[1],
    pz = z - o.c[2]
  if (o.t === 1) {
    const a = o.s[0],
      b = o.s[1],
      c = o.s[2]
    const k = hypot(px / a, py / b, pz / c)
    const q = hypot(px / (a * a), py / (b * b), pz / (c * c))
    return q < 1e-6 ? -min(a, b, c) : (k * (k - 1)) / q
  }
  const ty = py * o.cs + pz * o.sn
  pz = pz * o.cs - py * o.sn
  py = ty
  const qx = abs(px) - o.h[0] + o.round,
    qy = abs(py) - o.h[1] + o.round,
    qz = abs(pz) - o.h[2] + o.round
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - o.round
}
function field(parts, x, y, z) {
  let d = 9
  for (let i = 0; i < parts.length; i++) {
    const e = distance(parts[i], x, y, z),
      k = parts[i].k
    const h = max(k - abs(d - e), 0) / k
    d = min(d, e) - h * h * k * 0.25
  }
  return d
}

// Random positions in a thin shell around the surface, pulled onto it: an even coat of dots.
// A coarse grid leaves out empty space first, and keeps for each cell only the parts that can
// reach it. Asking every part about every position would take several times as long.
function coat(parts, count, r, lay) {
  const low = [9, 9, 9],
    high = [-9, -9, -9]
  const grow = (p, by) => {
    for (let q = 0; q < 3; q++) {
      low[q] = min(low[q], p[q] - by[q])
      high[q] = max(high[q], p[q] + by[q])
    }
  }
  for (const o of parts) {
    if (o.t === 0) {
      grow(o.a, [o.ra, o.ra, o.ra])
      grow(o.b, [o.rb, o.rb, o.rb])
    } else if (o.t === 1) grow(o.c, o.s)
    else grow(o.c, o.cs === 1 ? o.h : [o.h[0], max(o.h[1], o.h[2]), max(o.h[1], o.h[2])])
  }
  const shell = 0.02,
    e = 0.0012,
    side = 0.05
  // Half the diagonal of a cell, and some room because the distances are not exact.
  const around = shell + side * 0.87 + 0.015
  const reach = around + 1.6 * max(...parts.map((o) => o.k))
  const cells = []
  for (let x = low[0] - shell; x < high[0] + shell; x += side)
    for (let y = low[1] - shell; y < high[1] + shell; y += side)
      for (let z = low[2] - shell; z < high[2] + shell; z += side) {
        const mid = [x + side / 2, y + side / 2, z + side / 2]
        if (abs(field(parts, ...mid)) < around)
          cells.push({ x, y, z, parts: parts.filter((o) => distance(o, ...mid) < reach) })
      }
  let made = 0
  for (let tries = 0; made < count && tries < count * 90; tries++) {
    const cell = r.pick(cells),
      close = cell.parts
    let x = cell.x + r() * side,
      y = cell.y + r() * side,
      z = cell.z + r() * side
    let d = field(close, x, y, z)
    if (abs(d) > shell) continue
    let gx = 0,
      gy = 0,
      gz = 0
    for (let step = 0; step < 3; step++) {
      const a = field(close, x + e, y - e, z - e),
        b = field(close, x - e, y - e, z + e),
        c = field(close, x - e, y + e, z - e),
        f = field(close, x + e, y + e, z + e)
      gx = a - b - c + f
      gy = -a - b + c + f
      gz = -a + b - c + f
      const l = hypot(gx, gy, gz) || 1
      gx /= l
      gy /= l
      gz /= l
      if (step === 2) break
      x -= gx * d
      y -= gy * d
      z -= gz * d
      d = field(close, x, y, z)
    }
    if (abs(d) > 0.004) continue
    let near = close[0],
      best = 9
    for (const o of close) {
      const v = distance(o, x, y, z)
      if (v < best) {
        best = v
        near = o
      }
    }
    lay(x, y, z, [gx, gy, gz], near.tone, made++)
  }
  return made
}

const pair = (make) => [make(-1), make(1)]

/* ---------- Forms ---------- */

// Threads of loose dust: the state between two forms.
function scatter(n, r) {
  const c = new Cloud(n, r)
  while (c.n < n) {
    const v = r.sphere(),
      q = 0.5 + 2.3 * r() ** 0.55
    let x = v[0] * q * 1.25,
      y = v[1] * q * 0.8,
      z = v[2] * q
    for (let i = 0; i < 9; i++) {
      const f = flow(x * 0.8, y * 0.8, z * 0.8)
      x += f[0] * 0.035
      y += f[1] * 0.035
      z += f[2] * 0.035
    }
    const t = r()
    c.add(x, y, z, v, blend(DEEP, t > 0.9 ? ICE : SKY, t), 0.35 + r() ** 6 * 2, 0.7 + r() ** 4 * 1.6, {
      loose: 0.9,
    })
  }
  return { cloud: c }
}

function galaxy(n, r) {
  const c = new Cloud(n, r)
  const wind = 1 / Math.tan((17.5 * PI) / 180)
  const arm = (q, turn) => turn + Math.log(q / 0.2) * wind
  const up = [0, 1, 0]
  const radius = () => clamp(0.26 - Math.log(1 - r() * 0.93) * 0.66, 0.2, 2.25)
  const knots = Array.from({ length: 74 }, () => {
    const q = 0.42 + r() * 1.6,
      side = r() < 0.8 ? floor(r() * 2) * PI : PI / 2 + floor(r() * 2) * PI
    const a = arm(q, side) + r.gauss() * 0.05
    return { x: cos(a) * q, z: sin(a) * q, w: 0.018 + r() * 0.045, warm: r() < 0.3 }
  })
  while (c.n < n) {
    const kind = r()
    if (kind < 0.17) {
      const q = abs(r.gauss()) * 0.17,
        v = r.sphere()
      const heat = exp(-q * 5)
      c.add(v[0] * q * 1.25, v[1] * q * 0.62, v[2] * q * 1.25, v, blend(blend(ROSE, VIOLET, r()), [255, 214, 170], heat), 0.2 + heat * 0.34, 0.85)
    } else if (kind < 0.7) {
      const main = r() < 0.77,
        q = radius()
      const a = arm(q, (main ? 0 : PI / 2) + floor(r() * 2) * PI)
      const off = r.gauss() * (0.035 + 0.075 * q) * (main ? 1 : 1.4)
      const x = cos(a) * q + cos(a + 0.3) * off,
        z = sin(a) * q + sin(a + 0.3) * off
      const lane = noise(x * 6, 3, z * 6)
      const t = clamp(1.15 - q * 0.5 - abs(off) * 4 + lane * 0.3)
      const warm = noise(x * 1.7 + 9, 1, z * 1.7)
      // The arms crowd together near the middle, so each dot there is dimmer and warmer.
      const out = smooth(0.15, 1.15, q)
      const hue = blend(blend(DEEP, VIOLET, smooth(0.45, 0.8, warm)), blend([255, 206, 168], ICE, out), t)
      c.add(x, r.gauss() * (0.016 + 0.03 * exp(-q)), z, up, hue, (0.3 + t * 0.95) * lerp(0.2, 1, out), 0.75 + r() ** 8 * 2.4, {
        loose: 0.12,
      })
    } else if (kind < 0.83) {
      const k = r.pick(knots)
      c.add(
        k.x + r.gauss() * k.w,
        r.gauss() * k.w * 0.5,
        k.z + r.gauss() * k.w,
        up,
        k.warm ? blend(ROSE, ICE, r() * 0.7) : blend(SKY, ICE, r()),
        1.3,
        0.8 + r() ** 6 * 2.6,
        { loose: 0.1 },
      )
    } else {
      const q = 0.3 + 2.4 * sqrt(r()),
        a = r() * TAU
      c.add(cos(a) * q, r.gauss() * 0.05 * (1 + q), sin(a) * q, up, blend(DEEP, SKY, r()), 0.24 + r() ** 9 * 2.6, 0.8, {
        loose: 0.3,
        kind: 3,
      })
    }
  }
  return { cloud: c }
}

function brain(n, r, { brain: data }) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const half = floor(data.byteLength / 6)
  const place = new Uint32Array(data, 0, half),
    facing = new Uint16Array(data, half * 4, half)
  const count = min(half, floor(n * 0.4))
  const surface = []
  let stem = [0, 0, 0],
    stems = 0
  for (let i = 0; i < count; i++) {
    const v = place[i],
      a = facing[i]
    const x = ((v & 2047) / 2047) * 2.9 - 1.45,
      y = (((v >>> 11) & 2047) / 2047) * 2.9 - 1.45,
      z = ((v >>> 22) / 1023) * 1.2
    let nx = ((a & 63) / 63) * 2 - 1,
      ny = (((a >> 6) & 63) / 63) * 2 - 1
    const nz = 1 - abs(nx) - abs(ny)
    if (nz < 0) {
      const t = nx
      nx = (1 - abs(ny)) * (nx < 0 ? -1 : 1)
      ny = (1 - abs(t)) * (ny < 0 ? -1 : 1)
    }
    const l = hypot(nx, ny, nz)
    const crest = (a >> 12) / 15
    if (y < -1.08) {
      stem = [stem[0] + x, stem[1] + y, 0]
      stems++
    }
    for (const side of [1, -1]) {
      const zone = noise(x * 1.5 + 7, y * 1.5, z * side * 1.5 + 3)
      const front = smooth(-0.55, 0.5, x + (zone - 0.5) * 0.9)
      const tint = blend(blend(DEEP, AZURE, crest), blend(AZURE, ICE, crest ** 0.8), front * 0.75 + zone * 0.25)
      const node = r() < 0.02 && crest > 0.6
      const p = [x, y + 0.08, z * side],
        m = [nx / l, ny / l, (nz / l) * side],
        lift = node ? 0.02 : 0
      c.add(
        p[0] + m[0] * lift,
        p[1] + m[1] * lift,
        p[2] + m[2] * lift,
        m,
        node ? (r() < 0.3 ? GOLD : ICE) : tint,
        node ? 2.6 : 0.14 + crest * crest * (1.15 + front * 0.35),
        node ? 1.7 + r() * 0.8 : 0.85 + r() * 0.35,
        { solid: 1, kind: 1 },
      )
      if (crest > 0.8 && y > -0.45) surface.push(p)
    }
  }
  stem = stems ? [stem[0] / stems, stem[1] / stems + 0.08, 0] : [-0.2, -1.1, 0]
  // Nerve fibres leave the brainstem and unwind below it.
  const fibre = (k, u) => {
    const a = 2.6 + u * 3.5 + k * 0.05,
      q = 0.03 + (0.7 + 0.016 * k) * u ** 1.45
    return [
      stem[0] - 0.1 * u + (cos(a) + 0.86) * q * 0.95,
      stem[1] + 0.13 - 0.45 * sin(min(1, u * 1.7) * PI * 0.5) - 0.1 * u + 0.05 * sin(u * 9 + k),
      sin(a) * q * 0.9 + 0.07 * sin(k * 2.4) * (1 - u),
    ]
  }
  const fibres = floor(n * 0.1)
  for (let i = 0; i < fibres; i++) {
    const k = floor(r() * 30),
      u = 0.04 + 0.96 * r(),
      p = fibre(k, u)
    const w = 0.004 + 0.016 * u
    c.add(
      p[0] + r.gauss() * w,
      p[1] + r.gauss() * w,
      p[2] + r.gauss() * w,
      [0, 1, 0],
      blend(blend(SKY, ICE, r()), DEEP, u * 0.9 + r() * 0.1),
      0.12 + 0.8 * smooth(0.02, 0.4, u) * (1 - u),
      0.8 + r() ** 8 * 2,
      { loose: 0.1 + 0.25 * u, kind: 1 },
    )
  }
  for (let k = 0; k < 30; k += 3) {
    lines.curve((u) => fibre(k, u), 26, SKY, 0.2, { style: 1, seed: k * 8 })
  }
  while (c.n < n) {
    const a = r() * TAU,
      q = 1.55 + abs(r.gauss()) * 0.42
    c.add(cos(a) * q, r.gauss() * 0.09 - 0.05, sin(a) * q, [0, 1, 0], blend(DEEP, SKY, r()), 0.25 + r() ** 8 * 2.4, 0.8 + r() ** 6 * 1.4, {
      loose: 0.4,
      kind: 3,
    })
  }
  // Signals hop between ridges just above the surface.
  for (let i = 0, made = 0; i < 4000 && made < 54; i++) {
    const a = r.pick(surface),
      b = r.pick(surface)
    const gap = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    if (gap < 0.28 || gap > 0.85 || a[2] * b[2] < 0) continue
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
    const l = hypot(...m)
    if (l < 0.55) continue
    const lift = 1 + (0.12 + gap * 0.38) / l
    const at = (u) => {
      const v = 1 - u
      return [0, 1, 2].map((q) => v * v * a[q] + 2 * u * v * m[q] * lift + u * u * b[q])
    }
    lines.curve(at, 13, made % 7 === 0 ? GOLD : SKY, 0.3, { style: 1, seed: floor(r() * 255) })
    made++
  }
  return { cloud: c, lines }
}

/* The five regular solids. Plato took them for the parts everything is made of. */
const GOLDEN = (1 + sqrt(5)) / 2
function regular() {
  const g = GOLDEN,
    f = 1 / g
  const signs = [-1, 1]
  const tetra = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ]
  const cube = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])))
  const octa = [0, 1, 2].flatMap((q) => signs.map((v) => [0, 1, 2].map((k) => (k === q ? v : 0))))
  const icosa = signs.flatMap((a) =>
    signs.flatMap((b) => [
      [0, a, b * g],
      [a, b * g, 0],
      [b * g, 0, a],
    ]),
  )
  const dodeca = [
    ...cube,
    ...signs.flatMap((a) =>
      signs.flatMap((b) => [
        [0, a * f, b * g],
        [a * f, b * g, 0],
        [b * g, 0, a * f],
      ]),
    ),
  ]
  return [
    [tetra, 3],
    [cube, 4],
    [octa, 3],
    [icosa, 3],
    [dodeca, 5],
  ].map(([points, corners]) => {
    const l = hypot(...points[0])
    const v = points.map((p) => p.map((q) => q / l))
    const gap = (a, b) => hypot(v[a][0] - v[b][0], v[a][1] - v[b][1], v[a][2] - v[b][2])
    let side = 9
    for (let i = 1; i < v.length; i++) side = min(side, gap(0, i))
    const edges = []
    for (let i = 0; i < v.length; i++)
      for (let j = i + 1; j < v.length; j++) if (gap(i, j) < side * 1.01) edges.push([i, j])
    // A face is the set of corners that are furthest along its own normal.
    const faces = new Map()
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    for (const [i, j] of edges)
      for (let k = 0; k < v.length; k++) {
        if (k === i || k === j || !edges.some(([a, b]) => (a === j && b === k) || (a === k && b === j))) continue
        let m = cross(
          [0, 1, 2].map((q) => v[j][q] - v[i][q]),
          [0, 1, 2].map((q) => v[k][q] - v[j][q]),
        )
        const len = hypot(...m)
        const s = dot(m, v[i]) < 0 ? -1 : 1
        m = m.map((q) => (q / len) * s)
        const top = max(...v.map((p) => dot(p, m)))
        const set = v.map((p, at) => (dot(p, m) > top - 1e-4 ? at : -1)).filter((at) => at >= 0)
        if (set.length === corners) faces.set(set.join(), { set, m })
      }
    return { v, edges, faces: [...faces.values()] }
  })
}
export const SOLIDS = [
  { at: [-1.32, 0.5, 0.05], size: 0.44, tint: SKY },
  { at: [-0.62, -0.62, 0.42], size: 0.45, tint: AZURE },
  { at: [0.02, 0.52, -0.1], size: 0.47, tint: GOLD },
  { at: [0.68, -0.55, 0.4], size: 0.47, tint: AZURE },
  { at: [1.36, 0.53, 0.0], size: 0.5, tint: SKY },
]
function solids(n, r) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const shapes = regular()
  const share = floor((n * 0.86) / 5)
  SOLIDS.forEach(({ at, size, tint }, g) => {
    const { v, edges, faces } = shapes[g],
      group = g + 1
    const world = (p, k = 1) => [at[0] + p[0] * size * k, at[1] + p[1] * size * k, at[2] + p[2] * size * k]
    for (const [a, b] of edges) {
      lines.add(world(v[a]), world(v[b]), blend(tint, ICE, 0.4), 0.85, 0, 1, { group, width: 1.7 })
      lines.add(world(v[a], 0.52), world(v[b], 0.52), tint, 0.3, 0, 1, { group })
    }
    v.forEach((p) => lines.add(world(p), world(p, 0.52), tint, 0.24, 0, 1, { group }))
    for (let i = 0; i < share; i++) {
      const pick = r()
      if (pick < 0.44) {
        const [a, b] = r.pick(edges),
          t = r(),
          w = 0.011
        const p = [0, 1, 2].map((q) => lerp(v[a][q], v[b][q], t) + r.gauss() * w)
        const l = hypot(...p)
        c.add(...world(p), [p[0] / l, p[1] / l, p[2] / l], blend(tint, ICE, 0.35 + r() * 0.65), 0.9, 0.85 + r() ** 9 * 1.8, {
          group,
        })
      } else if (pick < 0.84) {
        // Fan the face into triangles around its middle.
        const { set, m } = r.pick(faces)
        const mid = [0, 1, 2].map((q) => set.reduce((s, k) => s + v[k][q], 0) / set.length)
        const a = r.pick(set)
        const next = edges.filter(([x, y]) => (x === a && set.includes(y)) || (y === a && set.includes(x)))
        const e = r.pick(next),
          b = e[0] === a ? e[1] : e[0]
        let s = r(),
          t = r()
        if (s + t > 1) {
          s = 1 - s
          t = 1 - t
        }
        const p = [0, 1, 2].map((q) => mid[q] + (v[a][q] - mid[q]) * s + (v[b][q] - mid[q]) * t)
        const rim = s + t
        c.add(...world(p), m, blend(DEEP, tint, 0.35 + rim * 0.5), 0.2 + rim * 0.36, 0.75, { group })
      } else if (pick < 0.9) {
        const p = r.pick(v),
          j = r.sphere(),
          w = abs(r.gauss()) * 0.026
        c.add(...world([0, 1, 2].map((q) => p[q] + j[q] * w)), p, ICE, 2, 1.05, { group })
      } else {
        const j = r.sphere(),
          w = abs(r.gauss()) * 0.17
        c.add(...world([j[0] * w, j[1] * w, j[2] * w]), j, blend(tint, ICE, 0.5), 0.95, 0.85, { group, loose: 0.05 })
      }
    }
  })
  // One thread runs through all five.
  const route = (u) => {
    const t = u * 4,
      i = min(3, floor(t)),
      f = t - i
    const P = (k) => SOLIDS[clamp(k, 0, 4)].at
    const [a, b, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]
    return [0, 1, 2].map(
      (q) =>
        0.5 *
        (2 * b[q] +
          (d[q] - a[q]) * f +
          (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * f * f +
          (3 * b[q] - a[q] - 3 * d[q] + e[q]) * f * f * f),
    )
  }
  lines.curve(route, 60, SKY, 0.4, { style: 1, seed: 20 })
  lines.curve(route, 60, GOLD, 0.3, { style: 1, seed: 150 })
  while (c.n < n) {
    const p = route(r()),
      w = 0.02 + r() ** 5 * 0.7
    c.add(p[0] + r.gauss() * w, p[1] + r.gauss() * w, p[2] + r.gauss() * w, [0, 1, 0], blend(DEEP, SKY, r()), 0.4 + r() ** 8 * 2, 0.8, {
      loose: 0.6,
    })
  }
  return { cloud: c, lines }
}

/* ---------- People ---------- */

const SKIN = { c: ICE, e: 0.92 }
const HAIR = { c: DEEP, e: 0.55 }
const LIT = { c: GOLD, e: 1.5 }
const SCREEN = { c: ICE, e: 1.8 }

function head(y, z, look, lean = 0) {
  const parts = [
    limb([0, y - 0.215, z - 0.022 - lean], [0, y - 0.1, z - 0.012], 0.052, 0.047, 0.04, SKIN),
    blob([0, y, z], [0.075, 0.108, 0.093], 0.03, SKIN),
    blob([0, y - 0.052, z + 0.022], [0.056, 0.064, 0.066], 0.03, SKIN),
    blob([0, y - 0.012, z + 0.096], [0.011, 0.022, 0.014], 0.016, SKIN),
    ...pair((s) => blob([s * 0.077, y - 0.012, z - 0.006], [0.011, 0.028, 0.018], 0.01, SKIN)),
  ]
  if (look === 'hat') {
    parts.push(blob([0, y + 0.066, z - 0.004], [0.101, 0.078, 0.122], 0.01, LIT))
    parts.push(blob([0, y + 0.046, z + 0.03], [0.112, 0.013, 0.142], 0.012, LIT))
  } else {
    parts.push(blob([0, y + 0.032, z - 0.02], [0.084, 0.095, 0.1], 0.012, HAIR))
    if (look === 'long') {
      parts.push(blob([0, y - 0.07, z - 0.062], [0.086, 0.16, 0.056], 0.05, HAIR))
      parts.push(...pair((s) => limb([s * 0.07, y + 0.02, z - 0.02], [s * 0.074, y - 0.17, z - 0.01], 0.028, 0.022, 0.04, HAIR)))
    }
    if (look === 'bun') parts.push(blob([0, y + 0.098, z - 0.085], [0.044, 0.042, 0.042], 0.02, HAIR))
  }
  return parts
}

function standing({ look = 'short', arms = 'down', wide = 1, coat = false, tone }) {
  const s = wide
  const parts = [
    ...pair((k) => [
      blob([k * 0.11, 0.045, 0.045], [0.048, 0.045, 0.125], 0.02, HAIR),
      limb([k * 0.108, 0.09, -0.01], [k * 0.105, 0.5, 0.012], 0.044, 0.056, 0.02, HAIR),
      limb([k * 0.105, 0.5, 0.012], [k * 0.09, 0.9, 0], 0.06, 0.088, 0.02, HAIR),
    ]).flat(),
    blob([0, 0.95, 0], [0.152 * s, 0.115, 0.104], 0.05, tone),
    blob([0, 1.1, 0], [0.134 * s, 0.16, 0.093], 0.05, tone),
    blob([0, 1.29, -0.004], [0.17 * s, 0.185, 0.113], 0.05, tone),
    limb([-0.158 * s, 1.42, -0.012], [0.158 * s, 1.42, -0.012], 0.055, 0.055, 0.05, tone),
  ]
  if (coat) {
    parts.push(limb([0, 1.05, -0.005], [0, 0.62, -0.01], 0.13, 0.172, 0.05, tone))
  }
  const sleeve = (k, elbow, wrist, hand) => {
    const e = [k * elbow[0], elbow[1], elbow[2]],
      w = [k * wrist[0], wrist[1], wrist[2]]
    parts.push(limb([k * 0.192 * s, 1.4, -0.012], e, 0.05, 0.038, 0.03, tone))
    parts.push(limb(e, w, 0.036, 0.027, 0.012, tone))
    parts.push(blob([k * hand[0], hand[1], hand[2]], [0.026, 0.044, 0.034], 0.02, SKIN))
  }
  const down = (k) => sleeve(k, [0.24, 1.12, -0.03], [0.238, 0.88, 0.045], [0.236, 0.815, 0.062])
  if (arms === 'down') pair(down)
  if (arms === 'tablet') {
    pair((k) => sleeve(k, [0.245, 1.13, 0.03], [0.115, 1.09, 0.245], [0.1, 1.085, 0.285]))
    parts.push(slab([0, 1.13, 0.31], [0.135, 0.095, 0.008], 0.006, 0.004, SCREEN, -0.9))
  }
  if (arms === 'crossed') {
    sleeve(1, [0.25, 1.15, 0.05], [-0.06, 1.2, 0.155], [-0.12, 1.21, 0.14])
    sleeve(-1, [0.25, 1.15, 0.05], [-0.05, 1.155, 0.178], [-0.11, 1.15, 0.165])
  }
  if (arms === 'hip') {
    down(-1)
    sleeve(1, [0.36, 1.16, -0.07], [0.205, 1.0, 0.03], [0.17, 0.985, 0.05])
  }
  if (arms === 'speak') {
    sleeve(1, [0.27, 1.13, 0.06], [0.235, 1.27, 0.27], [0.23, 1.315, 0.31])
    sleeve(-1, [0.26, 1.13, 0.05], [0.22, 1.1, 0.27], [0.2, 1.11, 0.325])
  }
  parts.push(...head(1.665, 0.01, look))
  return parts
}

export const COUNCIL = { ring: 1.56, scale: 0.68, floor: -0.72, core: [0, 0.02, 0] }
const PEOPLE = [
  { look: 'hat', arms: 'hip', tint: AMBER, wide: 1.06 },
  { look: 'long', arms: 'speak', tint: ROSE, wide: 0.9, tall: 0.96 },
  { look: 'short', arms: 'tablet', tint: TEAL, wide: 1 },
  { look: 'bun', arms: 'crossed', tint: VIOLET, wide: 0.9, tall: 0.97 },
  { look: 'short', arms: 'crossed', tint: AZURE, wide: 1.06, tall: 1.02 },
  { look: 'long', arms: 'tablet', tint: SKY, wide: 0.92, coat: true, tall: 0.97 },
]
export const seat = (i) => {
  const a = -PI / 2 + ((i + 0.5) / 6) * TAU
  return [cos(a) * COUNCIL.ring, sin(a) * COUNCIL.ring]
}
function council(n, r) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const { scale, floor: ground, core } = COUNCIL
  const each = floor(n * 0.137)
  const chests = []
  PEOPLE.forEach((who, i) => {
    const [px, pz] = seat(i)
    const l = hypot(px, pz),
      fx = -px / l,
      fz = -pz / l
    // Local z looks at the middle of the ring.
    const up = scale * (who.tall ?? 1)
    const place = (x, y, z) => [px + (x * fz + z * fx) * scale, ground + y * up, pz + (-x * fx + z * fz) * scale]
    const tone = { c: who.tint, e: 0.6 }
    coat(standing({ ...who, tone }), each, r, (x, y, z, m, own) => {
      const p = place(x, y, z)
      const normal = [m[0] * fz + m[2] * fx, m[1], -m[0] * fx + m[2] * fz]
      const base = own === tone ? blend(who.tint, ICE, 0.12 + r() * 0.2) : blend(own.c, who.tint, own === HAIR ? 0.45 : 0.18)
      const spark = r() < 0.012
      c.add(...p, normal, spark ? ICE : base, spark ? 2.4 : own.e * (0.8 + r() * 0.4), spark ? 1.7 : 0.72 + r() * 0.2, {
        solid: 1,
      })
    })
    chests.push(place(0, 1.27, 0.13))
  })
  // Light travels from every chest to the shared core.
  chests.forEach((a, i) => {
    for (let k = 0; k < 7; k++) {
      const side = (k - 3) / 3
      const at = (u) => {
        const v = 1 - u
        const mx = a[0] * 0.55 - a[2] * side * 0.16,
          mz = a[2] * 0.55 + a[0] * side * 0.16,
          my = 0.3 + 0.16 * cos(side * 1.4) + 0.05 * k
        return [
          v * v * a[0] + 2 * u * v * mx + u * u * core[0],
          v * v * a[1] + 2 * u * v * my + u * u * core[1],
          v * v * a[2] + 2 * u * v * mz + u * u * core[2],
        ]
      }
      lines.curve(at, 18, blend(PEOPLE[i].tint, ICE, 0.15), 0.42, { style: 3, seed: (i * 41 + k * 29) % 255 })
    }
    const b = chests[(i + 1) % 6]
    lines.curve(
      (u) => {
        const m = 1 + 0.3 * sin(u * PI)
        return [lerp(a[0], b[0], u) * m, lerp(a[1], b[1], u) + 0.1 * sin(u * PI), lerp(a[2], b[2], u) * m]
      },
      16,
      SKY,
      0.2,
      { style: 1, seed: i * 40 },
    )
  })
  const ico = regular()[3]
  for (const [a, b] of ico.edges) {
    const at = (p, k) => [core[0] + p[0] * k, core[1] + p[1] * k, core[2] + p[2] * k]
    lines.add(at(ico.v[a], 0.3), at(ico.v[b], 0.3), GOLD, 0.65, 0, 1, { group: 1, width: 1.3 })
  }
  for (const q of [0.42, 0.95, 1.56, 2.1]) {
    lines.curve((u) => [cos(u * TAU) * q, ground, sin(u * TAU) * q], q > 1 ? 84 : 48, SKY, q === 1.56 ? 0.42 : 0.2, {
      style: 1,
      seed: q * 90,
    })
  }
  const middle = floor(n * 0.07)
  for (let i = 0; i < middle; i++) {
    const v = r.sphere(),
      shell = r() < 0.55
    const q = shell ? 0.3 + r.gauss() * 0.004 : abs(r.gauss()) * 0.12
    c.add(core[0] + v[0] * q, core[1] + v[1] * q, core[2] + v[2] * q, v, shell ? blend(GOLD, ICE, r()) : GOLD, shell ? 0.6 : 1.5, 0.85, {
      group: 1,
    })
  }
  while (c.n < n) {
    const a = r() * TAU,
      ringed = r() < 0.5
    const q = ringed ? r.pick([0.42, 0.95, 1.56, 2.1]) + r.gauss() * 0.012 : 2.45 * sqrt(r())
    c.add(cos(a) * q, ground + abs(r.gauss()) * 0.008, sin(a) * q, [0, 1, 0], blend(DEEP, SKY, r()), ringed ? 0.8 : 0.34, 0.75, {
      kind: 4,
    })
  }
  return { cloud: c, lines }
}

/* ---------- The desk ---------- */

// Metres. The screen is a cylinder section with the same proportions as the picture on it.
export const DESK = {
  scale: 1.5,
  origin: [0, 1.02, 0.12],
  radius: 1.02,
  wide: 1.44,
  high: 1.44 / (965 / 295),
  middle: 1.11,
  z: -0.32,
  tilt: 0.1,
}
export function onScreen(u, v, lift = 0) {
  // u and v run from -1 to 1 across the picture. lift moves towards the viewer.
  const d = DESK
  const a = (u * d.wide) / 2 / d.radius,
    q = d.radius - lift
  const y = (v * d.high) / 2
  const x = q * sin(a),
    z = d.radius - q * cos(a)
  const cs = cos(d.tilt),
    sn = sin(d.tilt)
  return [
    (x - d.origin[0]) * d.scale,
    (d.middle + y * cs + z * sn - d.origin[1]) * d.scale,
    (d.z + z * cs - y * sn - d.origin[2]) * d.scale,
  ]
}
function desk(n, r) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const { scale: S, origin: O } = DESK
  const put = (x, y, z, m, colour, energy, size, tags) =>
    c.add((x - O[0]) * S, (y - O[1]) * S, (z - O[2]) * S, m, colour, energy, size, tags)
  const world = (x, y, z) => [(x - O[0]) * S, (y - O[1]) * S, (z - O[2]) * S]

  // Someone at work. A generic figure in a hoodie, seen mostly from behind.
  const cloth = { c: AZURE, e: 1 }
  const cups = { c: GOLD, e: 1.5 }
  const legs = { c: DEEP, e: 0.95 }
  const Y = 1.318,
    Z = 0.07
  const band = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * PI
    return [cos(a) * 0.101, Y + 0.008 + sin(a) * 0.123, Z - 0.012]
  })
  const body = [
    blob([0, 0.57, 0], [0.165, 0.115, 0.125], 0.05, legs),
    blob([0, 0.73, 0], [0.142, 0.16, 0.105], 0.05, cloth),
    blob([0, 0.93, 0.012], [0.182, 0.2, 0.122], 0.05, cloth),
    limb([-0.166, 1.07, 0.004], [0.166, 1.07, 0.004], 0.063, 0.063, 0.05, cloth),
    blob([0, 1.105, -0.052], [0.105, 0.062, 0.062], 0.03, cloth),
    ...pair((k) => [
      limb([k * 0.09, 0.545, 0.03], [k * 0.125, 0.53, 0.43], 0.09, 0.066, 0.03, legs),
      limb([k * 0.125, 0.52, 0.44], [k * 0.125, 0.1, 0.41], 0.058, 0.044, 0.02, legs),
      blob([k * 0.125, 0.045, 0.47], [0.046, 0.045, 0.12], 0.02, legs),
      limb([k * 0.206, 1.05, 0.004], [k * 0.272, 0.82, 0.1], 0.055, 0.043, 0.03, cloth),
      limb([k * 0.272, 0.82, 0.1], [k * 0.155, 0.79, 0.35], 0.041, 0.031, 0.015, cloth),
      blob([k * 0.128, 0.782, 0.415], [0.036, 0.018, 0.05], 0.02, SKIN),
      blob([k * 0.09, Y - 0.006, Z - 0.012], [0.021, 0.045, 0.04], 0.008, cups),
    ]).flat(),
    ...band.slice(1).map((b, i) => limb(band[i], b, 0.011, 0.011, 0.006, cups)),
    ...head(Y, Z, 'short', 0.02),
  ]
  const zBody = 0.68
  coat(body, floor(n * 0.3), r, (x, y, z, m, own) => {
    const spark = r() < 0.01
    put(
      -x,
      y,
      zBody - z,
      [-m[0], m[1], -m[2]],
      spark ? ICE : blend(own.c, ICE, 0.08 + r() * 0.22),
      spark ? 2.2 : own.e * (0.8 + r() * 0.4),
      0.7 + r() * 0.22,
      { solid: 1 },
    )
  })
  const seatTone = { c: DEEP, e: 0.75 }
  const chair = [
    slab([0, 0.435, 0], [0.245, 0.034, 0.235], 0.03, 0.02, seatTone),
    limb([0, 0.12, 0], [0, 0.42, 0], 0.028, 0.034, 0.02, seatTone),
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU + 0.3
      return [
        limb([0, 0.13, 0], [cos(a) * 0.3, 0.075, sin(a) * 0.3], 0.024, 0.017, 0.015, seatTone),
        blob([cos(a) * 0.3, 0.035, sin(a) * 0.3], [0.03, 0.035, 0.03], 0.01, seatTone),
      ]
    }).flat(),
    ...pair((k) => [
      limb([k * 0.25, 0.44, -0.05], [k * 0.29, 0.66, -0.03], 0.016, 0.016, 0.01, seatTone),
      limb([k * 0.29, 0.67, -0.12], [k * 0.29, 0.67, 0.12], 0.024, 0.024, 0.01, seatTone),
    ]).flat(),
    ...pair((k) => limb([k * 0.2, 0.5, -0.17], [k * 0.215, 0.98, -0.235], 0.017, 0.017, 0.01, seatTone)),
    limb([-0.215, 0.98, -0.235], [0.215, 0.98, -0.235], 0.018, 0.018, 0.02, seatTone),
  ]
  coat(chair, floor(n * 0.085), r, (x, y, z, m, own) => {
    put(-x, y, zBody - z, [-m[0], m[1], -m[2]], blend(own.c, SKY, r() * 0.5), own.e, 0.75, { solid: 1 })
  })
  // Woven back, open enough to see the hoodie through it.
  for (let i = 0; i < n * 0.03; i++) {
    const across = r() < 0.5
    const x = across ? r() * 2 - 1 : Math.round((r() * 2 - 1) * 13) / 13,
      y = across ? floor(r() * 24) / 23 : r()
    put(x * 0.205, 0.52 + y * 0.45, zBody + 0.18 + y * 0.06 + 0.02 * (1 - x * x), [0, 0, 1], blend(DEEP, SKY, r() * 0.6), 0.42, 0.62)
  }

  const wood = { c: AZURE, e: 0.42 }
  const table = [
    slab([0, 0.722, -0.07], [0.98, 0.018, 0.41], 0.012, 0.005, wood),
    ...pair((k) => [
      limb([k * 0.9, 0.7, 0.26], [k * 0.93, 0.02, 0.28], 0.022, 0.018, 0.01, wood),
      limb([k * 0.9, 0.7, -0.4], [k * 0.93, 0.02, -0.42], 0.022, 0.018, 0.01, wood),
    ]).flat(),
  ]
  coat(table, floor(n * 0.145), r, (x, y, z, m) => {
    // The screen lights the desk in front of it.
    const near = m[1] > 0.5 ? exp(-((x / 0.75) ** 2) - ((z + 0.02) / 0.26) ** 2) : 0
    put(x, y, z, m, blend(blend(DEEP, AZURE, r()), ICE, near * 0.7), 0.26 + near * 0.8, 0.72, { solid: 0.8 })
  })
  for (const [a, b] of [
    [[-0.98, 0.74, 0.34], [0.98, 0.74, 0.34]],
    [[-0.98, 0.74, -0.48], [0.98, 0.74, -0.48]],
    [[-0.98, 0.74, -0.48], [-0.98, 0.74, 0.34]],
    [[0.98, 0.74, -0.48], [0.98, 0.74, 0.34]],
  ])
    lines.add(world(...a), world(...b), SKY, 0.5, 0, 1, {})

  // Back shell, bezel and stand of the monitor.
  const back = floor(n * 0.105)
  for (let i = 0; i < back; i++) {
    const edge = r() < 0.36
    let u = r() * 2 - 1,
      v = r() * 2 - 1,
      deep = -0.022 - 0.03 * (1 - u * u) * (1 - v * v)
    if (edge) {
      if (r() < 0.77) v = r() < 0.5 ? -1.035 : 1.035
      else u = r() < 0.5 ? -1.01 : 1.01
      deep = -0.022 * r()
    }
    const p = onScreen(u * 1.008, v * 1.03, deep),
      q = onScreen(u, v, deep - 0.1)
    const m = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
      l = hypot(...m)
    // Light strip on the back.
    const strip = !edge && abs(abs(v) - 0.45) < 0.035 && abs(u) < 0.55
    c.add(...p, m.map((x) => x / l), strip ? GOLD : edge ? blend(SKY, ICE, r()) : blend(DEEP, AZURE, r()), strip ? 1.8 : edge ? 1.05 : 0.5, 0.72, {
      solid: edge ? 0 : 1,
    })
  }
  const frame = [
    [-1.012, -1.04, 1.012, -1.04],
    [-1.012, 1.04, 1.012, 1.04],
    [-1.012, -1.04, -1.012, 1.04],
    [1.012, -1.04, 1.012, 1.04],
  ]
  for (const [u0, v0, u1, v1] of frame)
    lines.curve((t) => onScreen(lerp(u0, u1, t), lerp(v0, v1, t), 0.004), v0 === v1 ? 30 : 4, SKY, 0.7, { width: 1.3 })
  const metal = { c: SKY, e: 0.7 }
  coat(
    [
      limb([0, 0.745, -0.44], [0, 1.1, -0.385], 0.026, 0.03, 0.02, metal),
      limb([0, 0.747, -0.43], [-0.27, 0.747, -0.2], 0.017, 0.012, 0.01, metal),
      limb([0, 0.747, -0.43], [0.27, 0.747, -0.2], 0.017, 0.012, 0.01, metal),
    ],
    floor(n * 0.022),
    r,
    (x, y, z, m, own) => put(x, y, z, m, blend(own.c, ICE, r() * 0.5), own.e, 0.7, { solid: 1 }),
  )

  // Keyboard with lit keys, mouse, mug and tower.
  const keys = floor(n * 0.045)
  for (let i = 0; i < keys; i++) {
    const row = floor(r() * 5),
      col = floor(r() * 16)
    const space = row === 4 && col > 3 && col < 11
    const x = space ? lerp(-0.095, 0.075, r()) : -0.217 + (col + 0.12 + r() * 0.76) * 0.0271,
      z = 0.158 + (row + 0.12 + r() * 0.76) * 0.0245
    put(x, 0.757 + r() * 0.004, z, [0, 1, 0], (col * 7 + row * 3) % 19 === 0 ? AMBER : blend(AZURE, ICE, r()), 0.85, 0.6, {
      solid: 0.45,
    })
  }
  coat([blob([0.315, 0.752, 0.215], [0.031, 0.02, 0.054], 0.01, metal)], floor(n * 0.007), r, (x, y, z, m, own) =>
    put(x, y, z, m, blend(own.c, ICE, r()), 0.8, 0.62, { solid: 1 }),
  )
  const mug = [-0.47, 0.741, 0.14]
  for (let i = 0; i < n * 0.016; i++) {
    const a = r() * TAU,
      t = r()
    if (t < 0.68) put(mug[0] + cos(a) * 0.041, mug[1] + r() * 0.098, mug[2] + sin(a) * 0.041, [cos(a), 0, sin(a)], blend(ICE, SKY, r()), 0.8, 0.66, { solid: 1 })
    else if (t < 0.84) put(mug[0] + cos(a) * 0.041, mug[1] + 0.099, mug[2] + sin(a) * 0.041, [0, 1, 0], ICE, 1.3, 0.7)
    else {
      const b = -PI / 2 + r() * PI
      put(mug[0] - 0.042 - cos(b) * 0.028, mug[1] + 0.05 + sin(b) * 0.03, mug[2] + r.gauss() * 0.004, [0, 0, 1], ICE, 0.9, 0.66)
    }
  }
  for (let i = 0; i < n * 0.014; i++) {
    const a = r() * TAU,
      q = 0.024 * sqrt(r())
    put(mug[0] + cos(a) * q, mug[1] + 0.1, mug[2] + sin(a) * q, [0, 1, 0], blend(SKY, ICE, r()), 0.5, 0.85, { kind: 2 })
  }
  const T = { x: 0.81, y: 0.74, z: -0.29, w: 0.095, h: 0.4, d: 0.17 }
  for (let i = 0; i < n * 0.06; i++) {
    const t = r()
    if (t < 0.3) {
      // Three lit fans behind the front panel.
      const k = floor(r() * 3),
        a = r() * TAU,
        blade = r() < 0.45
      const q = blade ? 0.05 * sqrt(r()) : 0.056 + r.gauss() * 0.0015
      const twist = blade ? floor((a / TAU) * 7) * (TAU / 7) + q * 9 : a
      put(T.x + cos(twist) * q, T.y + 0.075 + k * 0.132 + sin(twist) * q, T.z + T.d + 0.004, [0, 0, 1], k === 1 ? AMBER : AZURE, blade ? 0.8 : 1.9, 0.66)
    } else {
      const face = r.pick([0, 0, 1, 1, 2, 3])
      const u = r() * 2 - 1,
        v = r()
      const p =
        face === 0
          ? [T.x - T.w, T.y + v * T.h, T.z + u * T.d]
          : face === 1
            ? [T.x + T.w, T.y + v * T.h, T.z + u * T.d]
            : face === 2
              ? [T.x + u * T.w, T.y + T.h, T.z + (v * 2 - 1) * T.d]
              : [T.x + u * T.w, T.y + v * T.h, T.z + T.d]
      const m = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]][face]
      put(...p, m, blend(DEEP, AZURE, r()), 0.42, 0.7, { solid: 0.8 })
    }
  }
  const corner = (x, y, z) => world(T.x + x * T.w, T.y + y * T.h, T.z + z * T.d)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) lines.add(corner(x, 0, z), corner(x, 1, z), SKY, 0.28)
  for (const y of [0, 1])
    for (const s of [-1, 1]) {
      lines.add(corner(-1, y, s), corner(1, y, s), SKY, 0.28)
      lines.add(corner(s, y, -1), corner(s, y, 1), SKY, 0.28)
    }

  for (let i = -8; i <= 8; i++) {
    const at = i * 0.3,
      fade = 0.2 * (1 - abs(i) / 9)
    lines.add(world(at, 0, -2.2), world(at, 0, 2.4), AZURE, fade)
    lines.add(world(-2.4, 0, at), world(2.4, 0, at), AZURE, fade)
  }
  while (c.n < n) {
    const a = r() * TAU,
      q = 2.3 * sqrt(r())
    const air = r() < 0.3
    put(cos(a) * q, air ? r() * 2 : 0.004, sin(a) * q, [0, 1, 0], blend(DEEP, SKY, r()), (air ? 0.4 : 0.3) * exp(-q * 0.4) + r() ** 12 * 2, 0.75, {
      loose: air ? 0.6 : 0,
    })
  }
  return { cloud: c, lines }
}

/* Contribution levels read from the picture, seven days per column. A dot is an empty day. */
export const YEAR =
  '...00000000101111111100000000000002001331110342131232102030000100001110111012001111101111222311321112111010000000010000000000000010100100000000000000000100000000000000000000010000000000000104211131101122011011000110010121110102101012100101112011011220001111200100110021111200111211111001110110000011011110111233343304100110010112021023321101230101111102100100021110411...'
export const CITY = { step: 0.062, high: [0.012, 0.13, 0.3, 0.52, 0.86], base: -0.42 }
const LEVEL = [
  [40, 58, 84],
  [22, 140, 62],
  [40, 190, 84],
  [70, 226, 108],
  [150, 255, 170],
]
export const tower = (week, day) => [(week - 26) * CITY.step, CITY.base, (day - 3) * CITY.step * 1.32]

function skyline(n, r) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const w = CITY.step * 0.39
  const blocks = []
  let area = 0
  for (let i = 0; i < YEAR.length; i++) {
    if (YEAR[i] === '.') continue
    const level = Number(YEAR[i]),
      h = CITY.high[level]
    const [x, y, z] = tower(floor(i / 7), i % 7)
    const top = 4 * w * w * (level ? 2.6 : 1.1),
      sides = level ? 8 * w * h : 0
    area += top + sides
    blocks.push({ x, y, z, h, level, top, sides, until: area })
  }
  const main = floor(n * 0.84)
  let at = 0
  for (let i = 0; i < main; i++) {
    const pick = ((i + r()) / main) * area
    while (at < blocks.length - 1 && blocks[at].until < pick) at++
    const b = blocks[at],
      green = LEVEL[b.level]
    if (r() * (b.top + b.sides) < b.top) {
      const rim = r() < 0.55
      let u = r() * 2 - 1,
        v = r() * 2 - 1
      if (rim) {
        if (r() < 0.5) u = u < 0 ? -1 : 1
        else v = v < 0 ? -1 : 1
      }
      c.add(b.x + u * w, b.y + b.h, b.z + v * w, [0, 1, 0], b.level ? blend(green, ICE, rim ? 0.45 : 0.1) : green, b.level ? (rim ? 1.7 : 1) : 0.6, 0.72, {
        solid: 0.8,
        kind: 5,
      })
    } else {
      const side = floor(r() * 4),
        corner = r() < 0.3
      const u = corner ? (r() < 0.5 ? -1 : 1) : r() * 2 - 1,
        v = r()
      const m = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]][side]
      c.add(
        b.x + (m[0] || u) * w,
        b.y + v * b.h,
        b.z + (m[2] || (m[0] ? u : 0)) * w,
        m,
        blend(blend([10, 60, 44], green, v), ICE, corner ? 0.2 : 0),
        (corner ? 1.25 : 0.7) * (0.3 + v * 0.8),
        0.7,
        { solid: 1, kind: 5 },
      )
    }
  }
  // Fine edges make the higher days read as towers. They rise with the dust.
  for (const b of blocks) {
    if (!b.level) continue
    const at = (x, y, z) => [b.x + x * w, b.y + y * b.h, b.z + z * w],
      hue = blend(LEVEL[b.level], ICE, 0.25),
      style = { style: 7 }
    for (const s of [-1, 1]) {
      lines.add(at(-1, 1, s), at(1, 1, s), hue, 0.42, 0, 1, style)
      lines.add(at(s, 1, -1), at(s, 1, 1), hue, 0.42, 0, 1, style)
      if (b.level > 1) for (const k of [-1, 1]) lines.add(at(s, 0, k), at(s, 1, k), hue, 0.3, 0, 1, style)
    }
  }
  const wide = CITY.step * 27.5,
    deep = CITY.step * 5.6
  for (const z of [-deep, deep]) lines.add([-wide, CITY.base, z], [wide, CITY.base, z], TEAL, 0.5)
  for (const x of [-wide, wide]) lines.add([x, CITY.base, -deep], [x, CITY.base, deep], TEAL, 0.5)
  while (c.n < n) {
    if (r() < 0.6) {
      const x = r.gauss() * 1.7,
        z = r.gauss() * 0.9
      c.add(x, CITY.base - 0.02, z, [0, 1, 0], blend([10, 60, 70], TEAL, r() * 0.7), 0.4 + r() ** 10 * 2, 0.75, { kind: 4 })
    } else c.add(r.gauss() * 1.5, CITY.base + r() ** 2 * 1.6, r.gauss() * 0.6, [0, 1, 0], blend(TEAL, ICE, r()), 0.3 + r() ** 8 * 2, 0.8, { loose: 0.8 })
  }
  return { cloud: c, lines }
}

/* ---------- Chess ---------- */

export const BOARD = { size: 0.37, base: -0.62 }
// Files and ranks count from zero. Rank one is nearest the viewer.
export const square = (name) => {
  const file = name.charCodeAt(0) - 97,
    rank = Number(name[1]) - 1
  return [(file - 3.5) * BOARD.size, BOARD.base, (3.5 - rank) * BOARD.size]
}
/* A legal position. Knight to f3, g5 and f7: smothered mate. */
export const ROUTE = ['g1', 'f3', 'g5', 'f7']
const WHITE = { knight: 'g1', king: 'c1', queen: 'd2', rook: ['d1', 'h1'], bishop: ['c4'], pawn: ['a2', 'b2', 'c2', 'h2'] }
const BLACK = { king: 'h8', rook: ['g8', 'a8'], queen: 'b6', bishop: ['c8'], pawn: ['g7', 'h7', 'a7', 'b7', 'd6'] }

const PROFILE = {
  base: [[0.15, 0], [0.152, 0.028], [0.136, 0.044], [0.142, 0.066], [0.12, 0.084]],
  pawn: [[0.088, 0.1], [0.052, 0.15], [0.043, 0.205], [0.05, 0.228], [0.072, 0.238], [0.072, 0.25], [0.046, 0.262], [0.062, 0.29], [0.068, 0.322], [0.058, 0.36], [0.034, 0.384], [0.001, 0.392]],
  rook: [[0.096, 0.1], [0.078, 0.15], [0.069, 0.27], [0.076, 0.3], [0.102, 0.318], [0.105, 0.42], [0.105, 0.422], [0.07, 0.422], [0.066, 0.38], [0.001, 0.378]],
  bishop: [[0.09, 0.1], [0.058, 0.17], [0.045, 0.3], [0.05, 0.33], [0.08, 0.342], [0.08, 0.355], [0.05, 0.368], [0.066, 0.4], [0.072, 0.44], [0.056, 0.5], [0.028, 0.545], [0.022, 0.556], [0.03, 0.57], [0.026, 0.592], [0.001, 0.6]],
  queen: [[0.1, 0.1], [0.066, 0.18], [0.05, 0.36], [0.056, 0.4], [0.09, 0.412], [0.09, 0.428], [0.062, 0.442], [0.07, 0.5], [0.094, 0.585], [0.098, 0.6], [0.08, 0.596], [0.05, 0.622], [0.022, 0.636], [0.022, 0.644], [0.03, 0.66], [0.024, 0.682], [0.001, 0.69]],
  king: [[0.102, 0.1], [0.068, 0.18], [0.053, 0.38], [0.06, 0.42], [0.094, 0.432], [0.094, 0.45], [0.066, 0.464], [0.072, 0.52], [0.09, 0.6], [0.092, 0.616], [0.06, 0.64], [0.024, 0.654], [0.001, 0.658]],
}
// Side view of a horse's head, nose towards +x.
const HORSE = [
  [-0.088, 0.084], [-0.12, 0.15], [-0.133, 0.23], [-0.126, 0.312], [-0.1, 0.388], [-0.06, 0.446], [-0.026, 0.474],
  [-0.02, 0.536], [0.012, 0.498], [0.042, 0.474], [0.074, 0.434], [0.103, 0.39], [0.134, 0.35], [0.166, 0.318], [0.18, 0.29],
  [0.172, 0.262], [0.15, 0.25], [0.138, 0.254], [0.128, 0.238], [0.106, 0.236], [0.08, 0.262], [0.054, 0.284], [0.028, 0.284],
  [0.009, 0.262], [0.004, 0.228], [0.018, 0.188], [0.048, 0.15], [0.078, 0.112], [0.088, 0.084],
]
function outline(points, closed, per = 6) {
  const out = [],
    n = points.length
  const P = (i) => points[closed ? (i + n) % n : clamp(i, 0, n - 1)]
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < per; k++) {
      const t = k / per,
        [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]
      out.push(
        [0, 1].map(
          (q) =>
            0.5 *
            (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3),
        ),
      )
    }
  return out
}
function lathe(profile, count, r, lay) {
  const run = []
  let sum = 0
  for (let i = 0; i < profile.length - 1; i++) {
    const [a, b] = [profile[i], profile[i + 1]]
    const l = hypot(b[0] - a[0], b[1] - a[1])
    sum += l * (a[0] + b[0] + 0.012)
    run.push({ a, b, l, sum })
  }
  for (let i = 0; i < count; i++) {
    const pick = r() * sum,
      s = run.find((q) => q.sum >= pick) ?? run[0]
    const t = r(),
      a = r() * TAU
    const q = lerp(s.a[0], s.b[0], t),
      y = lerp(s.a[1], s.b[1], t)
    const ny = -(s.b[0] - s.a[0]) / (s.l || 1),
      nr = (s.b[1] - s.a[1]) / (s.l || 1)
    lay(q, y, a, nr, ny)
  }
}
const horse = { line: outline(HORSE, true, 5) }
function inside(line, x, y) {
  let hit = false,
    near = 9,
    nx = 0,
    ny = 0
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[i],
      [bx, by] = line[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
    const dx = bx - ax,
      dy = by - ay
    const h = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))
    const ex = x - ax - dx * h,
      ey = y - ay - dy * h,
      d = hypot(ex, ey)
    if (d < near) {
      near = d
      nx = ex / (d || 1)
      ny = ey / (d || 1)
    }
  }
  return hit ? { d: near, nx, ny } : null
}
function knight(count, r, lay) {
  const base = floor(count * 0.24)
  lathe([...PROFILE.base, [0.1, 0.092], [0.001, 0.094]], base, r, (q, y, a, nr, ny) =>
    lay(cos(a) * q, y, sin(a) * q, [cos(a) * nr, ny, sin(a) * nr], 0),
  )
  for (let made = base, tries = 0; made < count && tries < count * 9; tries++) {
    const x = lerp(-0.137, 0.184, r()),
      y = lerp(0.084, 0.54, r())
    const hit = inside(horse.line, x, y)
    if (!hit) continue
    const thick = lerp(0.086, 0.042, smooth(0.14, 0.48, y)) * lerp(1, 0.82, smooth(0.05, 0.17, x))
    const round = 0.05,
      t = min(hit.d / round, 1)
    const lift = sqrt(1 - (1 - t) ** 2)
    const side = r() < 0.5 ? -1 : 1
    const slope = t < 1 ? (1 - t) / max(0.12, lift) : 0
    // Mane, eye, nostril, mouth and cheek are carved with light.
    const edge = hit.d
    const mane = x < 0.0 && edge < 0.036 && y > 0.12 ? 0.55 + 0.6 * smooth(-0.1, 0.7, sin((y * 1.5 - x) * 105)) : 0
    const eye = hypot(x - 0.062, y - 0.408) < 0.0095 ? 2.6 : 0
    const cheek = exp(-(((hypot(x - 0.03, y - 0.348) - 0.062) / 0.006) ** 2)) * (x > 0.0 ? 0.9 : 0.35)
    const mouth = exp(-(((y - 0.252 - (0.15 - x) * 0.5) / 0.0045) ** 2)) * (x > 0.096 ? 1 : 0)
    const nostril = exp(-((hypot(x - 0.156, y - 0.296) / 0.008) ** 2)) * 1.6
    const nz = 1 / hypot(slope, 1)
    lay(x, y, side * lift * thick, [-hit.nx * slope * nz, -hit.ny * slope * nz, side * nz], mane + eye + cheek + mouth + nostril)
    made++
  }
}

function chess(n, r) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const S = BOARD.size / 0.37
  const paint = {
    white: { c: ICE, d: SKY, e: 0.78 },
    black: { c: AZURE, d: DEEP, e: 0.72 },
  }
  const stand = (kind, at, side, share, group = 0, turn = 0) => {
    const [px, py, pz] = square(at),
      tone = paint[side]
    const count = floor(n * share)
    const put = (x, y, z, m, extra = 0) => {
      const cs = cos(turn),
        sn = sin(turn)
      const spark = r() < 0.012
      c.add(
        px + (x * cs + z * sn) * S,
        py + y * S,
        pz + (z * cs - x * sn) * S,
        [m[0] * cs + m[2] * sn, m[1], m[2] * cs - m[0] * sn],
        spark || extra > 1.4 ? ICE : blend(tone.d, tone.c, 0.35 + r() * 0.5 + extra * 0.2),
        spark ? 2.3 : tone.e * (0.75 + r() * 0.35) + extra * 0.75,
        0.68 + r() * 0.2,
        { solid: 1, group },
      )
    }
    if (kind === 'knight') {
      knight(count, r, put)
      return
    }
    const profile = [...PROFILE.base, ...outline(PROFILE[kind], false, 4), PROFILE[kind].at(-1)]
    const cross = kind === 'king' ? floor(count * 0.07) : 0
    lathe(profile, count - cross, r, (q, y, a, nr, ny) => {
      let w = q,
        extra = 0
      // Battlements, crown points and the bishop's cut.
      if (kind === 'rook' && y > 0.38 && q > 0.06) {
        const gap = sin(a * 5) > 0.45
        if (gap && y > 0.39) y = 0.386
        extra = y > 0.41 ? 0.7 : 0
      }
      if (kind === 'queen' && y > 0.53 && y < 0.612) {
        const s = 0.5 + 0.5 * cos(a * 9)
        y += s * 0.034 * smooth(0.55, 0.6, y)
        w *= 1 + 0.05 * s
        extra = s * 0.55
      }
      if (kind === 'bishop' && y > 0.42 && y < 0.53) {
        const cut = abs(y - 0.45 - cos(a) * w * 1.1)
        if (cut < 0.007) extra = -0.6
        else if (cut < 0.013) extra = 0.9
      }
      put(cos(a) * w, y, sin(a) * w, [cos(a) * nr, ny, sin(a) * nr], extra)
    })
    for (let i = 0; i < cross; i++) {
      const up = r() < 0.6,
        t = r() * 2 - 1
      const p = up ? [r.gauss() * 0.005, 0.71 + t * 0.052, r.gauss() * 0.005] : [t * 0.036, 0.722 + r.gauss() * 0.004, r.gauss() * 0.005]
      put(...p, [0, 0, 1], 0.9)
    }
  }
  stand('knight', WHITE.knight, 'white', 0.125, 1, 1.9)
  stand('king', BLACK.king, 'black', 0.066, 2)
  stand('king', WHITE.king, 'white', 0.05)
  stand('queen', WHITE.queen, 'white', 0.052)
  stand('queen', BLACK.queen, 'black', 0.046)
  WHITE.rook.forEach((at) => stand('rook', at, 'white', 0.036))
  BLACK.rook.forEach((at) => stand('rook', at, 'black', 0.036))
  WHITE.bishop.forEach((at) => stand('bishop', at, 'white', 0.04))
  BLACK.bishop.forEach((at) => stand('bishop', at, 'black', 0.034))
  WHITE.pawn.forEach((at) => stand('pawn', at, 'white', 0.023))
  BLACK.pawn.forEach((at) => stand('pawn', at, 'black', 0.023))

  const s = BOARD.size,
    y = BOARD.base,
    H = s * 4
  for (let i = 0; i <= 8; i++) {
    const at = (i - 4) * s,
      edge = i === 0 || i === 8
    lines.add([at, y, -H], [at, y, H], edge ? ICE : SKY, edge ? 0.6 : 0.3)
    lines.add([-H, y, at], [H, y, at], edge ? ICE : SKY, edge ? 0.6 : 0.3)
  }
  const E = H + 0.09
  for (const [a, b] of [
    [[-E, y, -E], [E, y, -E]],
    [[E, y, -E], [E, y, E]],
    [[E, y, E], [-E, y, E]],
    [[-E, y, E], [-E, y, -E]],
  ]) {
    lines.add(a, b, SKY, 0.4)
    lines.add([a[0], y - 0.09, a[2]], [b[0], y - 0.09, b[2]], AZURE, 0.3)
    lines.add(a, [a[0], y - 0.09, a[2]], AZURE, 0.3)
  }

  // The plan in gold, with the moves that were considered in blue.
  const hop = (a, b, high) => (u) => [lerp(a[0], b[0], u), y + 0.014 + high * 4 * u * (1 - u), lerp(a[2], b[2], u)]
  const taken = new Set()
  ROUTE.slice(0, -1).forEach((from, k) => {
    const a = square(from),
      b = square(ROUTE[k + 1])
    // The line runs from ring to ring, so it never crosses the piece.
    const far = (s * 0.4) / hypot(b[0] - a[0], b[2] - a[2])
    const path = hop(blend(a, b, far), blend(b, a, far), 0.42)
    const parts = 30
    for (let i = 0; i < parts; i++)
      lines.add(path(i / parts), path((i + 1) / parts), GOLD, 1, (k + i / parts) / 3, (k + (i + 1) / parts) / 3, { style: 2, width: 2.6 })
    taken.add(from)
    const file = from.charCodeAt(0) - 97,
      rank = Number(from[1]) - 1
    for (const [df, dr] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
      const f = file + df,
        q = rank + dr
      if (f < 0 || f > 7 || q < 0 || q > 7) continue
      const to = String.fromCharCode(97 + f) + (q + 1)
      if (ROUTE.includes(to)) continue
      lines.curve(hop(a, square(to), 0.3), 16, SKY, 0.34, { style: 4 + k, seed: (df * 17 + dr * 31 + 90) & 255 })
    }
  })
  // Rings on the squares along the route.
  ROUTE.forEach((at, k) => {
    const p = square(at)
    const ring = (u) => [p[0] + cos(u * TAU) * s * 0.4, y + 0.006, p[2] + sin(u * TAU) * s * 0.4]
    for (let i = 0; i < 26; i++)
      lines.add(ring(i / 26), ring((i + 1) / 26), GOLD, 0.9, k / 3 - 0.012, k / 3, { style: 2, width: 1.7 })
  })
  while (c.n < n) {
    const f = floor(r() * 8),
      q = floor(r() * 8),
      dark = (f + q) % 2 === 0
    if (r() < 0.86) {
      if (!dark && r() < 0.72) continue
      c.add((f - 4 + 0.04 + r() * 0.92) * s, y, (4 - q - 0.04 - r() * 0.92) * s, [0, 1, 0], dark ? blend(DEEP, AZURE, r()) : SKY, 0.42, 0.72, {
        solid: 1,
      })
    } else {
      const a = r() * TAU,
        w = 1.7 + abs(r.gauss()) * 0.5
      c.add(cos(a) * w, y - 0.05 + r.gauss() * 0.05, sin(a) * w, [0, 1, 0], blend(DEEP, SKY, r()), 0.4 + r() ** 10 * 2, 0.8, { loose: 0.5, kind: 3 })
    }
  }
  return { cloud: c, lines }
}

/* The college emblem, from its own picture. */
function emblem(n, r, { emblem: data }) {
  const c = new Cloud(n, r),
    lines = new Lines()
  const list = new Uint32Array(data)
  const main = floor(n * 0.86),
    R = 1.12
  for (let i = 0; i < main; i++) {
    const v = list[i % list.length]
    const x = ((v & 4095) / 4095) * 2 - 1,
      y = (((v >>> 12) & 4095) / 4095) * 2 - 1,
      depth = (v >>> 24) / 16
    const front = i < list.length
    const edge = 1 - clamp(depth / 4)
    const j = front ? 0 : 0.004
    c.add(
      (x + r.gauss() * j) * R,
      (y + r.gauss() * j) * R,
      front ? 0.05 : 0.05 - 0.11 * r(),
      [0, 0, 1],
      front ? blend(SKY, ICE, edge) : blend(DEEP, AZURE, r()),
      front ? 0.55 + edge * 0.6 : 0.36,
      front ? 0.66 + edge * 0.12 : 0.66,
      {},
    )
  }
  for (const q of [1.42, 1.5, 1.74])
    lines.curve((u) => [cos(u * TAU) * q, sin(u * TAU) * q, 0], 110, SKY, q === 1.5 ? 0.42 : 0.22, { style: 1, seed: q * 60 })
  while (c.n < n) {
    const a = r() * TAU,
      q = 1.42 + abs(r.gauss()) * 0.22
    c.add(cos(a) * q, sin(a) * q, r.gauss() * 0.05, [0, 0, 1], r() < 0.12 ? GOLD : blend(DEEP, SKY, r()), 0.45 + r() ** 8 * 2.2, 0.8, { loose: 0.3 })
  }
  return { cloud: c, lines }
}

/* The last frame of the section above: its words, and the sun below them with its flames.
   It is flat and stands right in front of the camera. In place of a normal, each dot carries
   the moment it sets off: words from left to right, then whatever the darkness gets to. */
export const OPENING = { dist: 3.2, from: 0.04, long: 0.22 }
// When the darkness arrives, by distance from the edge of the sun in screen heights.
export const DUSK = [
  [-0.17, 0.72],
  [0, 0.5],
  [0.008, 0.44],
  [0.2, 0.38],
  [0.5, 0.33],
  [1.2, 0.12],
]
const due = (g) => DUSK.slice(1).reduce((t, [to, late], i) => lerp(t, late, clamp((g - DUSK[i][0]) / (to - DUSK[i][0]))), DUSK[0][1])

function opening(n, r, { opening: seen }) {
  const c = new Cloud(n, r)
  const { w, h, tall, top, left, right, words } = seen
  // One pixel of the page at that distance, and as the size of a dot.
  const pixel = (2 * OPENING.dist * Math.tan((17.5 * PI) / 180)) / tall,
    dot = pixel / 0.00486
  const put = (x, y, colour, energy, size, start) => {
    const t = clamp(start, 0.01, 0.72) * 127
    c.add((x - w / 2) * pixel, (tall / 2 - y) * pixel, 0, [floor(t) / 127, t - floor(t), 0], colour, energy, size * dot, { kind: 6 })
  }
  const share = [0.66, 0.12, 0.22]
  words.forEach((ink, q) => {
    const all = ink.length / 2,
      dots = floor(n * 0.42 * share[q]),
      size = clamp(0.75 * sqrt(all / dots), 0.75, 2.2)
    for (let i = 0; all && i < dots; i++) {
      const a = floor(r() * all) * 2,
        x = ink[a] + r(),
        y = top + ink[a + 1] + r()
      put(x, y, blend([214, 226, 255], [255, 255, 255], r()), 1.7 + r() * 0.9, size, OPENING.from + (OPENING.long * (x - left)) / (right - left) + (r() - 0.5) * 0.03)
    }
  })
  const wide = max(w * 0.77, h * 0.84),
    middle = h * 0.842 + wide
  while (c.n < n) {
    const x = w * (r() * 1.04 - 0.02),
      y = h * (0.36 + r() * 0.67)
    const g = (hypot(x - w / 2, y - middle) - wide) / h
    if (r() > (g < 0 ? 1 : 0.8 * exp(-g * 7))) continue
    const heat = r()
    const colour = g < 0 ? blend([255, 138, 48], [255, 232, 190], heat) : blend([255, 104, 34], [255, 186, 108], heat)
    put(x, y, colour, g < 0 ? 0.9 + heat : 0.6 + heat * 0.7, 1 + r() ** 5 * 1.6, due(g) + (r() - 0.5) * 0.07)
  }
  return { cloud: c }
}

/* ---------- Packing ---------- */

const FORMS = { scatter, opening, galaxy, brain, solids, council, desk, skyline, chess, emblem }
const SEEDS = { scatter: 11, opening: 3, galaxy: 23, brain: 5, solids: 41, council: 77, desk: 8, skyline: 64, chess: 32, emblem: 19 }

const spread = (v) => {
  v = (v | (v << 16)) & 0x030000ff
  v = (v | (v << 8)) & 0x0300f00f
  v = (v | (v << 4)) & 0x030c30c3
  return (v | (v << 2)) & 0x09249249
}
let shuffled
function shuffle(n) {
  if (shuffled?.length === n) return shuffled
  const r = generator(99)
  shuffled = Uint32Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = floor(r() * (i + 1)),
      t = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = t
  }
  return shuffled
}

export function form(name, n, assets) {
  const { cloud, lines } = FORMS[name](n, generator(SEEDS[name]), assets)
  cloud.fill()
  // Neighbours in one form become neighbours in the next, so dust moves in streams.
  const keys = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const q = (k) => clamp(floor((cloud.p[i * 3 + k] + 4) * 128), 0, 1023)
    keys[i] = (spread(q(0)) | (spread(q(1)) << 1) | (spread(q(2)) << 2)) * 131072 + i
  }
  keys.sort()
  const buffer = new ArrayBuffer(n * POINT)
  const i16 = new Int16Array(buffer),
    i8 = new Int8Array(buffer),
    u8 = new Uint8Array(buffer)
  const order = shuffle(n)
  const short = (v) => clamp(Math.round(v * 32767), -32767, 32767)
  for (let i = 0; i < n; i++) {
    const a = keys[order[i]] % 131072,
      b = i * POINT
    for (let q = 0; q < 3; q++) {
      i16[b / 2 + q] = short(cloud.p[a * 3 + q] / 4)
      i8[b + 8 + q] = clamp(Math.round(cloud.d[a * 3 + q] * 127), -127, 127)
    }
    i16[b / 2 + 3] = short(cloud.s[a] / 8)
    for (let q = 0; q < 4; q++) {
      u8[b + 12 + q] = cloud.c[a * 4 + q]
      u8[b + 16 + q] = cloud.k[a * 4 + q]
    }
  }
  const list = lines?.list ?? []
  const strands = new ArrayBuffer(list.length * LINE)
  const f = new Float32Array(strands),
    h = new Int16Array(strands),
    u = new Uint8Array(strands)
  list.forEach(([a, b, colour, alpha, from, to, group, style, seed, width], i) => {
    const at = i * LINE
    f.set(a, at / 4)
    f.set(b, at / 4 + 3)
    for (let q = 0; q < 3; q++) u[at + 24 + q] = colour[q]
    u[at + 27] = clamp(alpha) * 255
    h[at / 2 + 14] = short(from)
    h[at / 2 + 15] = short(to)
    u[at + 32] = group
    u[at + 33] = style
    u[at + 34] = seed
    u[at + 35] = width * 40
  })
  return { name, count: n, points: buffer, lines: strands, segments: list.length }
}
