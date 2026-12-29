/* One scroll position drives both the camera and the controls. The play button
   advances the same timeline, so manual scrolling can take over at any point. */
import { prepareSuns } from './suns'
import { outline, FRAMES, SPAN } from './infall'
export function mountStage(signal) {
  const listen = (target, type, handler, options = {}) =>
    target.addEventListener(type, handler, { ...options, signal })
  let frameId = 0
  const get = (selector) => document.querySelector(selector)
  const intro = get('#intro'),
    stage = get('.stage'),
    reveal = get('.reveal')
  const sky = get('.sky'),
    title = get('h1'),
    line = get('.reveal p'),
    action = get('.action')
  const play = get('#play'),
    merge = get('#merge'),
    sound = get('#sound')
  const group = get('#disciplines')
  const timeline = get('#scrub')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const dust = get('#dust').getContext('2d'),
    burst = get('#burst').getContext('2d')
  const sunCanvas = get('#suns'),
    backup = get('#fallback')
  const portrait = get('#stardust')
  const box = { x: 0, y: 0, size: 0 }
  const tau = 2 * Math.PI
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const lerp = (a, b, t) => a + (b - a) * t
  function smooth(a, b, p) {
    const t = clamp((p - a) / (b - a))
    return t * t * (3 - 2 * t)
  }
  let randomState = 168
  const random = () => (randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0) / 4294967296
  const points = Array.from({ length: 760 }, () => ({
    x: random() - 0.5,
    y: random() - 0.5,
    z: random(),
    size: 0.25 + random() ** 5 * 1.25,
    phase: random() * tau,
  }))
  const sparks = Array.from({ length: 724 }, () => {
    const a = random() * tau,
      v = 0.04 + Math.pow(random(), 1.8)
    return { x: Math.cos(a) * v, y: Math.sin(a) * v, speed: v, size: 0.4 + random() * 1.35 }
  })
  // x, y, radius for each composition. Depth changes parallax, `spin` how close the first pass comes,
  // `sink` how fast the star is already falling.
  const bodies = [
    {
      wide: [0.139, 0.61, 0.154],
      tall: [0.232, 0.255, 0.148],
      tint: [0.44, 0.145, 1],
      seed: 1.6,
      spin: 2.35,
      sink: 0.045,
      z: 0.75,
    },
    {
      wide: [0.26, 0.271, 0.102],
      tall: [0.72, 0.229, 0.121],
      tint: [0.07, 0.442, 1],
      seed: 4.1,
      spin: 2.2,
      sink: 0.05,
      z: 0.34,
    },
    {
      wide: [0.844, 0.329, 0.133],
      tall: [0.764, 0.7, 0.147],
      tint: [1, 0.066, 0.201],
      seed: 2.9,
      spin: 2.4,
      sink: 0.09,
      z: 0.61,
    },
    {
      wide: [0.759, 0.705, 0.104],
      tall: [0.238, 0.734, 0.113],
      tint: [0.028, 0.93, 0.706],
      seed: 6.8,
      spin: 2.2,
      sink: 0.0,
      z: 0.48,
    },
  ]
  const labels = [...group.querySelectorAll('button')]
  const focus = bodies.map(() => 0)
  const hint = document.createElement('div')
  hint.setAttribute('aria-hidden', 'true')
  hint.className = 'hint'
  stage.append(hint)
  let pinned = -1,
    hover = -1,
    active = -1
  let width,
    height,
    span,
    ratio,
    cx,
    cy,
    suns = null,
    visible = true,
    dirty = true
  let progress = 0,
    time = 0,
    lastTime = 0,
    playing = false,
    from = 0,
    started = 0,
    lastState = ''
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
  const mark = () => {
    dirty = true
  }
  function showLabel() {
    active = hover !== -1 ? hover : pinned
    labels.forEach((el, i) => {
      el.classList.toggle('active', i === active)
      el.setAttribute('aria-pressed', String(i === pinned))
    })
    hint.textContent = active === -1 ? '' : labels[active].querySelector('small').textContent
    mark()
  }
  labels.forEach((el, i) => {
    listen(el, 'pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        hover = i
        showLabel()
      }
    })
    listen(el, 'pointerleave', () => {
      hover = -1
      showLabel()
    })
    listen(el, 'focus', () => {
      if (el.matches(':focus-visible')) {
        hover = i
        showLabel()
      }
    })
    listen(el, 'blur', () => {
      hover = -1
      showLabel()
    })
    listen(el, 'click', () => {
      pinned = pinned === i ? -1 : i
      showLabel()
    })
  })
  listen(stage, 'click', (e) => {
    if (e.target.closest('a')) stop()
    if (!e.target.closest('.star')) {
      pinned = hover = -1
      showLabel()
    }
  })
  listen(stage, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || motion.matches) return
    mouse.tx = e.clientX / width - 0.5
    mouse.ty = e.clientY / height - 0.5
  })
  listen(stage, 'pointerleave', () => {
    mouse.tx = mouse.ty = 0
  })
  function resize() {
    width = stage.clientWidth
    height = stage.clientHeight
    box.x = portrait.offsetLeft
    box.y = portrait.offsetTop
    box.size = portrait.offsetWidth
    ratio = width / height
    cx = width / 2
    cy = height * 0.49
    // End just inside the sticky section even at fractional browser zoom.
    span = Math.max(1, intro.offsetHeight - height - 2)
    // Match the interactive area to each photosphere as well as its label.
    const size = measure()
    labels.forEach((label, i) => {
      const preset = ratio <= 1 ? bodies[i].tall : bodies[i].wide
      label.style.setProperty('--diameter', size * 2 * preset[2] + 'px')
    })
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2500000 / (width * height)))
    for (const canvas of [dust.canvas, sunCanvas, backup, burst.canvas]) {
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
    }
    dust.setTransform(scale, 0, 0, scale, 0, 0)
    burst.setTransform(scale, 0, 0, scale, 0, 0)
    prepare(size)
    mark()
  }

  const measure = () => (ratio <= 1 ? Math.min(width, height * 0.62) : Math.min(height, width * 0.615))
  const HOLE = 0.084,
    SHRINK = 0.62
  // One horizon radius in pixels: the shadow is 2.6 times wider.
  const unitOf = (size) => (size * HOLE) / 2.598
  let plan = null,
    planned = 0,
    worker = null,
    gas = null
  /* Works out the four orbits for this screen shape. The gas itself follows in the background. */
  function prepare(size) {
    // Turning reduced motion off later still needs the gas.
    if (plan && (gas || worker || motion.matches) && Math.abs(ratio / planned - 1) < 0.012) return
    planned = ratio
    const unit = unitOf(size)
    const stars = bodies.map((b) => {
      const [u, v, r] = ratio <= 1 ? b.tall : b.wide
      // Seen from nearer by at first, so they look smaller once the fall takes them away.
      const radius = (r * size * SHRINK) / unit
      return {
        at: [((u - 0.5) * width) / unit, ((0.49 - v) * height) / unit],
        radius,
        tidal: radius * 3.4,
        tilt: 0.5,
        spin: b.spin,
        sink: b.sink,
      }
    })
    plan = outline(stars)
    if (motion.matches || !window.Worker) return
    worker?.terminate()
    worker = new Worker(new URL('./infall.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      gas = data
      worker = null
      suns?.fill(gas)
      mark()
    }
    const wide = Math.max(1, Math.min(2, ratio)),
      outer = height / unit / Math.max(1.6, 1.6 / ratio)
    worker.postMessage({
      stars,
      cloud: { inner: 7, outer: Math.min(26, outer), wide, count: width < 700 ? 700 : 1500 },
    })
  }
  // The scroll position as a time in the simulation. It starts from rest.
  const START = 0.035,
    END = 0.66
  function moment(p) {
    const x = clamp((p - START) / (END - START))
    return (SPAN * (x * x * 1.09)) / (x + 0.09)
  }
  const row = new Float32Array(9)
  function read(table, at) {
    const f = Math.min(FRAMES - 1.001, (at / SPAN) * (FRAMES - 1)),
      i = Math.floor(f),
      x = f - i
    for (let k = 0; k < 9; k++) row[k] = lerp(table[i * 9 + k], table[i * 9 + 9 + k], x)
    return row
  }
  // How much the hole has taken so far, from 0 to 1.
  function meal(p) {
    const f = Math.max(0, Math.min(FRAMES - 1.001, (moment(p) / SPAN) * (FRAMES - 1))),
      i = Math.floor(f)
    return lerp(plan.eaten[i], plan.eaten[i + 1], f - i) / plan.eaten[FRAMES - 1]
  }

  function frameBody(i, p, t, hole) {
    const b = bodies[i]
    const [u, v, near, above, far, xx, xy, yy, whole] = read(plan.bodies[i], moment(p))
    const size = measure()
    const phase = b.seed * 1.7
    // The gentle hovering ends when the fall begins.
    const calm = 1 - smooth(0.03, 0.2, p)
    const drift = motion.matches ? 0 : calm
    // The long and the short axis of what the tide has made of the core.
    const mean = (xx + yy) / 2,
      half = Math.hypot((xx - yy) / 2, xy)
    const tide = smooth(START, 0.14, p)
    const long = lerp(1, Math.sqrt(mean + half), tide),
      thin = lerp(1, Math.sqrt(Math.max(0.05, mean - half)), tide)
    return {
      ...b,
      x:
        hole.x +
        u * hole.unit +
        drift * (Math.cos(t * 0.19 + phase) * size * 0.008 - mouse.x * (42 * b.z - 26)),
      y:
        hole.y -
        v * hole.unit +
        drift * (Math.sin(t * 0.27 + phase) * size * 0.011 - mouse.y * (36 * b.z - 22)),
      radius:
        (((ratio <= 1 ? b.tall : b.wide)[2] *
          size *
          near *
          (0.3 + 0.7 * whole) *
          lerp(1, SHRINK, smooth(0.04, 0.27, p))) /
          plan.bodies[i][2]) *
        (1 + 0.1 * focus[i]),
      alpha: smooth(0.02, 0.5, whole),
      whole,
      height: above,
      heat: 0.7 * (1 - smooth(6, 13, far)),
      long,
      thin,
      rotation: -0.5 * Math.atan2(2 * xy, xx - yy),
      focus: focus[i],
    }
  }

  /* The hole grows a little with each star it takes. Then the camera falls towards it,
     until its edge lies along the bottom of the screen. */
  function frameHole(p, t) {
    const near = smooth(0.672, 0.917, p)
    const fed = 4 * meal(p)
    // Each star that arrives makes the disk flare up.
    const flare = near < 1 ? Math.min(1.1, 9 * Math.max(0, meal(p + 0.012) - meal(p - 0.018))) : 0
    const breath = motion.matches ? 0 : 0.012 * Math.sin(t * 0.8)
    const still = measure() * HOLE * (1 + 0.045 * fed)
    const small = still * (1 + 0.04 * flare + breath)
    const wide = Math.max(width * 0.77, height * 0.84)
    const radius = small * (wide / small) ** near
    const away = 1 - near
    return {
      x: cx - mouse.x * (20 * near + 26 * away),
      y: lerp(cy - small - mouse.y * 22 * away, height * 0.842, near) + radius,
      radius,
      unit: (radius * still) / small / 2.598,
      near,
      flare,
      light: 0.92 + 0.09 * fed,
    }
  }

  const view = { zoom: 1, x: 0, y: 0, power: 1 }
  function backdrop(t, p, hole) {
    dust.clearRect(0, 0, width, height)
    // The camera's fall towards the hole draws everything apart.
    const inward = smooth(0.06, 0.62, p)
    const warp = smooth(0.62, 0.86, p)
    const impulse = Math.sin(Math.PI * warp)
    view.zoom = 1.235 - 0.17 * inward * (1 - warp) + 0.065 * impulse
    view.x = -mouse.x * 8
    view.y = -mouse.y * 8
    view.power = 1 - smooth(0.02, 0.4, hole.near)
    sky.style.transform = 'scale(' + view.zoom + ') translate(' + view.x + 'px,' + view.y + 'px)'
    dust.fillStyle = '#dce9ff'
    dust.strokeStyle = '#c5d5ff'
    const list = suns.specks
    // The hole bends the light of the stars behind it: they are seen pushed out around it.
    const bend = view.power * (2.05 * hole.radius) ** 2
    let count = 0
    for (const s of points) {
      const spread = 1 + 0.32 * s.z
      let x = cx + s.x * (width + 50) * spread - mouse.x * 24 * s.z,
        y = height * 0.5 + s.y * (height + 50) * spread - mouse.y * 24 * s.z
      const dx = x - hole.x,
        dy = y - hole.y,
        far = Math.hypot(dx, dy) || 1
      const seen = (far + Math.sqrt(far * far + 4 * bend * (1 - smooth(5, 9.5, far / hole.radius)))) / 2
      x = hole.x + (dx / far) * seen
      y = hole.y + (dy / far) * seen
      const intensity = (0.46 + 0.25 * Math.sin(t * 0.77 + s.phase)) * (0.25 + s.z * 0.75)
      const ex = x + (x - cx) * impulse * s.z * 0.27,
        ey = y + (y - cy) * impulse * s.z * 0.27
      if (list) {
        list[count * 6] = x
        list[count * 6 + 1] = y
        list[count * 6 + 2] = ex
        list[count * 6 + 3] = ey
        list[count * 6 + 4] = s.size
        list[count * 6 + 5] = intensity
        count++
        continue
      }
      dust.globalAlpha = intensity
      dust.fillRect(x, y, s.size, s.size)
      if (impulse > 0.01) {
        dust.beginPath()
        dust.moveTo(x, y)
        dust.lineTo(ex, ey)
        dust.lineWidth = s.size * 0.55
        dust.stroke()
      }
    }
    dust.globalAlpha = 1
    return count
  }

  function flash(x, y, r, colour, amount) {
    burst.save()
    burst.translate(x, y)
    const g = burst.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, 'rgba(' + colour + ',1)')
    g.addColorStop(0.19, 'rgba(' + colour + ',.58)')
    g.addColorStop(0.53, 'rgba(' + colour + ',.14)')
    g.addColorStop(1, 'rgba(' + colour + ',0)')
    burst.globalAlpha = clamp(amount)
    burst.fillStyle = g
    burst.fillRect(-r, -r, r * 2, r * 2)
    burst.restore()
  }

  const hot = ['#fff0d6', '#ffc27d', '#ff8f3a', '#ff6a1c', '#ffa45c', '#e8480e']
  function effects(t, p, stars, hole) {
    burst.clearRect(0, 0, width, height)
    burst.globalCompositeOperation = 'lighter'
    const scale = Math.min(width, height)
    if (p < 0.66) {
      stars.forEach((b, i) => {
        if (b.alpha < 0.01) return
        const colour = b.tint.map((c) => Math.round(32 + c * 223)).join(',')
        burst.fillStyle = 'rgb(' + colour + ')'
        for (let k = 0; k < 105; k++) {
          const s = points[k + i * 113],
            age = (s.z + t * 0.065) % 1
          const a = s.phase + 0.16 * Math.sin(t * 0.32 + s.z * 7) + age * 0.18
          const r = b.radius * (1 + age * age * 0.62)
          const size = (0.36 + 1.2 * s.size) * Math.min(1.25, scale / 650)
          const x = b.x + Math.cos(a) * r,
            y = b.y + Math.sin(a) * r
          burst.globalAlpha = (1 - age) * smooth(0.55, 1, b.whole) * 0.84
          burst.fillRect(x, y, size, size)
        }
      })
    }
    // Embers rush past while the camera falls.
    const rush = smooth(0.655, 0.93, p)
    if (rush > 0 && rush < 1) {
      for (let k = 0; k < 420; k++) {
        const s = sparks[k],
          pt = points[k]
        const age = clamp(rush * 1.5 - pt.z * 0.5)
        if (!age || age === 1) continue
        const distance = scale * (0.16 + 1.5 * age ** 1.7) * (0.35 + 0.65 * s.speed)
        const dx = Math.cos(pt.phase) * distance,
          dy = Math.sin(pt.phase) * distance
        const tail = 0.05 + 0.22 * age
        burst.strokeStyle = hot[k % 6]
        burst.globalAlpha = Math.sin(Math.PI * age) * (0.2 + 0.6 * s.speed)
        burst.lineWidth = s.size * (0.5 + age)
        burst.beginPath()
        burst.moveTo(cx + dx * (1 - tail), cy + dy * (1 - tail))
        burst.lineTo(cx + dx, cy + dy)
        burst.stroke()
      }
    }
    if (hole.flare > 0.01) {
      flash(hole.x, hole.y, scale * (0.2 + hole.flare * 0.26), '255,104,32', hole.flare * 0.3)
    }
    // Nothing shines out of the shadow itself. Wiping it once is far cheaper than a clip,
    // which the graphics chip would apply again to each spark.
    if (p > 0.06) {
      burst.globalCompositeOperation = 'destination-out'
      burst.globalAlpha = 1
      burst.beginPath()
      burst.arc(hole.x, hole.y, hole.radius, 0, tau)
      burst.fill()
      burst.globalCompositeOperation = 'lighter'
    }
    // Embers circle with the disk, faster the closer they are, and slip over the edge.
    const orbiting = (0.3 + 0.7 * smooth(0.12, 0.4, p)) * (1 - smooth(0.1, 0.5, hole.near))
    if (orbiting > 0.01) {
      const roll = -0.19,
        cos = Math.cos(roll),
        sin = Math.sin(roll)
      const at = (age, phase) => {
        const r = hole.radius * (1.15 + 4.6 * (1 - age) ** 1.5)
        const a = phase - 7.5 * age * age - t * 0.12
        const x = Math.cos(a) * r,
          y = Math.sin(a) * r * 0.19
        return [hole.x + x * cos - y * sin, hole.y + y * cos + x * sin, Math.sin(a), r]
      }
      for (let k = 0; k < 230; k++) {
        const s = points[k + 400],
          age = (s.z + t * 0.045 + p * 1.4) % 1
        const [x, y, front, r] = at(age, s.phase)
        // The far half passes behind the hole.
        if (front < 0 && Math.abs(x - hole.x) < hole.radius * 1.25) continue
        const [px, py] = at(Math.max(0, age - 0.012), s.phase)
        burst.strokeStyle = hot[k % 6]
        burst.lineWidth = 0.35 + s.size * 0.75
        burst.globalAlpha = orbiting * Math.min(1, age * 6) * clamp((r / hole.radius - 1.1) * 4) * 0.62
        burst.beginPath()
        burst.moveTo(px, py)
        burst.lineTo(x, y)
        burst.stroke()
      }
    }
    burst.globalAlpha = 1
  }

  let lastPosition = -1
  function controls(p) {
    stage.classList.toggle('ended', p > 0.75)
    const state = playing ? 'playing' : p > 0.965 ? 'replay' : p > 0.03 ? 'continue' : 'play'
    if (lastState !== state) {
      lastState = state
      const caption = motion.matches
        ? state === 'replay'
          ? 'Show stars'
          : 'Show name'
        : { replay: 'Replay', playing: 'Pause', continue: 'Play intro', play: 'Play intro' }[state]
      play.className = state
      play.setAttribute('aria-label', caption)
      play.querySelector('.control-label').textContent = caption
    }
    merge.style.opacity = 1 - smooth(0.01, 0.115, p)
    const scrubbing = !motion.matches && (p > 0.095 || document.activeElement === timeline)
    if (timeline.inert === scrubbing) timeline.inert = !scrubbing
    timeline.style.opacity = scrubbing ? 1 : 0
    const position = Math.round(p * 1000)
    if (Number(timeline.value) !== position) timeline.value = String(position)
    if (lastPosition !== position) {
      lastPosition = position
      timeline.style.setProperty('--position', position / 10 + '%')
      timeline.setAttribute('aria-valuetext', Math.round(position / 10) + '%')
    }
    if (merge.inert !== scrubbing) merge.inert = scrubbing
    if (group.inert !== p > 0.22) {
      group.inert = p > 0.22
      if (group.inert) {
        hover = pinned = -1
        showLabel()
      }
    }
    if (reveal.inert !== p < 0.93) reveal.inert = p < 0.93
  }

  function paint(dt) {
    const p = motion.matches ? (progress > 0.45 ? 1 : 0) : progress
    const t = motion.matches ? 0 : time
    const ease = motion.matches ? 1 : 1 - Math.exp(-dt * 6.2)
    mouse.x = lerp(mouse.x, mouse.tx, ease)
    mouse.y = lerp(mouse.y, mouse.ty, ease)
    controls(p)
    const hole = frameHole(p, t)
    const specks = backdrop(t, p, hole)
    const stars = bodies.map((_, i) => {
      focus[i] = lerp(focus[i], active === i ? 1 : 0, ease)
      const body = frameBody(i, p, t, hole)
      const el = labels[i]
      el.style.transform =
        'translate3d(' +
        body.x +
        'px,' +
        body.y +
        'px,0) translate(-50%,-50%) scale(' +
        (1 - 0.3 * smooth(0.05, 0.25, p)) +
        ')'
      el.style.opacity = (1 - smooth(0.085, 0.227, p)) * (active !== -1 && active !== i ? 0.66 : 1)
      return body
    })
    suns.draw(width, height, t, stars, p, hole, {
      sky: view,
      specks,
      moment: moment(p),
      gas: 1 - smooth(0.02, 0.3, hole.near),
    })
    effects(t, p, stars, hole)
    const arrive = clamp((p - 0.731) / 0.234)
    const leave = motion.matches ? 0 : Number(intro.dataset.disperse || 0)
    const animated = suns.portrait && !motion.matches
    if (animated) suns.portrait(width, height, t, box, mouse, arrive, leave)
    portrait.style.opacity = animated ? 0 : smooth(0.24, 0.91, arrive) * (1 - leave)
    const appear = smooth(0.738, 0.9, p)
    reveal.style.opacity = appear
    title.style.transform = 'scale(' + (1.28 - 0.28 * appear) + ') translateY(' + (1 - appear) * 18 + 'px)'
    title.style.filter = appear === 1 ? 'none' : 'blur(' + (1 - appear) * 15 + 'px)'
    for (const [el, at] of [
      [line, 0.804],
      [action, 0.837],
    ]) {
      const factor = smooth(at, at + 0.15, p)
      el.style.opacity = factor
      el.style.translate = '0 ' + (1 - factor) * 30 + 'px'
    }
    if (audio) audio.update(p, visible)
  }

  function frame(ms) {
    const dt = Math.min(0.065, (ms - lastTime) * 0.001)
    if (!suns || !visible || document.hidden || (!dirty && !playing && motion.matches)) {
      lastTime = ms
      frameId = requestAnimationFrame(frame)
      return
    }
    // Leave headroom for the page on high refresh rate screens.
    if (!dirty && dt < (progress > 0.06 && progress < 0.92 ? 0.014 : 0.028)) {
      frameId = requestAnimationFrame(frame)
      return
    }
    if (playing) {
      const next = from + Math.max(0, ms - started) / 9600
      window.scrollTo(0, clamp(next) * span)
      if (next >= 1) playing = false
    }
    progress = clamp(window.scrollY / span)
    time += dt
    paint(dt)
    dirty = false
    lastTime = ms
    frameId = requestAnimationFrame(frame)
  }
  function stop() {
    playing = false
    mark()
  }
  function toggle() {
    if (playing) {
      stop()
      return
    }
    if (motion.matches) {
      window.scrollTo(0, progress > 0.45 ? 0 : span)
      return
    }
    from = progress > 0.965 ? 0 : progress
    started = performance.now()
    playing = true
  }
  listen(timeline, 'input', () => {
    lastPosition = -1
    stop()
    window.scrollTo(0, (Number(timeline.value) * span) / 1000)
  })
  listen(timeline, 'blur', mark)
  listen(play, 'click', toggle)
  listen(merge, 'click', () => {
    if (!playing) toggle()
  })
  for (const input of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    listen(
      window,
      input,
      (e) => {
        if (e.key === 'Escape') {
          pinned = hover = -1
          showLabel()
        }
        if (input !== 'wheel' && e.target.closest?.('#play,#sound,#merge')) return
        if (
          input !== 'keydown' ||
          ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' ', 'Escape'].includes(e.key)
        )
          stop()
      },
      { passive: true },
    )
  }
  // Optional synthesized ambience. No audio context exists until opt-in.
  function atmosphere() {
    const ctx = new AudioContext()
    signal.addEventListener('abort', () => ctx.close(), { once: true })
    const out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    const voices = [55, 82.41, 110.14, 164.81, 220.1].map((hz, i) => {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain()
      osc.frequency.value = hz
      amp.gain.value = 0.052 / (1 + i * 0.53)
      osc.connect(amp).connect(out)
      osc.start()
      return osc
    })
    let impact = false
    return {
      update(p, on) {
        const now = ctx.currentTime
        const build = smooth(0.12, 0.538, p) * (1 - smooth(0.54, 0.92, p))
        out.gain.setTargetAtTime(
          on && sound.getAttribute('aria-pressed') === 'true' ? 0.54 + 0.45 * build : 0,
          now,
          0.18,
        )
        voices.forEach((v, i) => v.detune.setTargetAtTime(build * i * 21, now, 0.12))
        if (p > 0.543 && !impact && p < 0.64 && on && sound.getAttribute('aria-pressed') === 'true') {
          const bass = ctx.createOscillator(),
            amp = ctx.createGain()
          bass.frequency.setValueAtTime(150, now)
          bass.frequency.exponentialRampToValueAtTime(30, now + 1.4)
          amp.gain.setValueAtTime(0.14, now)
          amp.gain.exponentialRampToValueAtTime(0.001, now + 1.4)
          bass.connect(amp).connect(out)
          bass.start()
          bass.stop(now + 1.42)
        }
        impact = p > 0.543
      },
    }
  }
  let audio
  if (!window.AudioContext) sound.hidden = true
  listen(sound, 'click', () => {
    audio ??= atmosphere()
    const on = sound.getAttribute('aria-pressed') !== 'true'
    sound.setAttribute('aria-pressed', String(on))
    sound.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'
    mark()
  })
  listen(window, 'resize', resize)
  listen(window, 'scroll', mark, { passive: true })
  listen(motion, 'change', () => {
    lastState = ''
    stop()
    resize()
  })
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      stop()
      audio?.update(progress, false)
    } else mark()
  })
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) {
      stop()
      audio?.update(progress, false)
    } else mark()
  })
  observer.observe(stage)
  resize()
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
      cancelAnimationFrame(frameId)
      worker?.terminate()
      hint.remove()
      stage.classList.remove('ready')
    },
    { once: true },
  )
  prepareSuns(sunCanvas, backup, signal, points.length, mark).then((made) => {
    if (signal.aborted || !made) return
    suns = made
    if (gas) suns.fill(gas)
    stage.classList.add('ready')
    mark()
    frameId = requestAnimationFrame(frame)
  })
}
