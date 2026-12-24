/* What the camera, the light and the moving parts do in each scene.
   t runs from 0 to 1 while the visitor scrolls through the scene. */
import { SOLIDS, COUNCIL, seat, DESK, onScreen, CITY, tower, square, ROUTE, OPENING } from './shapes.js'
import { TAU, rad, clamp, lerp, smooth, mix3, path, orbit, through, still, turn, moved } from './math.js'

const { sin, max, min, exp, PI } = Math
const FOCAL = 1 / Math.tan(17.5 * rad)

/* The free part of the screen, next to the words. Values are fractions of half the screen. */
export function frame(width, height) {
  const ratio = width / height,
    tall = ratio < 0.86,
    low = height < 520
  return {
    ratio,
    tall,
    low,
    fx: FOCAL / ratio,
    fy: FOCAL,
    x: tall ? 0 : low ? 0.42 : 0.33,
    y: tall ? 0.3 : 0.05,
    w: tall ? 0.93 : low ? 0.54 : 0.64,
    h: tall ? 0.56 : 0.8,
  }
}
// Distance at which something of this size fills the free part.
const fit = (f, w, h) => max((w * f.fx) / f.w, (h * f.fy) / f.h)

const BLUE = { a: [0.006, 0.022, 0.085], b: [0.01, 0.06, 0.21], c: [0.004, 0.03, 0.12] }
const base = (f, extra) => ({
  shift: [f.x, f.y],
  aperture: 0.026,
  dot: 0.0062,
  gain: 1,
  veil: [0.1, 0.6, 0],
  rise: 1,
  pulse: 0,
  drawn: 1,
  order: 1,
  hop: 9,
  cover: 0,
  sheen: 0,
  skin: 2,
  groups: null,
  lamp: null,
  screen: null,
  marks: [],
  haze: BLUE,
  density: 1,
  glow: 0.62,
  exposure: 1.12,
  dust: [[0.42, 0.66, 1], [0.9, 0.96, 1]],
  ...extra,
})

/* ---------- Seven days a week, fifty-three weeks: where the picture keeps its squares ---------- */
const GRID = { left: -0.8197, right: 0.9222, top: 0.1763, bottom: -0.566 }

const deskWay = path([
  // t, target in metres, yaw, pitch, distance
  [0, 0, 1.03, -0.05, 158, 9, 2.75],
  [0.3, 0, 0.98, 0.14, 84, 17, 2.7],
  [0.54, 0.02, 1.08, -0.02, 22, 14, 2.5],
  [0.8, 0, 1.11, -0.3, 0, 6, 2.3],
  [1, 0, 1.11, -0.3, 0, 5.7, 2.16],
])
const cityWay = path([
  // t, target, yaw, pitch, distance factor
  [0, 0.1, -0.4, 0, 0, 88, 1.06],
  [0.16, 0.06, -0.4, 0, 0, 82, 1.02],
  [0.5, 0, -0.16, 0, -26, 25, 0.84],
  [1, 0.1, -0.12, 0, 11, 15, 0.97],
])
const chessWay = path([
  // t, target, yaw, pitch, distance factor
  [0, 0, -0.42, 0.1, -34, 30, 1],
  [0.45, 0.1, -0.4, 0, -8, 27, 0.92],
  [0.74, 0.34, -0.36, -0.2, 16, 25, 0.84],
  [1, 1.02, -0.34, -0.74, 36, 21, 0.7],
])

// The knight waits on each square, then jumps.
const KNIGHT = { from: 0.1, to: 0.8, rest: 0.26, high: 0.42 }
export function leap(t) {
  const p = clamp((t - KNIGHT.from) / (KNIGHT.to - KNIGHT.from)) * 3
  const k = min(2, Math.floor(p)),
    u = smooth(KNIGHT.rest, 1, p - k)
  return { k, u, path: (k + u) / 3 }
}
// Which way it looks on each square: always side-on to the camera, and at the end at the king.
const facing = [150, 168, 346, 387].map((d) => d * rad)

