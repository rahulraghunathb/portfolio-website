/* What happens to a star that comes too close to a black hole.

   Lengths are in horizon radii and times in the light travel time across one, so speeds are
   fractions of the speed of light. x points right, y up and z towards the viewer. Gravity uses
   the Paczynski-Wiita potential, which has the same last stable orbit (3) as a real hole.

   A star keeps its shape while its own gravity wins. Inside its tidal radius the layers come off,
   the outermost first, and from then on every piece of gas follows its own orbit: the near side is
   bound more tightly and runs ahead, the far side trails or escapes. Gas that returns collides
   with itself, settles into the plane of the disk and spirals in. */
const GM = 0.5
const EYE = 80
export const SPAN = 400
export const FRAMES = 126
const STEP = 0.4
const STEPS = SPAN / STEP

const ROLL = 0.19,
  LOW = 0.155,
  HIGH = 0.988
// The axis of the disk. Everything turns the same way around it, so its left side comes towards us.
export const AXIS = [-Math.sin(ROLL) * HIGH, Math.cos(ROLL) * HIGH, LOW]

// Math.hypot is several times slower, and this runs millions of times.
const size = (x, y, z) => Math.sqrt(x * x + y * y + z * z)
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function dice(state) {
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
}

/* Where a point appears. The hole bends its light, so what is behind it is seen beside it
   (Beloborodov's approximation, the same one that shapes the disk in plasma.js). */
export function project(x, y, z) {
  const r = size(x, y, z),
    flat = Math.hypot(x, y) || 1e-6
  const scale = (Math.sqrt(flat * flat + r * (1 - z / r) ** 2) / flat) * (EYE / (EYE - z))
  return [x * scale, y * scale, EYE / (EYE - z)]
}

/* An orbit that starts exactly where the layout puts the star. */
function launch({ at, tilt, spin, sink = 0 }) {
  let n = [AXIS[0] * (1 - tilt), AXIS[1] * (1 - tilt), AXIS[2] * (1 - tilt) + tilt]
  const long = Math.hypot(...n)
  n = n.map((v) => v / long)
  let [x, y] = at,
    z = 0
  const goal = Math.hypot(x, y)
  for (let k = 0; k < 14; k++) {
    z = -(x * n[0] + y * n[1]) / n[2]
    const seen = project(x, y, z)
    const fix = goal / Math.hypot(seen[0], seen[1])
    x *= fix
    y *= fix
  }
  z = -(x * n[0] + y * n[1]) / n[2]
  const r = size(x, y, z)
  // `spin` is the angular momentum: it decides how close the first pass comes.
  const v = spin / r
  return [
    x,
    y,
    z,
    (v * (n[1] * z - n[2] * y)) / r - (sink * x) / r,
    (v * (n[2] * x - n[0] * z)) / r - (sink * y) / r,
    (v * (n[0] * y - n[1] * x)) / r - (sink * z) / r,
  ]
}

/* One step. `age` is the time since the gas came off its star. Returns how much it settled. */
function advance(s, age, step = STEP) {
  const r = size(s[0], s[1], s[2])
  const pull = (-GM / ((r - 1) * (r - 1) * r)) * step
  s[3] += s[0] * pull
  s[4] += s[1] * pull
  s[5] += s[2] * pull
  let settled = 0
  if (age > 0 && r < 13) {
    const rub = (1 - smooth(5, 13, r)) * smooth(15, 70, age)
    if (rub > 0) {
      const [a, b, c] = AXIS
      const h = s[0] * a + s[1] * b + s[2] * c
      const px = s[0] - h * a,
        py = s[1] - h * b,
        pz = s[2] - h * c
      const flat = size(px, py, pz) || 1e-6
      // The circular orbit in the disk at this distance, with a slow drift inwards.
      const speed = Math.sqrt(GM * r) / (r - 1)
      const drift = 0.05 * speed
      const k = 1 - Math.exp(-0.075 * rub * step)
      s[3] += ((speed * (b * pz - c * py) - drift * px) / flat - s[3]) * k
      s[4] += ((speed * (c * px - a * pz) - drift * py) / flat - s[4]) * k
      s[5] += ((speed * (a * py - b * px) - drift * pz) / flat - s[5]) * k
      const sink = 1 - Math.exp(-0.04 * rub * step)
      s[0] -= h * a * sink
      s[1] -= h * b * sink
      s[2] -= h * c * sink
      settled = rub * step
    }
  }
  s[0] += s[3] * step
  s[1] += s[4] * step
  s[2] += s[5] * step
  return settled
}

