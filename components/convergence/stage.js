/* One scroll position drives both the camera and the controls. The play button
   advances the same timeline, so manual scrolling can take over at any point. */
import { prepareSuns } from './suns'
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
  // x, y, radius for each composition. Depth changes parallax and orbital speed.
  const bodies = [
    {
      wide: [0.139, 0.61, 0.154],
      tall: [0.232, 0.255, 0.148],
      tint: [0.44, 0.145, 1],
      seed: 1.6,
      z: 0.75,
    },
    {
      wide: [0.26, 0.271, 0.102],
      tall: [0.72, 0.229, 0.121],
      tint: [0.07, 0.442, 1],
      seed: 4.1,
      z: 0.34,
    },
    { wide: [0.5, 0.489, 0.219], tall: [0.5, 0.474, 0.232], tint: [1, 0.247, 0.028], seed: 0.2, z: 1 },
    {
      wide: [0.844, 0.329, 0.133],
      tall: [0.764, 0.7, 0.147],
      tint: [1, 0.066, 0.201],
      seed: 2.9,
      z: 0.61,
    },
    {
      wide: [0.759, 0.705, 0.104],
      tall: [0.238, 0.734, 0.113],
      tint: [0.028, 0.93, 0.706],
      seed: 6.8,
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
    render,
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
    ratio = width / height
    cx = width / 2
    cy = height * 0.49
    // End just inside the sticky section even at fractional browser zoom.
    span = Math.max(1, intro.offsetHeight - height - 2)
    // Match the interactive area to each photosphere as well as its label.
    const size = ratio <= 1 ? Math.min(width, height * 0.62) : Math.min(height, width * 0.615)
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
    mark()
  }

  function frameBody(i, p, t) {
    const b = bodies[i],
      portrait = ratio <= 1
    const [u, v, r] = portrait ? b.tall : b.wide
    const size = portrait ? Math.min(width, height * 0.62) : Math.min(height, width * 0.615)
    const radius = size * r
    const phase = b.seed * 1.7
    const delay = [0.015, -0.024, 0, -0.006, 0.038][i]
    const center = i === 2
    const pull = smooth(0.048, 0.56 + delay, p)
    const accel = pull ** 1.67
    const push = Math.sin(Math.PI * smooth(0, 0.29, p)) * 0.06
    const angle = center ? 0 : (1.31 - 0.15 * b.z) * pull ** 1.57
    const local = (1 + push) * (1 - accel)
    const x0 = (u - 0.5) * width,
      y0 = (v - 0.49) * height
    const drift = (motion.matches ? 0 : 1) * local
    const x =
      cx +
      (x0 * Math.cos(angle) - y0 * Math.sin(angle)) * local +
      drift * (Math.cos(t * 0.19 + phase) * size * 0.008 - mouse.x * 42 * b.z)
    const y =
      cy +
      (y0 * Math.cos(angle) + x0 * Math.sin(angle)) * local +
      drift * (Math.sin(t * 0.27 + phase) * size * 0.011 - mouse.y * 36 * b.z)
    // A staggered close pass strips the less massive stars. The core compresses
    // briefly before rebounding, with spin preserved through coalescence.
    const stretch = Math.sin(Math.PI * accel)
    const scale = center ? 1 - 0.4 * accel - 0.22 * smooth(0.4, 0.545, p) : 1 - 0.82 * accel
    return {
      ...b,
      x,
      y,
      radius: radius * scale * (1 + 0.1 * focus[i]),
      alpha: center ? 1 - smooth(0.51, 0.561, p) : 1 - smooth(0.391 + delay, 0.526 + delay, p),
      heat: smooth(0.245, 0.54, p) * 0.82,
      stretch: center ? 0.055 * stretch : 0.48 * stretch,
      rotation: center ? 1.5 * accel : Math.atan2(cy - y, cx - x),
      focus: focus[i],
      fusion: center ? smooth(0.36, 0.5, p) * 0.56 : 0,
    }
  }

  function backdrop(t, p) {
    dust.clearRect(0, 0, width, height)
    const warp = smooth(0.5, 0.748, p)
    const impulse = Math.sin(Math.PI * warp)
    sky.style.transform =
      'scale(' +
      (1.055 + 0.18 * warp + 0.065 * impulse) +
      ') translate(' +
      -mouse.x * 8 +
      'px,' +
      -mouse.y * 8 +
      'px)'
    dust.fillStyle = '#dce9ff'
    dust.strokeStyle = '#c5d5ff'
    for (const s of points) {
      const dist = 1 + 0.32 * s.z * warp
      const x = cx + s.x * (width + 50) * dist - mouse.x * 24 * s.z
      const y = height * 0.5 + s.y * (height + 50) * dist - mouse.y * 24 * s.z
      const intensity = (0.46 + 0.25 * Math.sin(t * 0.77 + s.phase)) * (0.25 + s.z * 0.75)
      dust.globalAlpha = intensity
      dust.fillRect(x, y, s.size, s.size)
      if (impulse > 0.01) {
        dust.beginPath()
        dust.moveTo(x, y)
        dust.lineTo(x + (x - cx) * impulse * s.z * 0.27, y + (y - cy) * impulse * s.z * 0.27)
        dust.lineWidth = s.size * 0.55
        dust.stroke()
      }
    }
    dust.globalAlpha = 1
  }

  function flash(x, y, r, colour, amount, flatten = 1) {
    burst.save()
    burst.translate(x, y)
    burst.scale(1, flatten)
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

  function effects(t, p, stars) {
    burst.clearRect(0, 0, width, height)
    burst.globalCompositeOperation = 'lighter'
    const scale = Math.min(width, height)
    if (p < 0.562) {
      stars.forEach((b, i) => {
        const colour = b.tint.map((c) => Math.round(32 + c * 223)).join(',')
        const loss = smooth(0.085, 0.32, p) * (1 - smooth(0.42, 0.56, p))
        burst.fillStyle = 'rgb(' + colour + ')'
        for (let k = 0; k < 105; k++) {
          const s = points[k + i * 113],
            age = (s.z + t * 0.065) % 1
          const a = s.phase + 0.16 * Math.sin(t * 0.32 + s.z * 7) + age * 0.18
          const r = b.radius * (1 + age * age * 0.62)
          const size = (0.36 + 1.2 * s.size) * Math.min(1.25, scale / 650)
          const x = b.x + Math.cos(a) * r,
            y = b.y + Math.sin(a) * r
          burst.globalAlpha = (1 - age) * b.alpha * 0.84
          burst.fillRect(x, y, size, size)
        }
        if (i === 2 || !loss) return
        // Orbital wakes use earlier positions on the same path. The
        // particles travel with the inflow even when the viewer scrubs.
        const wake = []
        for (let k = 0; k <= 30; k++) {
          const age = k / 30
          const prev = frameBody(i, Math.max(0, p - 0.197 * age), t - age * 0.5)
          wake.push(prev)
          if (k % 3 === 0) flash(prev.x, prev.y, prev.radius * (2.5 - age), colour, loss * 0.16 * (1 - age))
        }
        burst.strokeStyle = 'rgb(' + colour + ')'
        for (let k = 0; k < 156; k++) {
          const s = points[152 * i + (k % 152)],
            age = (s.z + t * 0.2) % 1
          const d = Math.floor(age * 29),
            a = wake[d],
            b = wake[d + 1]
          const w = (s.size + 0.27) * a.radius * (0.62 + 0.38 * age)
          const ox = w * Math.cos(s.phase + t * 0.1),
            oy = w * Math.sin(s.phase + t * 0.1)
          burst.lineWidth = 0.4 + 1.15 * s.size
          burst.globalAlpha = loss * (1 - age) * 0.72
          burst.beginPath()
          burst.moveTo(a.x + ox, a.y + oy)
          burst.lineTo(b.x + ox, b.y + oy)
          burst.stroke()
        }
      })
    }
    if (p > 0.37 && p < 0.91) {
      // A brief bright pulse leaves the streams visible until contact.
      const peak = smooth(0.483, 0.549, p) * (1 - smooth(0.553, 0.618, p))
      const fire = smooth(0.366, 0.548, p) * (1 - smooth(0.556, 0.706, p))
      const age = smooth(0.543, 0.91, p)
      flash(cx, cy, scale * (0.205 + fire * 0.32), '255,111,39', fire * 0.72)
      flash(cx, cy, scale * (0.08 + peak * 0.58), '255,229,200', peak * 0.94)
      flash(cx, cy, width * 0.77, '252,231,205', peak * 0.81, 0.024)
      flash(cx, cy, width * 0.51, '255,252,240', peak, 0.007)
      if (age > 0) {
        const shock = age ** 0.42
        const palette = ['#fff4de', '#ffd0a1', '#8eacff', '#ff8376', '#57f6eb', '#db9eff']
        for (let k = 0; k < sparks.length; k++) {
          const s = sparks[k],
            pt = points[k]
          const orbit = pt.z > 0.64
          const speed = (scale * (0.24 + 1.92 * shock)) / (1 + 0.62 * Math.cos(pt.phase) * shock)
          const distance = speed * (0.28 + 0.72 * s.speed)
          const angle = pt.phase + (orbit ? 0.84 : 0.11) * shock
          const x = Math.cos(angle) * distance,
            y = Math.sin(angle) * distance * (orbit ? 0.26 : 1)
          const dx = x * 0.96 + y * 0.28,
            dy = y * 0.96 - x * 0.28
          const tail = (0.15 + 0.41 * pt.size) * Math.exp(-6 * shock) + 0.0025
          burst.strokeStyle = palette[k % 6]
          burst.globalAlpha = (0.26 + 0.72 * s.speed) * (1 - age) ** 1.2
          burst.lineWidth = s.size * (1.46 - 0.66 * shock)
          burst.beginPath()
          burst.moveTo(cx + dx * (1 - tail), cy + dy * (1 - tail))
          burst.lineTo(cx + dx, cy + dy)
          burst.stroke()
        }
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
    backdrop(t, p)
    const stars = bodies.map((_, i) => {
      focus[i] = lerp(focus[i], active === i ? 1 : 0, ease)
      const body = frameBody(i, p, t)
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
    if (p < 0.502) render(width, height, t, stars, p, stars)
    else {
      const approach = smooth(0.686, 0.917, p)
      const size = Math.min(width, height)
      const ignition = smooth(0.535, 0.646, p)
      const core = size * (0.076 + ignition * 0.104 + 0.016 * Math.sin(ignition * Math.PI))
      const radius = lerp(core, Math.max(width * 0.77, height * 0.84), approach)
      const top = lerp(cy - core, height * 0.842, approach)
      const sun = {
        seed: 3.8,
        tint: [1, 0.255, 0.06],
        alpha: smooth(0.502, 0.548, p),
        focus: 0,
        rotation: (1 - approach) * 2.5,
        stretch: 0,
        heat: 1 - ignition,
        fusion: 0.93 * (1 - smooth(0.63, 0.806, p)),
        x: cx - mouse.x * 20 * approach,
        y: top + radius,
        radius,
      }
      render(width, height, t, p < 0.562 ? [...stars, sun] : [sun], p, stars)
    }
    effects(t, p, stars)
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
    if (!render || !visible || document.hidden || (!dirty && !playing && motion.matches)) {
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
      hint.remove()
      stage.classList.remove('ready')
    },
    { once: true },
  )
  prepareSuns(sunCanvas, backup, signal).then((fn) => {
    if (signal.aborted || !fn) return
    render = fn
    stage.classList.add('ready')
    mark()
    frameId = requestAnimationFrame(frame)
  })
}
