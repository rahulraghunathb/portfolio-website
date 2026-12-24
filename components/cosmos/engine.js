/* Ties the dust to the page: which form belongs to the scroll position, how one becomes
   the next, the words beside it, the labels in it, the visitor's hand, and how much
   this computer can draw. */
import { createRenderer } from './renderer.js'
import { director, frame, FORMS } from './scenes.js'
import { onScreen } from './shapes.js'
import { clamp, lerp, smooth, mix3, through } from './math.js'

const { abs, exp, floor, max, min, round, sqrt, tanh } = Math

// Where a form stands still for visitors who asked for less motion.
const STILL = { galaxy: 0.4, brain: 0.6, solids: 0.5, council: 0.95, desk: 1, skyline: 1, chess: 1, emblem: 0.5 }
// How far a drag can turn a form, in radians.
const REACH = { galaxy: 3.2, brain: 3.2, council: 3.2, emblem: 1, solids: 0.55, desk: 0.4, skyline: 0.7, chess: 0.55 }
// Steps down for slower graphics: share of the pixels per side, share of the dots.
const LEVELS = [
  [1, 1],
  [0.85, 1],
  [0.72, 0.85],
  [0.6, 0.6],
]
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

export function mountCosmos(root, signal) {
  if (!root || signal.aborted) return
  const on = (target, type, run, more) => target.addEventListener(type, run, { signal, passive: true, ...more })
  const view = root.querySelector('.cosmos-view'),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    coarse = matchMedia('(pointer: coarse)')
  const stage = document.querySelector('#intro .stage'),
    sun = document.querySelector('#suns')
  const atEnd = []
  signal.addEventListener('abort', () => atEnd.forEach((run) => run()))

  let renderer = null,
    canvas = null,
    flat = false

  /* ---------- Where each form sits on the page ---------- */
  const tracks = [...root.querySelectorAll('[data-scene]:not(.pin)')]
  let w = 1,
    h = 1,
    vh = 1,
    stops = []
  function measure() {
    const top = root.getBoundingClientRect().top
    vh = window.innerHeight
    w = view.clientWidth || root.clientWidth || 1
    h = canvas?.clientHeight || vh
    stops = tracks.map((el) => {
      const r = el.getBoundingClientRect()
      return { name: el.dataset.scene, start: r.top - top, end: r.bottom - top }
    })
    // The first form shows while the section rises. The last skill ends before its words leave.
    stops[0].start = -vh / 2
    stops[stops.length - 2].end -= vh / 2
    for (const scene in pins)
      for (const p of pins[scene]) {
        const text = p.el.firstElementChild
        p.half = text.offsetWidth / 2
        // Text that hangs below its point has to end above the lower edge of a low window.
        p.low = text.offsetTop > 0 ? view.clientHeight - 12 - text.offsetTop - text.offsetHeight : Infinity
      }
    size()
  }
  const stop = (name) => stops.find((s) => s.name === name)
  const reached = (name, y) => {
    const s = stop(name)
    return clamp((y - s.start) / max(1, s.end - s.start))
  }

  /* ---------- How much to draw ---------- */
  let level = 0,
    steady = false,
    before = 0,
    lowered = 0
  const gaps = []
  function size() {
    if (!renderer) return
    const budget = coarse.matches ? 1.05e6 : 1.95e6
    const scale = min(window.devicePixelRatio || 1, 2, sqrt(budget / (w * h))) * LEVELS[level][0]
    renderer.resize(round(w * scale), round(h * scale), scale)
  }
  function govern(gap) {
    if (steady || gap > 200) return
    if (gaps.push(gap) < 48) return
    const usual = gaps.sort((a, b) => a - b)[24]
    gaps.length = 0
    if (lowered && usual > before * 0.92) {
      // Less work did not help, so something else sets the pace, such as a battery mode.
      if (++lowered > 2) {
        level = 0
        steady = true
        return size()
      }
    }
    if (usual < 21 || level === LEVELS.length - 1) return
    if (!lowered) lowered = 1
    before = usual
    level++
    size()
  }

  /* ---------- The forms, made in a worker ---------- */
  const made = new Map(),
    fresh = []
  function receive(form) {
    if (form.failed) {
      const spare = made.get('galaxy')
      if (!spare || form.name === 'scatter') return
      form = { ...spare, name: form.name }
    }
    made.set(form.name, form)
    fresh.push(form.name)
  }
  function build() {
    const names = ['scatter', ...FORMS],
      count = coarse.matches || min(screen.width, screen.height) < 700 ? 27000 : 46080
    const here = (file) => new URL('/cosmos/' + file, location.href).href
    const order = { names, count, brain: here('brain.bin'), emblem: here('emblem.bin') }
    const inPage = async () => {
      const { form } = await import('./shapes.js')
      const load = (address) => fetch(address).then((r) => r.arrayBuffer()).catch(() => null)
      const assets = { brain: await load(order.brain), emblem: await load(order.emblem) }
      for (const name of names) {
        if (signal.aborted) return
        if (made.has(name)) continue
        try {
          receive(form(name, count, assets))
        } catch {
          receive({ name, failed: true })
        }
        await wait(80)
      }
    }
    try {
      const worker = new Worker(new URL('./shapes.worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => receive(data)
      worker.onerror = () => {
        worker.terminate()
        inPage()
      }
      worker.postMessage(order)
      atEnd.push(() => worker.terminate())
    } catch {
      inPage()
    }
  }

  /* ---------- The canvas. It starts while the page rests, so the opening above stays smooth. ---------- */
  let raising = false,
    losses = 0,
    warm = 0,
    compose = null
  function giveUp(problem) {
    if (problem) console.warn('The dust stays off:', problem)
    flat = true
    root.dataset.flat = ''
    lower()
    speak('', '', 1)
  }
  function lower() {
    renderer?.dispose()
    canvas?.remove()
    renderer = canvas = null
    view.classList.remove('lit')
  }
  // The picture for the curved screen. Without it, the screen just glows.
  const picture = () =>
    fetch('/cosmos/github-2025.png')
      .then((answer) => answer.blob())
      .then((file) => createImageBitmap(file))
      .catch(() => new ImageData(new Uint8ClampedArray([14, 34, 66, 255]), 1, 1))
  async function raise() {
    if (raising || renderer || flat || signal.aborted) return
    raising = true
    const sheet = document.createElement('canvas')
    view.prepend(sheet)
    const next = createRenderer(sheet)
    try {
      if (!next) throw new Error('No WebGL2')
      await next.ready(() => wait(24))
      next.monitor(onScreen, await picture())
    } catch (problem) {
      sheet.remove()
      raising = false
      if (next && !next.gl.isContextLost()) next.dispose()
      if (!signal.aborted) giveUp(problem)
      return
    }
    raising = false
    if (signal.aborted) {
      next.dispose()
      return sheet.remove()
    }
    renderer = next
    canvas = sheet
    compose = director()
    warm = 0
    fresh.length = 0
    fresh.push(...made.keys())
    sheet.addEventListener('webglcontextlost', (event) => {
      if (canvas !== sheet) return
      event.preventDefault()
      lower()
      if (++losses > 2) giveUp()
      else setTimeout(raise, 700)
    })
    measure()
  }
  // One form per turn goes to the graphics card.
  function hand() {
    const name = fresh.shift()
    if (name) renderer.upload(made.get(name))
    return !!name
  }
  const known = (name) => !renderer || (renderer.has(name) && renderer.has('scatter'))

  let scrolled = performance.now()
  const born = scrolled
  on(window, 'scroll', () => (scrolled = performance.now()))
  const watch = setInterval(() => {
    const now = performance.now()
    const quiet = now - scrolled > 850 && now - born > 1500 && (!stage || stage.classList.contains('ready') || now - born > 7000)
    const near = root.getBoundingClientRect().top < window.innerHeight * 1.2
    if (!renderer) {
      if (quiet || near) raise()
      return
    }
    if (made.size > FORMS.length && !fresh.length && warm > 1) return clearInterval(watch)
    if (running || !(quiet || near)) return
    if (hand()) return
    // Pictures drawn out of sight, so that no first use falls into the visitor's scroll.
    // The first pair may come late, the second one only while the page rests.
    const pair = [
      ['galaxy', 'brain'],
      ['council', 'desk'],
    ][warm]
    if (pair && (quiet || !warm) && known(pair[0]) && known(pair[1])) {
      const rehearse = (from, to, m, fade) => renderer.draw(director()(shot({ from: { name: from, t: 1 }, to: { name: to, t: 0.6 }, m, fade })))
      for (const m of [0.5, 0.98]) rehearse(...pair, m, 1)
      // The canvas then waits in black, already in place, so the opening's last edge never meets a gap.
      rehearse(...pair, 1, 0)
      view.classList.add('lit')
      warm++
    }
  }, 120)
  atEnd.push(() => clearInterval(watch))

  const shot = (more) => ({ clock, size: [w, h], share: LEVELS[level][1], motes: coarse.matches ? 2600 : 5000, ...more })

  /* ---------- The words ---------- */
  const skills = [...root.querySelectorAll('.skill')].map((el) => ({
    el,
    scenes: el.dataset.show.split(' '),
    beats: [...el.querySelectorAll('[data-beat]')],
  }))
  let said = ''
  function speak(a, b, m) {
    const shown = m >= 0.4 ? b : m < 0.1 ? a : ''
    const key = shown || a + '>' + b
    if (key === said) return
    said = key
    for (const { el, scenes, beats } of skills) {
      el.classList.toggle('on', shown ? scenes.includes(shown) : a !== b && scenes.includes(a) && scenes.includes(b))
      for (const beat of beats) {
        const now = beat.dataset.beat === shown
        if (now && !beat.classList.contains('on')) countUp(beat.querySelector('[data-count]'))
        beat.classList.toggle('on', now)
      }
    }
    view.classList.toggle('told', skills.some(({ el }) => el.dataset.for && el.classList.contains('on')))
  }
  function countUp(figure) {
    if (!figure || calm.matches || flat) return
    const end = +figure.dataset.count,
      start = performance.now()
    const step = (now) => {
      const p = clamp((now - start) / 1500)
      figure.firstChild.data = round(end * (1 - (1 - p) ** 4)).toLocaleString('en')
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  // Someone who moves by keyboard brings the right form along.
  on(root, 'focusin', ({ target }) => {
    const skill = target.closest?.('.skill')
    if (!skill || flat) return
    const scene = target.closest('[data-beat]')?.dataset.beat ?? skill.dataset.show.split(' ')[0]
    if (scene !== to) tracks.find((el) => el.dataset.scene === scene)?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
  })

  const tabs = [...root.querySelectorAll('.skill-tabs a')].map((el) => {
    const scenes = skills.find((s) => s.el.dataset.for === el.hash.slice(1))?.scenes ?? []
    return { el, line: el.querySelector('i'), scenes, at: -1, now: null }
  })
  function mark(y) {
    for (const tab of tabs) {
      const a = stop(tab.scenes[0]),
        b = stop(tab.scenes[tab.scenes.length - 1])
      if (!a || !b) continue
      const at = clamp((y - a.start) / (b.end - a.start)),
        now = tab.scenes.includes(to)
      if (at !== tab.at) tab.line.style.transform = `scaleX(${(tab.at = at).toFixed(4)})`
      if (now !== tab.now) {
        tab.now = now
        if (now) tab.el.setAttribute('aria-current', 'true')
        else tab.el.removeAttribute('aria-current')
      }
    }
  }

  /* ---------- Labels pinned to the forms ---------- */
  const pins = {}
  for (const el of root.querySelectorAll('.pin')) (pins[el.dataset.scene] ??= []).push({ el, half: 0, low: Infinity, nudge: 0, a: 0, shown: false })
  const strength = {
    solids: (i, t, { step }, z, small) => (i === step ? 1 : small ? 0 : 0.5),
    council: (i, t, marks, z, small, far) => (i === 6 ? smooth(0.5, 0.72, t) : smooth(0.03, 0.14, t) * lerp(1, 0.4, smooth(-0.3, 0.9, far))),
    desk: (i, t) => smooth(0.8, 0.9, t),
    skyline: (i, t) => smooth(0.42, 0.62, t),
    chess: (i, t, { step }) => (step >= i + 0.96 ? (step >= i + 1.5 ? 0.5 : 1) : 0),
  }
  function pin(s, times, dt) {
    const { at, view: eye, shift, step, name } = s.marks
    const same = !s.from,
      m = s.morph[0]
    const here = same ? 1 : name === to ? smooth(0.82, 1, m) : 1 - smooth(0, 0.14, m)
    for (const scene in pins) {
      const rule = scene === name ? strength[scene] : null
      pins[scene].forEach((p, i) => {
        let wish = 0,
          x = 0,
          y = 0
        if (rule && at[i] && here > 0) {
          const v = through(eye, 0, at[i]),
            z = -v[2]
          x = (((v[0] * s.focal[0]) / z + shift[0]) * 0.5 + 0.5) * w
          y = min((0.5 - ((v[1] * s.focal[1]) / z + shift[1]) * 0.5) * h, p.low)
          wish = rule(i, times, { step }, z, s.f.tall || s.f.low, z - s.look.focus) * here
        }
        p.a = calm.matches || here < 1 ? wish : lerp(p.a, wish, 1 - exp(-8 * dt))
        const show = p.a > 0.01 && !!rule
        if (show) {
          p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
          p.el.style.opacity = p.a.toFixed(3)
          // Near the side of the screen the text moves inwards, its line stays where it is.
          const nudge = round(clamp(clamp(x, p.half + 10, w - p.half - 10) - x, -p.half, p.half))
          if (nudge !== p.nudge) p.el.style.setProperty('--nudge', (p.nudge = nudge) + 'px')
        } else if (p.shown) p.el.style.opacity = 0
        p.shown = show
      })
    }
  }

  /* ---------- The visitor's hand: it pushes dust aside, and a drag turns the form ---------- */
  const touch = { x: 0, y: 0, px: 0, py: 0, near: 0, hot: false, held: null, spin: 0, fling: 0, lean: [0, 0] }
  on(root, 'pointermove', (event) => {
    touch.px = event.clientX
    touch.py = event.clientY
    touch.hot = true
    scrolledOrMoved = performance.now()
    if (touch.held?.id !== event.pointerId) return
    const spin = touch.held.spin + ((event.clientX - touch.held.x) / w) * 5
    touch.fling = lerp(touch.fling, (spin - touch.spin) * 60, 0.3)
    touch.spin = spin
    if (abs(event.clientX - touch.held.x) > 12) root.classList.add('turned')
  })
  on(root, 'pointerleave', () => (touch.hot = false))
  on(root, 'pointerdown', (event) => {
    if (event.button || flat || calm.matches || !renderer) return
    if (event.target.closest('a, button, summary, p, h2, h3, li')) return
    touch.held = { id: event.pointerId, x: event.clientX, spin: touch.spin }
    touch.fling = 0
    root.classList.add('held')
  })
  const release = (event) => {
    if (event.pointerType !== 'mouse') touch.hot = false
    if (touch.held?.id !== event.pointerId) return
    touch.held = null
    root.classList.remove('held')
  }
  on(window, 'pointerup', release)
  on(window, 'pointercancel', release)

  /* ---------- The sun of the opening ends at this section's edge and goes on as dust ---------- */
  let queued = false,
    shade = 0
  function meeting(top) {
    const past = max(0, -top) / h
    if (!sun || past > 0.8 || top > vh || !stage.classList.contains('ended')) return null
    if (top > -4) {
      renderer.follow(sun)
      // The opening darkens its lower edge behind the controls. This is how much at its last row.
      const bar = stage.querySelector('.controls').getBoundingClientRect(),
        a = bar.top - 70,
        b = bar.bottom + vh * 0.1
      shade = clamp((0.58 * (stage.getBoundingClientRect().bottom - a)) / (b - a), 0, 0.58)
    }
    return [1, past, shade, h / 2.3]
  }

  /* ---------- One frame ---------- */
  const at = {}
  let from = tracks[0].dataset.scene,
    to = from,
    m = 1,
    clock = 0,
    last = 0,
    lastTop = 0,
    pace = 0,
    travel = 0,
    drawn = '',
    scrolledOrMoved = 0
  function steer(y, dt) {
    let wish = stops[0].name
    for (const s of stops) if (y >= s.start && known(s.name)) wish = s.name
    if (calm.matches) {
      from = to = wish
      m = 1
      at[to] = STILL[to]
      // A small screen shows one question at a time. The desk has two pictures: the builder, then the screen.
      const { tall, low } = frame(w, h)
      if (to === 'solids' && (tall || low)) at[to] = ((min(4, floor(reached(to, y) * 5)) + 0.5) / 5 + 0.02) / 1.12
      if (to === 'desk' && reached(to, y) < 0.5) at[to] = 0.42
      return
    }
    if (m >= 1 && wish !== to) {
      from = to
      to = wish
      m = 0
      at[to] = reached(to, y)
    }
    if (m < 1) {
      const long = lerp(1.7, 0.95, clamp(pace / 2.4))
      const back = wish === from
      m += (dt / long) * (back ? -1 : wish === to ? 1 : 2.2)
      if (m >= 1) {
        m = 1
        from = to
      } else if (m <= 0) {
        to = from
        m = 1
      }
    }
    const near = 1 - exp(-7 * dt)
    at[to] = lerp(at[to] ?? reached(to, y), reached(to, y), near)
    if (from !== to) at[from] = lerp(at[from] ?? reached(from, y), reached(from, y), near)
  }

  function tick(now) {
    loop = requestAnimationFrame(tick)
    const gap = now - last
    const top = root.getBoundingClientRect().top
    if (top !== lastTop) scrolledOrMoved = now
    const busy = m < 1 || touch.held || now - scrolledOrMoved < 1200
    // Very fast displays get every second frame, and a resting picture needs even fewer.
    if (gap < (busy ? 9.5 : 26)) return
    const dt = min(0.05, gap / 1000)
    last = now
    if (busy && renderer && !calm.matches) govern(gap)
    clock = calm.matches ? 6 : clock + dt

    const y = vh / 2 - top
    pace = lerp(pace, min(8, abs(top - lastTop) / vh / max(dt, 0.004)), 1 - exp(-9 * dt))
    travel = lerp(travel, y / vh, 1 - exp(-10 * dt))
    lastTop = top
    steer(y, dt)
    if (top < vh * 0.7) speak(from, to, m)
    mark(y)
    if (!renderer) return
    hand()
    if (!known(to) || !known(from)) return

    const still = calm.matches,
      end = stops[stops.length - 1]
    const join = meeting(top)
    // How far the page has moved since Education reached the top, in screens.
    const gone = max(0, min(-top, end.end - vh) - end.start) / h
    // The sun's canvas can only be read after it has drawn, so this loop has to come second.
    if (join && !queued) {
      queued = true
      cancelAnimationFrame(loop)
      setTimeout(() => running && (loop = requestAnimationFrame(tick)), 0)
    }
    if (still) {
      const key = [to, at[to], w, h, level, gone.toFixed(3), join?.map((v) => v.toFixed(3))].join()
      if (key === drawn) return
      drawn = key
      travel = 0
    }

    const ease = 1 - exp(-6 * dt)
    // The view stays at the top of the screen while the page moves, except at both ends.
    const edge = top > 0 ? top : min(0, top + end.end - vh)
    touch.x = lerp(touch.x, (touch.px / w) * 2 - 1, 1 - exp(-14 * dt))
    touch.y = lerp(touch.y, 1 - ((touch.py - edge) / h) * 2, 1 - exp(-14 * dt))
    touch.near = lerp(touch.near, touch.hot && !still ? 1 : 0, ease)
    if (!touch.held) {
      touch.spin = (touch.spin + touch.fling * dt) * exp(-0.85 * dt)
      touch.fling *= exp(-3 * dt)
    }
    const reach = lerp(REACH[from], REACH[to], m)
    const spin = reach * tanh(touch.spin / reach)
    touch.lean[0] = lerp(touch.lean[0], touch.x * touch.near * 0.07, ease * 0.6)
    touch.lean[1] = lerp(touch.lean[1], -touch.y * touch.near * 0.04, ease * 0.6)

    const s = compose(
      shot({
        from: { name: from, t: at[from] },
        to: { name: to, t: at[to] },
        m,
        gone,
        travel,
        speed: still ? 0 : clamp(pace * 0.22),
        sway: still ? [0, 0] : [touch.lean[0] - spin, touch.lean[1]],
        pointer: [touch.x, touch.y, touch.near * (coarse.matches ? 0.8 : 1)],
      }),
    )
    s.join = join
    if (join) {
      // Close to the sun, dust glows in its colour.
      const ember = clamp(1.05 - join[1] * 1.7)
      s.motes.a = mix3(s.motes.a, [1, 0.46, 0.16], ember)
      s.motes.b = mix3(s.motes.b, [1, 0.72, 0.42], ember * 0.7)
    }
    renderer.draw(s)
    pin(s, at[s.marks.name], dt)
    if (!view.classList.contains('lit')) view.classList.add('lit')
  }

  /* ---------- Only draw what someone can see ---------- */
  let loop = 0,
    running = false
  const seen = new IntersectionObserver(
    ([entry]) => {
      const now = entry.isIntersecting && !flat
      if (now === running) return
      running = now
      cancelAnimationFrame(loop)
      if (!now) return
      measure()
      last = performance.now()
      lastTop = root.getBoundingClientRect().top
      travel = (vh / 2 - lastTop) / vh
      drawn = ''
      loop = requestAnimationFrame(tick)
    },
    { rootMargin: '4% 0px 4% 0px' },
  )
  const sized = new ResizeObserver(() => {
    measure()
    drawn = ''
  })
  on(window, 'resize', () => {
    measure()
    drawn = ''
  })
  on(calm, 'change', () => (drawn = ''))
  atEnd.push(() => {
    seen.disconnect()
    sized.disconnect()
    cancelAnimationFrame(loop)
    lower()
  })

  if (typeof WebGL2RenderingContext === 'undefined') return giveUp()
  measure()
  seen.observe(root)
  sized.observe(root)
  document.fonts?.ready.then(() => signal.aborted || measure())
  const begin = () => ('requestIdleCallback' in window ? requestIdleCallback(build, { timeout: 2500 }) : setTimeout(build, 600))
  if (document.readyState === 'complete') begin()
  else on(window, 'load', begin, { once: true })
}