/* The path of the star as a whole. */
function course(star) {
  const path = new Float64Array((STEPS + 1) * 6)
  const s = launch(star)
  for (let i = 0; i <= STEPS; i++) {
    path.set(s, i * 6)
    if (size(s[0], s[1], s[2]) > 1.35) advance(s, 0)
  }
  return path
}

// A piece of the star, stretched along the line to the hole by the tide.
function piece(path, i, star, o, out) {
  const j = i * 6
  const x = path[j],
    y = path[j + 1],
    z = path[j + 2]
  const r = size(x, y, z)
  const tide = Math.min(1.3, (star.tidal / r) ** 3)
  const long = 1 + 0.42 * tide,
    thin = 1 / Math.sqrt(long)
  const along = (o[0] * x + o[1] * y + o[2] * z) / r
  const extra = ((long - thin) * along) / r
  out[0] = x + star.radius * (o[0] * thin + x * extra)
  out[1] = y + star.radius * (o[1] * thin + y * extra)
  out[2] = z + star.radius * (o[2] * thin + z * extra)
}

/* Follows one piece of gas and calls `keep(frame, x, y, z, light)` at regular times. */
function follow(star, path, o, keep) {
  const s = [0, 0, 0, 0, 0, 0]
  const depth = size(o[0], o[1], o[2])
  // Outer layers are held more weakly.
  const letGo = star.tidal * (0.74 + 0.5 * depth * depth)
  const every = STEPS / (FRAMES - 1)
  let loose = -1,
    worn = 0,
    next = 0,
    gone = false
  for (let i = 0; i <= STEPS; i++) {
    if (loose < 0) {
      piece(path, i, star, o, s)
      const j = i * 6
      if (size(path[j], path[j + 1], path[j + 2]) < letGo) {
        loose = i
        s[3] = path[j + 3]
        s[4] = path[j + 4]
        s[5] = path[j + 5]
      }
    }
    if (i >= next - 0.001) {
      const age = loose < 0 ? 0 : (i - loose) * STEP
      const light = gone ? 0 : smooth(0, 9, age) * Math.exp(-worn / 62) * (1 - 0.6 * smooth(60, 240, age))
      keep(Math.round(next / every), s[0], s[1], s[2], light)
      next += every
    }
    if (loose >= 0 && !gone) {
      worn += advance(s, (i - loose) * STEP)
      if (size(s[0], s[1], s[2]) < 1.3) gone = true
    }
  }
}

function ball(random) {
  const up = 2 * random() - 1,
    turn = 2 * Math.PI * random(),
    far = random() ** (1 / 2.6)
  const flat = Math.sqrt(1 - up * up)
  return [far * flat * Math.cos(turn), far * flat * Math.sin(turn), far * up]
}

/* A few pieces per star are enough to know the shape of its core, and how fast the hole feeds. */
export function outline(stars) {
  const random = dice(77)
  const eaten = new Float32Array(FRAMES)
  const bodies = stars.map((star) => {
    const path = course(star)
    // Per frame: seen position, magnification, height above the disk, distance, and the core's shape.
    const table = new Float32Array(FRAMES * 9)
    const count = 72
    // Each piece is mirrored and turned, so the untouched star measures exactly round.
    const offsets = Array.from({ length: 6 }, (_, k) => {
      const [a, b, c] = ball(random),
        fit = (0.3 + 0.13 * k) / size(a, b, c)
      const [x, y, z] = [a * fit, b * fit, c * fit]
      return [
        [x, y, z],
        [x, -y, -z],
        [-x, y, -z],
        [-x, -y, z],
      ].flatMap(([q, r, s]) => [
        [q, r, s],
        [r, s, q],
        [s, q, r],
      ])
    }).flat()
    const core = offsets.filter((o) => size(...o) < 0.62)
    const round = core.reduce((sum, o) => sum + size(...o) ** 2, 0) / core.length / 3
    let whole = 1
    const spots = offsets.map((o) => {
      const spot = new Float32Array(FRAMES * 4)
      let swallowed = false
      follow(star, path, o, (f, x, y, z, light) => {
        spot.set([x, y, z, light], f * 4)
        if (light && size(x, y, z) < 4.4) swallowed = true
        if (swallowed) eaten[f] += 1 / count
      })
      return spot
    })
    for (let f = 0; f < FRAMES; f++) {
      const j = Math.round((f * STEPS) / (FRAMES - 1)) * 6
      const x = path[j],
        y = path[j + 1],
        z = path[j + 2]
      const [u, v, near] = project(x, y, z)
      let xx = 0,
        xy = 0,
        yy = 0,
        n = 0
      offsets.forEach((o, k) => {
        if (!core.includes(o)) return
        const [a, b] = project(...spots[k].subarray(f * 4, f * 4 + 3))
        const p = (a - u) / (star.radius * near),
          q = (b - v) / (star.radius * near)
        xx += p * p
        xy += p * q
        yy += q * q
        n++
      })
      // The radius of the part that still holds together.
      whole = Math.min(whole, Math.sqrt(clamp((size(x, y, z) / star.tidal - 0.74) / 0.5)))
      table.set(
        [
          u,
          v,
          near,
          x * AXIS[0] + y * AXIS[1] + z * AXIS[2],
          size(x, y, z),
          xx / n / round,
          xy / n / round,
          yy / n / round,
          whole,
        ],
        f * 9,
      )
    }
    return table
  })
  return { bodies, eaten }
}