const LAMP = 0.5
export const SCENES = {
  galaxy(t, clock, f) {
    const far = f.tall ? 6.4 : fit(f, 2.05, 1.5)
    return base(f, {
      form: 'galaxy',
      camera: { yaw: 0.4 - clock * 0.035, pitch: lerp(0.5, 0.82, t), dist: far * lerp(1.04, 0.8, t), roll: f.tall ? 0.32 : 0.24 },
      aperture: 0.03,
      dot: 0.0062,
      gain: 0.8,
      glow: 0.6,
      haze: { a: [0.012, 0.018, 0.085], b: [0.03, 0.05, 0.24], c: [0.02, 0.028, 0.14] },
      dust: [[0.5, 0.66, 1], [1, 0.86, 0.72]],
    })
  },

  brain(t, clock, f) {
    return base(f, {
      form: 'brain',
      camera: { x: 0, y: -0.08, yaw: lerp(-0.78, 0.5, t) + sin(clock * 0.16) * 0.09, pitch: lerp(0.2, 0.1, t) + sin(clock * 0.11) * 0.03, dist: fit(f, 1.72, 1.42) * lerp(1.04, 0.9, t) },
      cover: 0.0205,
      sheen: 0.42,
      pulse: 1,
      dot: 0.0058,
      glow: 0.56,
    })
  },

  solids(t, clock, f) {
    const groups = still(new Float32Array(72))
    const step = clamp(t * 1.12 - 0.02) * 5
    const marks = SOLIDS.map(({ at, size }, i) => {
      const near = f.tall ? exp(-((step - i - 0.5) ** 2) * 2.2) : smooth(i - 0.1, i + 0.5, step) * (1 - smooth(i + 0.9, i + 1.5, step))
      turn(groups, i + 1, at, {
        yaw: clock * (0.2 + i * 0.024) * (i % 2 ? -1 : 1) + t * 2.4 + i,
        pitch: clock * 0.11 + i * 1.3 + t * 1.1,
        move: [0, sin(clock * 0.5 + i * 1.7) * 0.035, near * 0.18],
        size: 1 + near * 0.12,
      })
      return [at[0], at[1] - size * 1.18, at[2] + near * 0.18]
    })
    // A phone shows one at a time, so there the camera travels along the thread.
    const i = clamp(step - 0.5, 0, 4),
      a = SOLIDS[Math.floor(i)].at,
      b = SOLIDS[min(4, Math.floor(i) + 1)].at,
      u = smooth(0.12, 0.88, i % 1)
    const here = mix3(a, b, u)
    return base(f, {
      form: 'solids',
      camera: f.tall
        ? { x: here[0], y: here[1] * 0.8, z: here[2], yaw: sin(clock * 0.13) * 0.08, pitch: 0.06, dist: fit(f, 0.98, 0.9) }
        : { x: lerp(-0.12, 0.12, t), y: -0.04, yaw: lerp(-0.2, 0.2, t) + sin(clock * 0.13) * 0.05, pitch: 0.08 + sin(clock * 0.1) * 0.03, dist: fit(f, f.low ? 2.15 : 1.98, 1.16) },
      // A phone needs room for the question under the form.
      shift: [f.x, f.y + (f.tall ? 0.12 : f.low ? 0.17 : 0)],
      groups,
      marks,
      step: min(4, Math.floor(step)),
      dot: 0.0058,
      gain: 0.78,
      glow: 0.52,
      aperture: 0.03,
      haze: { a: [0.007, 0.022, 0.082], b: [0.014, 0.058, 0.2], c: [0.024, 0.03, 0.08] },
    })
  },

  council(t, clock, f) {
    const groups = still(new Float32Array(72)),
      order = smooth(0.2, 0.72, t)
    turn(groups, 1, COUNCIL.core, { yaw: clock * 0.5, pitch: 0.4 + clock * 0.21, size: lerp(0.62, 1.24, order) * (1 + 0.03 * sin(clock * 2)) })
    return base(f, {
      form: 'council',
      // Starts and ends between two people, so the core stays in view.
      camera: { y: -0.12, yaw: lerp(-1, 0, smooth(0, 0.8, t)) * (TAU / 6) + sin(clock * 0.12) * 0.07, pitch: lerp(0.36, 0.22, t), dist: fit(f, f.tall ? 1.86 : 1.95, 1.12) * lerp(1.04, 0.9, t) },
      groups,
      order,
      lamp: { at: COUNCIL.core, tint: [1, 0.6, 0.25], power: lerp(0.35, 1.7, order) },
      cover: 0.0135,
      sheen: 0.46,
      gain: 1.4,
      dot: 0.0057,
      glow: 0.6,
      marks: [...Array.from({ length: 6 }, (_, i) => [seat(i)[0], COUNCIL.floor + 1.98 * COUNCIL.scale, seat(i)[1]]), [0, COUNCIL.core[1] + 0.46, 0]],
      haze: { a: [0.009, 0.018, 0.085], b: [0.03, 0.04, 0.2], c: mix3([0.004, 0.026, 0.09], [0.07, 0.04, 0.022], order * LAMP) },
    })
  },

  desk(t, clock, f) {
    const [x, y, z, yaw, pitch, dist] = deskWay(t)
    const s = DESK.scale,
      o = DESK.origin
    // At the end the picture fills this much of the free part, whatever the screen.
    const close = smooth(0.52, 0.84, t)
    const wide = f.tall ? 0.97 : 0.86
    const look = ((DESK.wide * s) / 2) * (f.fx / (f.w * wide))
    const away = max(dist * s, f.tall ? fit(f, 1.42, 1) : 0)
    const d = lerp(away, look * lerp(1.08, 0.98, smooth(0.8, 1, t)), close)
    const boot = smooth(0.08, 0.34, t)
    const near = smooth(0.56, 0.86, t)
    return base(f, {
      form: 'desk',
      camera: { x: (x - o[0]) * s, y: (y - o[1]) * s, z: (z - o[2]) * s, yaw: (yaw + sin(clock * 0.2) * 1.4 * (1 - close)) * rad, pitch: pitch * rad, dist: d },
      shift: [f.x, f.y + (f.tall ? 0.02 : 0.14) * close],
      // The person sits well in front of the screen, so the lens stays small until they are gone.
      aperture: lerp(0.011, 0.026, close),
      cover: 0.0145,
      sheen: 0.48,
      skin: 1.5,
      dot: 0.0057,
      gain: lerp(1.45, 0.62, close),
      glow: lerp(0.6, 0.34, close),
      // The person turns to dust as the camera passes through to the screen.
      veil: [lerp(0.1, d - 0.8, near), lerp(0.6, d - 0.42, near), 0],
      lamp: { at: onScreen(0, 0, 0.12), tint: [0.5, 0.78, 1], power: boot * lerp(1.25, 0.3, close) },
      screen: { boot, light: lerp(1.5, 1.02, close), near: close },
      marks: [onScreen(-0.98, 1.1, 0), onScreen(0.98, -1.1, 0)],
      haze: { a: [0.008, 0.018, 0.075], b: [0.02, 0.05, 0.18], c: [0.03, 0.026, 0.06] },
      wander: 0.5,
    })
  },

  skyline(t, clock, f) {
    const [x, y, z, yaw, pitch, k] = cityWay(t)
    const half = CITY.step * 27
    return base(f, {
      form: 'skyline',
      camera: { x, y, z, yaw: (yaw + sin(clock * 0.15) * 2 * smooth(0.3, 0.6, t)) * rad, pitch: pitch * rad, dist: fit(f, half * 1.13, 0.9) * k },
      shift: [f.x, f.y + (f.tall ? 0.02 : 0.1) * (1 - smooth(0.1, 0.6, t))],
      rise: smooth(0.1, 0.62, t),
      drawn: smooth(0.1, 0.62, t),
      cover: 0.0115,
      sheen: 0.42,
      gain: 1.6,
      dot: 0.0056,
      glow: 0.6,
      marks: [tower(0, 6), tower(52, 6)],
      haze: { a: [0.002, 0.028, 0.045], b: [0.004, 0.085, 0.09], c: [0.003, 0.05, 0.045] },
      dust: [[0.4, 1, 0.72], [0.86, 1, 0.94]],
    })
  },

  chess(t, clock, f) {
    const [x, y, z, yaw, pitch, k] = chessWay(t)
    const groups = still(new Float32Array(72)),
      jump = leap(t)
    const a = square(ROUTE[jump.k]),
      b = square(ROUTE[jump.k + 1]),
      home = square(ROUTE[0]),
      u = jump.u
    const lift = KNIGHT.high * 4 * u * (1 - u)

    const move = [lerp(a[0], b[0], u) - home[0], lift, lerp(a[2], b[2], u) - home[2]]
    turn(groups, 1, home, { yaw: lerp(facing[jump.k], facing[jump.k + 1], smooth(0.05, 0.95, u)) - 1.9, move, size: 1.12 })
    // Mate: the king goes over.
    const fall = smooth(0.84, 0.97, t) ** 2,
      corner = square('h8')
    turn(groups, 2, [corner[0] + 0.12, corner[1], corner[2]], { roll: -fall * 1.42 })
    const dist = fit(f, 1.86, 1.2) * k,
      near = smooth(0.62, 0.9, t)
    return base(f, {
      form: 'chess',
      camera: { x, y, z, yaw: (yaw + sin(clock * 0.14) * 1.6) * rad, pitch: pitch * rad, dist },
      // White's other pieces turn to dust in front of the camera, so the last move stands alone.
      veil: [lerp(0.1, dist * 0.885, near), lerp(0.6, dist * 1.04, near), f.tall ? 0 : 0.35 * near],
      groups,
      cover: 0.0125,
      sheen: 0.42,
      gain: 1.4,
      dot: 0.0058,
      // The knight carries its own light across the board.
      lamp: { at: [home[0] + move[0], home[1] + 0.34 + lift, home[2] + move[2]], tint: [1, 0.66, 0.3], power: 0.42 },
      drawn: jump.path + 0.001,
      hop: t < 0.02 ? 0.5 : jump.path * 3 >= 2.98 ? 9 : jump.k + 0.5,
      // A move's name rides above the knight, and stays on the square when it jumps on.
      marks: ROUTE.slice(1).map((at, i) => {
        const p = square(at),
          done = jump.path * 3
        return [p[0], p[1] + lerp(0.02, 0.62, smooth(i + 0.7, i + 0.96, done) * (1 - smooth(i + 1, i + 1.3, done))), p[2]]
      }),
      step: jump.path * 3,
      haze: { a: [0.008, 0.02, 0.08], b: [0.02, 0.05, 0.19], c: [0.026, 0.03, 0.08] },
      dust: [[0.42, 0.66, 1], [1, 0.84, 0.6]],
    })
  },

  emblem(t, clock, f) {
    return base(f, {
      form: 'emblem',
      camera: { yaw: sin(clock * 0.42) * 0.44, pitch: sin(clock * 0.31) * 0.1, dist: fit(f, 1.8, 1.8) * lerp(1.06, 0.96, t) },
      dot: 0.0056,
      glow: 0.55,
      // On a phone the words follow below, so there it leaves with the page instead of staying behind them.
      shift: f.tall ? [0, 0.34 + 2 * f.gone] : [0.42, 0.02],
      gain: 0.9,
    })
  },
}
export const FORMS = Object.keys(SCENES)
export { GRID }

