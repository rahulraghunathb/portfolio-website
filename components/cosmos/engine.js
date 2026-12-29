/* Ties the dust to the page: which form belongs to the scroll position, how one becomes
   the next, the words beside it, the labels in it, the visitor's hand, and how much
   this computer can draw. */
import { createRenderer } from './renderer.js'
import { director, frame, FORMS } from './scenes.js'
import { onScreen, OPENING } from './shapes.js'
import { crewScreen } from './crew-screen.js'
import { readOpening } from './opening.js'
import { clamp, lerp, smooth, mix3, through } from './math.js'

const { abs, exp, floor, max, min, round, sign, sqrt, tanh } = Math

// Where a form stands still for visitors who asked for less motion.
const STILL = { galaxy: 0.4, brain: 0.6, solids: 0.5, council: 0.95, desk: 1, skyline: 1, chess: 1, emblem: 0.5 }
// How far a drag can turn a form, in radians.
const REACH = { opening: 3.2, galaxy: 3.2, brain: 3.2, council: 3.2, emblem: 1, solids: 0.55, desk: 0.4, skyline: 0.7, chess: 0.55 }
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
  // The opening above. Its last frame stays on screen while it turns into the first form.
  const intro = document.querySelector('#intro'),
    stage = intro?.querySelector('.stage'),
    bars = [...(stage?.querySelectorAll('header, .controls') ?? [])]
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
    gate = 0,
    lead = 1,
    stops = []
  function measure() {
    const top = root.getBoundingClientRect().top,
      first = tracks[0].getBoundingClientRect().top
    vh = window.innerHeight
    w = view.clientWidth || root.clientWidth || 1
    h = canvas?.clientHeight || vh
    // The opening's last frame lies this far below the top of this section, and its change takes this long.
    gate = stage ? intro.getBoundingClientRect().bottom - stage.offsetHeight - top : 0
    lead = max(1, first - top - gate)
    stops = tracks.map((el) => {
      const r = el.getBoundingClientRect()
      return { name: el.dataset.scene, start: r.top - first, end: r.bottom - first }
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
  let wanted = Infinity,
    seenAs = '',
    words = null
  // The picture's height in pixels. It reaches behind the bars of a phone's browser.
  const full = () => parseFloat(getComputedStyle(view, '::before').height) || window.innerHeight
  const shape = () => [stage?.clientWidth, stage?.clientHeight, full()].join()
  function receive(form, order) {
    if (form.name === 'opening') {
      // One made for an earlier window size is out of date, and nothing depends on it.
      if (order.opening !== words) return
      if (form.failed) return void (words = null)
    }
    if (form.failed) {
      const spare = made.get('galaxy')
      if (!spare || form.name === 'scatter') return
      form = { ...spare, name: form.name }
    }
    made.set(form.name, form)
    fresh.push(form.name)
  }
  function build(all = true) {
    seenAs = shape()
    try {
      words = calm.matches ? null : readOpening(stage, full())
    } catch {
      words = null
    }
    const [first, ...others] = FORMS
    const names = [...(all ? ['scatter', first] : []), ...(words ? ['opening'] : []), ...(all ? others : [])],
      count = coarse.matches || min(screen.width, screen.height) < 700 ? 27000 : 46080
    if (all) wanted = FORMS.length + 1
    if (!names.length) return
    const here = (file) => (all ? new URL('/cosmos/' + file, location.href).href : '')
    const order = { names, count, brain: here('brain.bin'), emblem: here('emblem.bin'), opening: words }
    const inPage = async () => {
      const { form } = await import('./shapes.js')
      const load = (address) => (address ? fetch(address).then((r) => r.arrayBuffer()).catch(() => null) : null)
      const assets = { brain: await load(order.brain), emblem: await load(order.emblem), opening: order.opening }
      for (const name of names) {
        if (signal.aborted) return
        if (made.has(name) && name !== 'opening') continue
        try {
          receive(form(name, count, assets), order)
        } catch {
          receive({ name, failed: true }, order)
        }
        await wait(80)
      }
    }
    try {
      const worker = new Worker(new URL('./shapes.worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => receive(data, order)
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
  // Another window size puts the opening's words in other places.
  let later = 0
  function reread() {
    clearTimeout(later)
    later = setTimeout(() => signal.aborted || flat || !seenAs || seenAs === shape() || build(false), 400)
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
    running = false
    cancelAnimationFrame(loop)
    lower()
    speak('', '', 1)
    // The opening scrolls away as a whole again.
    dress(0, true)
    intro?.classList.add('passed')
  }
  function lower() {
    renderer?.dispose()
    canvas?.remove()
    renderer = canvas = null
    view.classList.remove('lit')
  }
  // The picture for the curved screen: his agents at work. It moves while the screen is in view.
  let crew = null,
    painted = -1
  async function raise() {
    if (raising || renderer || flat || signal.aborted) return
    raising = true
    const sheet = document.createElement('canvas')
    view.prepend(sheet)
    const next = createRenderer(sheet)
    try {
      if (!next) throw new Error('No WebGL2')
      await next.ready(() => wait(24))
      crew ??= crewScreen(getComputedStyle(root).fontFamily, 'Mono, monospace')
      next.monitor(onScreen, crew.paint(7.4))
      painted = -1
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
  on(window, 'scroll', () => {
    scrolled = performance.now()
    // A jump up from further down the page never crosses this section.
    if (!running && part && root.getBoundingClientRect().top > 0) rest()
  })
  const watch = setInterval(() => {
    const now = performance.now()
    const quiet = now - scrolled > 850 && now - born > 1500 && (!stage || stage.classList.contains('ready') || now - born > 7000)
    const near = root.getBoundingClientRect().top + gate < window.innerHeight * 0.2
    if (!renderer) {
      if (quiet || near) raise()
      return
    }
    if (made.size >= wanted && !fresh.length && warm > 2) return clearInterval(watch)
    if ((running && !idle) || !(quiet || near)) return
    if (hand()) return
    // Pictures drawn out of sight, so that no first use falls into the visitor's scroll.
    // The first pair may come late, the others only while the page rests.
    const pair = [
      ['opening', 'galaxy'],
      ['galaxy', 'brain'],
      ['council', 'desk'],
    ][warm]
    if (!pair || !(quiet || !warm)) return
    if (known(pair[0]) && known(pair[1])) {
      for (const m of [0.5, 0.98]) renderer.draw(director()(shot({ from: { name: pair[0], t: 1 }, to: { name: pair[1], t: 0.6 }, m })))
      view.classList.add('lit')
      warm++
    } else if (!warm && !words && seenAs) warm++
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
    view.classList.toggle('told', skills.some(({ el }) => el.classList.contains('on')))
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
    if (scene !== to || part < 1) tracks.find((el) => el.dataset.scene === scene)?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
  })
  // And back into the opening, where the dust may still cover what they reached.
  if (stage)
    on(intro, 'focusin', ({ target }) => {
      const past = -root.getBoundingClientRect().top - gate
      if (!flat && past > lead * 0.1 && target.matches(':focus-visible')) scrollBy({ top: -past, behavior: calm.matches ? 'auto' : 'smooth' })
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

  /* ---------- What the change out of the opening does to the page ---------- */
  // Its words crumble along a front that crosses the screen in step with the dust in opening().
  const BAND = 140
  function crumbs() {
    const sheet = document.createElement('canvas')
    sheet.width = BAND
    sheet.height = 128
    const pen = sheet.getContext('2d'),
      grain = pen.createImageData(BAND, 128)
    for (let q = 0; q < BAND * 128; q++) grain.data[q * 4 + 3] = Math.random() < (q % BAND) / BAND ? 255 : 0
    pen.putImageData(grain, 0, 0)
    return `url(${sheet.toDataURL()})`
  }
  const worn = {}
  function wear(name, value, put) {
    if (worn[name] === value) return
    worn[name] = value
    put(value)
  }
  function dress(raw, bare = false) {
    const begun = !bare && (raw > 0 || part > 0),
      drawn = begun && !!renderer && known(from) && known(to),
      dust = drawn && from === 'opening',
      done = begun && raw === 1 && part === 1
    const flag = (el, name, value) => wear(name, value, (v) => el?.classList.toggle(name, v))
    flag(view, 'live', drawn)
    flag(root, 'open', begun && raw > 0.16)
    // A plain fade must be over before new words may lie on the old ones.
    flag(root, 'arrived', begun && min(part, raw + 0.35) > (dust ? 0.66 : 0.84))
    flag(intro, 'leaving', dust)
    flag(intro, 'passed', begun && min(part, raw) > 0.85)
    // Without the dust, the last frame just sinks into the dark.
    wear('dark', done ? 1 : drawn || !begun ? 0 : +smooth(0.1, 0.8, raw).toFixed(3), (v) => view.style.setProperty('--dark', v))
    wear('bars', dust ? (1 - smooth(0.02, 0.13, part)).toFixed(3) : '', (v) => bars.forEach((el) => (el.style.opacity = v)))
    // Share the eased transition with the portrait so both reverse together.
    wear('disperse', begun ? smooth(0.08, 0.54, part).toFixed(3) : '0', (v) => {
      if (intro) intro.dataset.disperse = v
    })
    if (!dust || !words) return
    if (!worn.grains) wear('grains', crumbs(), (v) => intro.style.setProperty('--grains', v))
    const x = words.left + ((words.right - words.left) * (part - OPENING.from)) / OPENING.long - BAND / 2
    wear('front', round(clamp(x, -BAND, w)), (v) => intro.style.setProperty('--front', v + 'px'))
  }

  /* ---------- One frame ---------- */
  const at = {}
  let part = 0,
    idle = true,
    from = tracks[0].dataset.scene,
    to = from,
    m = 1,
    clock = 0,
    last = 0,
    lastTop = 0,
    pace = 0,
    travel = 0,
    drawn = '',
    scrolledOrMoved = 0
  function steer(y, raw, dt) {
    const first = stops[0].name,
      near = 1 - exp(-7 * dt)
    let wish = first
    for (const s of stops) if (y >= s.start && known(s.name)) wish = s.name
    if (calm.matches) {
      part = raw
      from = to = wish
      m = 1
      at[to] = STILL[to]
      // A small screen shows one question at a time. The desk has two pictures: the builder, then the screen.
      const { tall, low } = frame(w, h)
      if (to === 'solids' && (tall || low)) at[to] = ((min(4, floor(reached(to, y) * 5)) + 0.5) / 5 + 0.02) / 1.12
      if (to === 'desk' && reached(to, y) < 0.5) at[to] = 0.42
      return
    }
    if (to === first && (m >= 1 || from === 'opening')) {
      // The change out of the opening follows the scroll, but never faster than the eye.
      const far = raw - part,
        step = clamp(abs(far) * (1 - exp(-9 * dt)), 0.4 * dt, (far > 0 ? 0.95 : 3) * dt)
      part = abs(far) <= step ? raw : part + sign(far) * step
      const dust = part < 1 && !!words && known('opening')
      from = dust ? 'opening' : to
      m = dust ? part : 1
      at.opening = 0
      at[to] = lerp(at[to] ?? reached(to, y), reached(to, y), near)
      if (part < 1) return
    }
    if (m >= 1 && wish !== to) {
      from = to
      to = wish
      m = 0
      at[to] = reached(to, y)
    }
    if (m < 1) {
      const long = lerp(1.7, 0.95, clamp(pace / 2.4)) * (raw < 1 ? 0.6 : 1)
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
    at[to] = lerp(at[to] ?? reached(to, y), reached(to, y), near)
    if (from !== to) at[from] = lerp(at[from] ?? reached(from, y), reached(from, y), near)
  }

  function tick(now) {
    loop = requestAnimationFrame(tick)
    const gap = now - last
    // place is the top of this section, top that of the first form's stretch of the page.
    const { top: place, bottom } = root.getBoundingClientRect(),
      raw = clamp(-(place + gate) / lead),
      top = place + gate + lead
    if (bottom < 1) {
      last = now
      lastTop = top
      return past()
    }
    idle = !raw && !part
    if (idle) {
      last = now
      lastTop = top
      return dress(0)
    }
    if (top !== lastTop) scrolledOrMoved = now
    const busy = m < 1 || part !== raw || touch.held || now - scrolledOrMoved < 1200
    // Very fast displays get every second frame, and a resting picture needs even fewer.
    if (gap < (busy ? 9.5 : 26)) return
    const dt = min(0.05, gap / 1000)
    last = now
    // During the change the opening draws as well, so the pace says less about this part.
    if (busy && renderer && !calm.matches) govern(part < 1 ? gap * 0.75 : gap)
    clock = calm.matches ? 6 : clock + dt

    const y = vh / 2 - top
    pace = lerp(pace, min(8, abs(top - lastTop) / vh / max(dt, 0.004)), 1 - exp(-9 * dt))
    travel = lerp(travel, y / vh, 1 - exp(-10 * dt))
    lastTop = top
    if (renderer) hand()
    steer(y, raw, dt)
    if (part < 1) speak('', part > 0.68 ? to : '', 1)
    else speak(from, to, m)
    mark(y)
    dress(raw)
    if (!renderer || !known(to) || !known(from)) return

    const still = calm.matches,
      end = stops[stops.length - 1]
    // How far the page has moved since Education reached the top, in screens.
    const gone = max(0, min(-top, end.end - vh) - end.start) / h
    if (still) {
      const key = [to, at[to], w, h, level, gone.toFixed(3), raw.toFixed(3)].join()
      if (key === drawn) return
      drawn = key
      travel = 0
    }

    const ease = 1 - exp(-6 * dt)
    // The view stays at the top of the screen while the page moves, except at both ends.
    const edge = place > 0 ? place : min(0, top + end.end - vh)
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

    if (crew && (to === 'desk' || (from === 'desk' && m < 1)) && !still && clock - painted > 0.066) {
      painted = clock
      renderer.repaint(crew.paint(clock))
    }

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
        ground: from === 'opening' ? smooth(0.1, 0.55, part) : 1,
      }),
    )
    // Someone who scrolls back very fast sees the opening through this picture before it leaves the screen.
    const hold = gate > 0 ? smooth(0, gate * 0.5, -place) : 1
    if (from === 'opening') {
      s.over = [part, stage.offsetHeight / h, smooth(0, 0.04, part) * hold, 0]
      // Close to the sun, dust glows in its colour.
      const ember = 1 - smooth(0.5, 0.95, part)
      s.motes.a = mix3(s.motes.a, [1, 0.46, 0.16], ember)
      s.motes.b = mix3(s.motes.b, [1, 0.72, 0.42], ember * 0.7)
      // Out of focus they would look like more suns.
      s.motes.aperture *= 1 - 0.75 * ember
      s.motes.size *= 1 - 0.6 * ember
      s.motes.most = 0.0035 + 0.05 * (1 - ember)
    } else s.over = [1, 1, (part < 1 ? smooth(0.1, 0.9, raw) : 1) * hold, 0]
    renderer.draw(s)
    pin(s, at[s.marks.name], dt)
    if (!view.classList.contains('lit')) view.classList.add('lit')
  }

  /* ---------- Only draw what someone can see ---------- */
  let loop = 0,
    running = false
  // Back in the opening: it stands there as if nothing had happened.
  function rest() {
    part = 0
    idle = true
    from = to = tracks[0].dataset.scene
    m = 1
    dress(0)
  }
  // Below the section, all of the change is over, even for someone who jumped there.
  function past() {
    part = 1
    if (from === 'opening') {
      from = to
      m = 1
    }
    dress(1)
  }
  const seen = new IntersectionObserver(
    ([entry]) => {
      const now = entry.isIntersecting && !flat
      if (now === running) return
      running = now
      cancelAnimationFrame(loop)
      const place = root.getBoundingClientRect().top
      if (!now) {
        if (flat) return
        return place > 0 ? rest() : past()
      }
      measure()
      last = performance.now()
      lastTop = place + gate + lead
      travel = (vh / 2 - lastTop) / vh
      // Someone who lands in the middle of the change finds it as far as the page is.
      part = clamp(-(place + gate) / lead)
      if (part < 1) {
        from = to = tracks[0].dataset.scene
        m = 1
      }
      drawn = ''
      loop = requestAnimationFrame(tick)
    },
    // The picture is on screen from the moment the top of the section has reached the top of the screen.
    { rootMargin: '4% 0px -96% 0px' },
  )
  const changed = () => {
    measure()
    reread()
    drawn = ''
  }
  const sized = new ResizeObserver(changed)
  on(window, 'resize', changed)
  on(calm, 'change', () => (drawn = ''))
  atEnd.push(() => {
    seen.disconnect()
    sized.disconnect()
    clearTimeout(later)
    cancelAnimationFrame(loop)
    lower()
    dress(0, true)
  })

  if (typeof WebGL2RenderingContext === 'undefined') return giveUp()
  measure()
  seen.observe(root)
  sized.observe(root)
  document.fonts?.ready.then(() => signal.aborted || measure())
  const start = () => document.fonts.ready.then(() => signal.aborted || flat || build())
  const begin = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 600))
  if (document.readyState === 'complete') begin()
  else on(window, 'load', begin, { once: true })
}