export const LINES = 320
/* The streams. Gas with the same binding energy shares an orbit, so each star is a sheaf of lines,
   ordered from its near side to its far side. The graphics chip strings the gas along them. The
   last column holds when a line came loose, the speed it had and the size of its star. */
export function shred(stars, cloud) {
  const random = dice(9001)
  const wide = FRAMES + 1
  const rows = stars.length * LINES + cloud.count
  const data = new Float32Array(rows * wide * 4)
  let at = 0
  for (const star of stars) {
    const path = course(star)
    for (let k = 0; k < LINES; k++, at++) {
      const side = (2 * k) / (LINES - 1) - 1
      const base = at * wide * 4
      const letGo = star.tidal * (0.74 + 0.5 * side * side)
      const every = STEPS / (FRAMES - 1)
      const s = [0, 0, 0, 0, 0, 0]
      let loose = false,
        before = null,
        since = SPAN * 2,
        speed = 0.2,
        worn = 0,
        next = 0,
        gone = false
      for (let i = 0; i <= STEPS; i++) {
        if (!loose) {
          const j = i * 6
          const r = size(path[j], path[j + 1], path[j + 2])
          piece(path, i, star, [(side * path[j]) / r, (side * path[j + 1]) / r, (side * path[j + 2]) / r], s)
          if (r < letGo) {
            loose = true
            // It came off somewhere between two steps. Without this, neighbours would be ragged.
            const was = i ? size(path[j - 6], path[j - 5], path[j - 4]) : r
            const back = was > r ? clamp((letGo - r) / (was - r)) : 0
            const late = back * STEP
            for (let c = 0; c < 3; c++) {
              if (back) s[c] += (before[c] - s[c]) * back
              s[c + 3] = path[j + c + 3] + (back ? (path[j + c - 3] - path[j + c + 3]) * back : 0)
            }
            speed = size(s[3], s[4], s[5])
            if (late) advance(s, 0, late)
            since = i * STEP - late
          } else before = [s[0], s[1], s[2]]
        }
        if (i >= next - 0.001) {
          const age = Math.max(0, i * STEP - since)
          const light = gone
            ? 0
            : smooth(0, 10, age) * Math.exp(-worn / 70) * (1 - 0.55 * smooth(80, 260, age))
          data.set([s[0], s[1], s[2], light], base + Math.round(next / every) * 4)
          next += every
        }
        if (loose && !gone) {
          worn += advance(s, i * STEP - since)
          if (size(s[0], s[1], s[2]) < 1.3) gone = true
        }
      }
      data.set([since, speed, star.radius, 0], base + FRAMES * 4)
    }
  }
  // Loose dust that was already around the hole, on slower orbits that take it in.
  for (; at < rows; at++) {
    const base = at * wide * 4
    const angle = random() * 2 * Math.PI,
      far = cloud.inner + (cloud.outer - cloud.inner) * Math.sqrt(random())
    const s = launch({
      at: [Math.cos(angle) * far * cloud.wide, Math.sin(angle) * far],
      tilt: 0.42 + 0.4 * random(),
      spin: 1.2 + 1.5 * random(),
    })
    const every = STEPS / (FRAMES - 1)
    let next = 0,
      worn = 0,
      gone = false
    for (let i = 0; i <= STEPS; i++) {
      if (i >= next - 0.001) {
        const light = gone ? 0 : smooth(0, 30, i * STEP) * Math.exp(-worn / 50)
        data.set([s[0], s[1], s[2], light], base + Math.round(next / every) * 4)
        next += every
      }
      if (gone) continue
      worn += advance(s, 20 + i * STEP * 0.3)
      if (size(s[0], s[1], s[2]) < 1.3) gone = true
    }
  }
  return { data, rows, dust: cloud.count }
}
