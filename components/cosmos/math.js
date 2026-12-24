/* Small shared helpers. Matrices are column-major, as WebGL wants them. */
const { sin, cos, max, min, PI } = Math
export const TAU = PI * 2
export const rad = PI / 180
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

/* A curve through keyframes, each written as [time, ...values], without sudden turns. */
export function path(keys) {
  const slope = keys.map((k, i) => {
    const a = keys[max(0, i - 1)],
      b = keys[min(keys.length - 1, i + 1)]
    return k.map((v, q) => {
      if (i === 0 || i === keys.length - 1) return 0
      // A value that peaks here stops here, so nothing overshoots.
      return (k[q] - a[q]) * (b[q] - k[q]) <= 0 ? 0 : (b[q] - a[q]) / (b[0] - a[0])
    })
  })
  return (t) => {
    let i = 0
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++
    const a = keys[i],
      b = keys[i + 1],
      span = b[0] - a[0],
      u = clamp((t - a[0]) / span)
    const u2 = u * u,
      u3 = u2 * u
    return a
      .map(
        (v, q) =>
          v * (2 * u3 - 3 * u2 + 1) +
          b[q] * (3 * u2 - 2 * u3) +
          slope[i][q] * span * (u3 - 2 * u2 + u) +
          slope[i + 1][q] * span * (u3 - u2),
      )
      .slice(1)
  }
}

/* The camera circles a target. Pitch may reach straight down. */
export function orbit(out, at, { x = 0, y = 0, z = 0, yaw = 0, pitch = 0, dist = 4, roll = 0 }) {
  const cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch),
    cr = cos(roll),
    sr = sin(roll)
  const right = [cy, 0, -sy],
    up = [-sp * sy, cp, -sp * cy],
    back = [sy * cp, sp, cy * cp]
  for (let q = 0; q < 3; q++) {
    const r = right[q],
      u = up[q]
    out[at + q * 4] = r * cr + u * sr
    out[at + q * 4 + 1] = u * cr - r * sr
    out[at + q * 4 + 2] = back[q]
    out[at + q * 4 + 3] = 0
  }
  for (let q = 0; q < 3; q++) out[at + 12 + q] = -(out[at + q] * x + out[at + 4 + q] * y + out[at + 8 + q] * z)
  out[at + 14] -= dist
  out[at + 15] = 1
  return out
}
export const through = (m, at, [x, y, z]) => [
  m[at] * x + m[at + 4] * y + m[at + 8] * z + m[at + 12],
  m[at + 1] * x + m[at + 5] * y + m[at + 9] * z + m[at + 13],
  m[at + 2] * x + m[at + 6] * y + m[at + 10] * z + m[at + 14],
]

/* Up to six parts of a form can move on their own. Each is a 3 by 4 matrix, by rows. */
export function still(out) {
  for (let g = 0; g < 6; g++)
    for (let i = 0; i < 12; i++) out[g * 12 + i] = i % 5 === 0 ? 1 : 0
  return out
}
// Turns part g by yaw, then pitch, then roll around a point, and moves it.
export function turn(out, g, about, { yaw = 0, pitch = 0, roll = 0, move = [0, 0, 0], size = 1 }) {
  const cy = cos(yaw),
    sy = sin(yaw),
    cx = cos(pitch),
    sx = sin(pitch),
    cz = cos(roll),
    sz = sin(roll)
  const m = [
    cz * cy - sz * sx * sy, -sz * cx, cz * sy + sz * sx * cy,
    sz * cy + cz * sx * sy, cz * cx, sz * sy - cz * sx * cy,
    -cx * sy, sx, cx * cy,
  ]
  for (let r = 0; r < 3; r++) {
    let shift = about[r] + move[r]
    for (let c = 0; c < 3; c++) {
      const v = m[r * 3 + c] * size
      out[g * 12 + r * 4 + c] = v
      shift -= v * about[c]
    }
    out[g * 12 + r * 4 + 3] = shift
  }
  return out
}
export const moved = (groups, g, [x, y, z]) =>
  [0, 1, 2].map((r) => groups[g * 12 + r * 4] * x + groups[g * 12 + r * 4 + 1] * y + groups[g * 12 + r * 4 + 2] * z + groups[g * 12 + r * 4 + 3])