/* The last frame of the section above, as dust: a flat picture right in front of the camera.
   It is no stop of its own. It only turns into the galaxy, so it borrows that light. */
SCENES.opening = (t, clock, f) => ({ ...SCENES.galaxy(0, clock, f), form: 'opening', steady: true, camera: { dist: OPENING.dist } })

/* ---------- From scene state to one frame ---------- */

const still0 = still(new Float32Array(72))
const pose = (part, f, push, sway) => {
  const c = part.camera
  const views = new Float32Array(16)
  orbit(views, 0, { ...c, yaw: (c.yaw ?? 0) + sway[0], pitch: (c.pitch ?? 0) + sway[1], dist: c.dist * push })
  return views
}

export function director() {
  let last = null
  /* from and to are { name, t }. m runs from 0 to 1 while one becomes the other. */
  return function compose({ from, to, m, clock, size, gone = 0, travel = 0, speed = 0, sway = [0, 0], pointer = [0, 0, 0], share = 1, motes = 5000, ground = 1 }) {
    const f = { ...frame(size[0], size[1]), gone }
    const A = SCENES[from.name](from.t, clock, f),
      B = from.name === to.name ? A : SCENES[to.name](to.t, clock, f)
    const same = A === B || m >= 1
    // The opening has to match the page to the pixel, so its camera never moves.
    const steady = !same && A.steady
    const rush = same ? 0 : sin(PI * clamp(m)) * (steady ? 0.5 : 1),
      e = smooth(0.1, 0.95, m)
    const viewA = steady ? pose(A, f, 1, [0, 0]) : pose(A, f, 1 - 0.42 * smooth(0, 0.7, m), sway),
      viewB = same ? pose(B, f, 1, sway) : pose(B, f, 1 + (steady ? 0.16 : 0.4) * (1 - smooth(0.25, 1, m)), sway)
    const viewS = orbit(new Float32Array(16), 0, { yaw: clock * 0.05 + sway[0] * 2, pitch: 0.12 + sway[1] * 2, dist: lerp(3.3, 1.7, smooth(0, 1, m)), roll: 0.12 })
    const key = from.name + to.name
    const drift = [sway[0] * 2.4, -sway[1] * 2 + travel * 0.35, travel * 1.1 + clock * 0.05, sway[0] * 0.12]
    const shift = same || steady ? B.shift : [lerp(A.shift[0], B.shift[0], e), lerp(A.shift[1], B.shift[1], e)]
    const keep = last && last.key === key ? last : null
    const now = { key, viewA, viewB, viewS, drift, shift, m, clock }
    const was = keep ?? now
    last = now
    const both = (a, b) => {
      const out = new Float32Array(32)
      out.set(a, 0)
      out.set(b, 16)
      return out
    }
    const blend = (name) => (same ? B[name] : lerp(A[name], B[name], e))
    const part = (s, views, reveal) => ({ ...s, views, reveal, groups: s.groups ?? still0 })
    const pictured = A.screen && !same ? [A, 1 - smooth(0.02, 0.3, m)] : B.screen ? [B, same ? 1 : smooth(0.7, 1, m)] : null
    const mark = m > 0.5 || same ? B : A
    const lamp = mark.lamp
      ? { at: through(mark === B ? viewB : viewA, 0, mark.lamp.at), tint: mark.lamp.tint, power: mark.lamp.power * (same ? 1 : mark === B ? smooth(0.72, 1, m) : 1 - smooth(0, 0.28, m)) }
      : { at: [0, 0, 0], tint: [0, 0, 0], power: 0 }
    return {
      f,
      focal: [f.fx, f.fy],
      time: clock,
      before: was.clock,
      shutter: 0.62,
      share,
      from: same ? null : part(A, both(viewA, was.viewA), 1 - smooth(0, 0.22, m)),
      to: part(B, both(viewB, was.viewB), same ? 1 : smooth(0.74, 1, m)),
      lamp,
      scatter: both(viewS, was.viewS),
      morph: same ? [1, 1] : [m, was.m],
      wander: same ? 1 : (A.wander ?? B.wander ?? 1),
      shift: [...shift, ...was.shift],
      veil: same ? B.veil : mix3(A.veil, B.veil, smooth(0, 0.3, m)),
      pointer,
      look: {
        focus: lerp(A.camera.dist, B.camera.dist, same ? 1 : e),
        aperture: blend('aperture') * (1 + rush * 0.8),
        // Dots shrink less than the form does, so a small screen still glows.
        dot: blend('dot') * Math.sqrt(max(0.6, lerp(A.camera.dist, B.camera.dist, same ? 1 : e) / 5.2)),
        // Streaks add up, so the change itself is dimmer than the forms.
        gain: blend('gain') * (1 - 0.42 * rush),
      },
      haze: {
        a: same ? B.haze.a : mix3(A.haze.a, B.haze.a, e),
        b: same ? B.haze.b : mix3(A.haze.b, B.haze.b, e),
        c: same ? B.haze.c : mix3(A.haze.c, B.haze.c, e),
        x: shift[0],
        y: shift[1],
        travel,
        roll: 0.2 * travel + sway[0] * 0.3,
        density: blend('density') * ground,
        rush: rush + min(1, speed),
      },
      motes: {
        count: motes,
        focus: 3.4,
        aperture: 0.03 * (1 + rush),
        size: 0.0072,
        gain: 0.9 + 0.5 * rush,
        shutter: 0.8,
        now: new Float32Array([drift[0], drift[1], drift[2] + smooth(0, 1, m) * 0, drift[3]]),
        before: new Float32Array(was.drift),
        a: same ? B.dust[0] : mix3(A.dust[0], B.dust[0], e),
        b: same ? B.dust[1] : mix3(A.dust[1], B.dust[1], e),
        fade: ground,
      },
      screen: pictured && pictured[1] > 0 ? { ...pictured[0].screen, here: pictured[1], view: pictured[0] === A && !same ? viewA : viewB } : null,
      film: { glow: blend('glow') * (1 + 0.1 * rush), exposure: blend('exposure'), split: 0.0006 + 0.008 * rush + 0.006 * min(1, speed) },
      marks: { at: mark.marks, view: mark === B ? viewB : viewA, shift, groups: mark.groups, step: mark.step ?? 0, name: mark === B ? to.name : from.name },
    }
  }
}
export { moved }
