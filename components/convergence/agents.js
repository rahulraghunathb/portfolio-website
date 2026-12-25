/* AI agents at work: named cursors move, click and set classes; work.css does the rest.
   Each picture has one short script. It runs only while its picture is on the screen, then starts again. */

const scripts = {
  async mdm(a) {
    for (const n of [1, 2, 3]) await a.tap('dedupe', `.src:nth-child(${n})`, { at: [0.55, 0.5], pace: 480 })
    await a.tap('dedupe', '.merge')
    a.on('.fact:nth-of-type(1)')
    a.on('.golden', 'open')
    a.leave('dedupe', 500)
    await a.tap('document', '.paperwork')
    await a.rest(900)
    await a.move('document', '.fact:nth-of-type(2)', { at: [0.62, 0.7] })
    for (const n of [2, 3, 4, 5]) {
      a.on(`.fact:nth-of-type(${n})`)
      await a.rest(330)
    }
    a.leave('document')
    await a.tap('steward', '.approve')
    a.on('.golden', 'done')
    a.say('.approve span', 'Approved')
    await a.rest(2600)
  },
  async plan(a) {
    a.on('.job-list', 'scored')
    await a.rest(700)
    await a.tap('risk', '.rank')
    a.on('.job-list', 'ranked')
    await a.rest(1000)
    a.leave('risk', 300)
    for (const [n, job] of [[1, 4], [2, 2], [3, 3], [4, 1]]) {
      await a.move('schedule', `.job:nth-child(${job})`, { at: [0.8, 0.5], pace: 380 })
      a.on(`.s${n}`)
      await a.move('schedule', `.s${n}`, { pace: 430 })
    }
    await a.rest(500)
    a.on('.absent')
    a.on('.plan', 'short')
    await a.rest(1100)
    await a.tap('schedule', '.s2')
    a.on('.s2', 'moved')
    await a.move('schedule', '.s2', { by: [0, 1], pace: 700 })
    a.on('.s4', 'later')
    await a.rest(400)
    a.leave('schedule')
    await a.move('planner', '.outcome', { at: [0.86, 0.5] })
    a.on('.outcome')
    await a.rest(2800)
  },
  async stock(a) {
    a.on('.chart', 'drawn')
    await a.rest(1000)
    await a.move('forecast', '.today', { at: [0.5, 0.3] })
    a.on('.chart', 'ahead')
    await a.move('forecast', '.chart', { at: [0.94, 0.72], pace: 1300 })
    a.leave('forecast', 500)
    await a.tap('stock', '.reorder rect', { at: [0.8, 0.5] })
    a.on('.chart', 'lower')
    a.move('stock', '.reorder rect', { at: [0.8, 0.5], shift: 0.22, pace: 1300 })
    a.on('.freed')
    await a.count('.freed strong', 1500)
    await a.tap('stock', '.move')
    a.on('.choices', 'chosen')
    await a.rest(2800)
  },
  async quotes(a) {
    for (const n of [2, 3, 4]) {
      await a.move('sourcing', `.quote:nth-child(${n})`, { at: [0.2, 0.6], pace: 420 })
      a.on(`.quote:nth-child(${n})`)
      await a.move('sourcing', `.quote:nth-child(${n})`, { at: [0.74, 0.6], pace: 700 })
    }
    a.on('.quotes', 'scored')
    await a.rest(900)
    await a.tap('sourcing', '.quote:nth-child(3)', { at: [0.5, 0.5], cls: 'best' })
    a.on('.why')
    await a.rest(1100)
    await a.tap('sourcing', '.choose')
    a.say('.choose', 'Sent to the buyer')
    await a.rest(2400)
  },
  async memory(a) {
    a.on('.memory', 'linked')
    await a.rest(1500)
    a.on('.ask')
    await a.move('memory', '.ask', { at: [0.9, 0.6] })
    await a.rest(700)
    await a.tap('memory', '.link:nth-of-type(2) rect', { cls: 'hot' })
    a.on('.link:nth-of-type(2)', 'hot')
    await a.tap('memory', '.core circle')
    a.on('.core', 'hot')
    a.on('.reply')
    await a.move('memory', '.reply', { at: [0.94, 0.7] })
    await a.rest(3000)
  },
  async repair(a) {
    a.on('.person')
    a.on('.wave')
    await a.rest(1500)
    a.on('.machine')
    await a.rest(1500)
    await a.move('vision', '.f1 rect', { at: [0.5, 0.6] })
    a.on('.f1')
    await a.rest(700)
    a.on('.second')
    await a.rest(1100)
    await a.move('vision', '.f2 rect', { at: [0.6, 0.6] })
    a.on('.f2')
    await a.rest(3000)
  },
  async asset(a) {
    for (const n of [1, 2, 3, 4]) {
      await a.tap('mapping', `.unit:nth-of-type(${n}) path`, { pace: 520 })
      a.on(`.unit:nth-of-type(${n})`)
      a.on(`.leaf:nth-of-type(${n})`)
      await a.rest(260)
    }
    await a.move('mapping', '.leaf:nth-of-type(4)', { at: [0.8, 0.7] })
    a.on('.asset', 'done')
    await a.rest(2600)
  },
  async client(a) {
    a.on('.rail li:nth-child(1)')
    for (const n of [1, 2, 3]) {
      a.only('.seat', `.seat:nth-child(${n})`)
      if (n === 2) a.on('.rail li:nth-child(2)')
      await a.move('rahul', `.need:nth-of-type(${n})`, { at: [0.1, 0.7] })
      a.on(`.need:nth-of-type(${n})`)
      await a.rest(700)
    }
    a.only('.seat', '')
    for (const n of [3, 4, 5, 6]) {
      await a.tap('rahul', `.rail li:nth-child(${n})`, { at: [0.3, 0.3], pace: 480 })
    }
    await a.rest(2400)
  },
  async field(a) {
    await a.move('analyst', '.fence', { at: [0, 0.48], pace: 500 })
    a.on('.fence')
    for (const at of [[0.2, 0.1], [0.58, 0], [0.92, 0.2], [0.98, 0.6], [0.78, 0.92], [0.4, 1], [0, 0.48]]) await a.move('analyst', '.fence', { at, pace: 300 })
    a.leave('analyst', 400)
    await a.move('satellite', '.tiles', { at: [0.5, 0.45] })
    a.press('satellite')
    a.on('.field', 'scanned')
    await a.rest(1700)
    await a.move('satellite', '.stress circle', { at: [0.6, 0.7] })
    a.on('.stress')
    await a.rest(3200)
  },
  async call(a) {
    a.on('.dial')
    a.on('.wave')
    await a.rest(1100)
    a.on('.person')
    await a.rest(1500)
    a.on('.guard')
    await a.rest(600)
    a.on('.machine')
    await a.rest(3400)
  },
  async alerts(a) {
    for (const n of [1, 2, 3]) {
      await a.tap('alert', `mark:nth-of-type(${n})`, { pace: 520 })
      a.fill(`mark:nth-of-type(${n})`)
    }
    await a.tap('alert', '.send')
    a.on('.outbox')
    await a.rest(3000)
  },
  async rag(a) {
    a.on('.ask')
    await a.rest(900)
    for (const n of [1, 2, 3]) {
      await a.move('search', `.passage:nth-child(${n})`, { at: [0.6, 0.6], pace: 480 })
      a.on(`.passage:nth-child(${n})`)
      await a.rest(180)
    }
    a.on('.rag', 'found')
    a.on('.reply')
    await a.move('search', '.reply', { at: [0.92, 0.7] })
    await a.rest(700)
    a.on('.cites')
    await a.rest(3000)
  },
  async carbon(a) {
    a.on('.credit')
    for (const n of [1, 2, 3]) {
      await a.rest(650)
      a.on(`.journey li:nth-child(${n})`)
    }
    await a.tap('buyer', '.purchase')
    a.on('.journey li:nth-child(4)')
    a.say('.purchase', 'Credits bought')
    await a.rest(2600)
  },
  async fitting(a) {
    for (const look of ['tee', 'shirt', 'coat']) {
      await a.tap('shopper', `.hanger.${look}`)
      a.only('.hanger', `.hanger.${look}`)
      await a.tap('shopper', '.wear', { pace: 500 })
      a.on('.mirror', 'scanning')
      await a.rest(500)
      a.only('.look', `.look.${look}`)
      await a.rest(700)
      a.off('.mirror', 'scanning')
      await a.rest(900)
    }
    await a.rest(900)
  },
}

const GONE = Symbol('stopped')
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/* Runs one script inside one picture. `quick` jumps to the end without cursors. */
export function direct(stage, script, signal, { quick = false, once = false } = {}) {
  let visible = quick,
    wake = null
  const set = new Set(),
    words = new Map()
  const find = (query) => stage.querySelector(query)
  const cursor = (name) => find(`[data-agent="${name}"]`)
  async function rest(ms) {
    if (quick) return
    await sleep(ms)
    while (!visible && !signal.aborted) await new Promise((go) => (wake = go))
    if (signal.aborted) throw GONE
  }
  const a = {
    rest,
    on(query, name = 'on') {
      const el = find(query)
      if (!el || el.classList.contains(name)) return
      el.classList.add(name)
      set.add([el, name])
    },
    off: (query, name = 'on') => find(query)?.classList.remove(name),
    only(all, one) {
      stage.querySelectorAll(all).forEach((el) => el.classList.remove('on'))
      if (one) a.on(one)
    },
    say(query, text) {
      const el = find(query)
      if (!words.has(el)) words.set(el, el.textContent)
      el.textContent = text
    },
    fill(query) {
      a.say(query, find(query).dataset.fill)
      a.on(query, 'filled')
    },
    async count(query, ms) {
      const el = find(query),
        to = Number(el.dataset.to)
      if (!words.has(el)) words.set(el, el.textContent)
      const show = (v) => (el.textContent = '$' + (Math.round(v / 100) * 100).toLocaleString('en-US'))
      if (quick) return show(to)
      const start = performance.now()
      for (let p = 0; p < 1; ) {
        await new Promise(requestAnimationFrame)
        if (signal.aborted) throw GONE
        p = Math.min(1, (performance.now() - start) / ms)
        show(to * (1 - (1 - p) ** 3))
      }
    },
    /* Moves a cursor to a place inside an element: [0, 0] is its top left corner. */
    async move(name, query, { at = [0.5, 0.55], by = [0, 0], shift = 0, pace = 620 } = {}) {
      if (quick) return
      const el = cursor(name),
        target = find(query)
      if (!el || !target) return
      const base = stage.getBoundingClientRect(),
        box = target.getBoundingClientRect(),
        zoom = base.width / stage.offsetWidth || 1
      const x = (box.left - base.left + box.width * at[0] + by[0] * box.width) / zoom,
        y = (box.top - base.top + box.height * at[1] + by[1] * box.height + shift * base.height) / zoom
      if (!el.classList.contains('here')) {
        // It enters from the nearest side.
        el.style.transition = 'none'
        el.style.transform = `translate(${x < base.width / zoom / 2 ? -60 : base.width / zoom + 30}px, ${y + 70}px)`
        void el.offsetWidth
        el.classList.add('here')
      }
      // The label flips to the left when it would not fit on the right.
      el.classList.toggle('flip', x + 24 + el.querySelector('b').offsetWidth > stage.offsetWidth)
      el.style.transition = `transform ${pace}ms cubic-bezier(.5,.05,.15,1), opacity .3s`
      el.style.transform = `translate(${x}px, ${y}px)`
      await rest(pace)
    },
    press(name) {
      const el = cursor(name)
      if (quick || !el) return
      el.classList.remove('pressed')
      void el.offsetWidth
      el.classList.add('pressed')
    },
    async tap(name, query, { cls = 'on', ...how } = {}) {
      await a.move(name, query, how)
      a.press(name)
      await rest(130)
      a.on(query, cls)
      await rest(210)
    },
    leave(name, after = 0) {
      if (!quick) sleep(after).then(() => cursor(name)?.classList.remove('here'))
    },
  }
  function clear() {
    for (const [el, name] of set) el.classList.remove(name)
    for (const [el, text] of words) el.textContent = text
    set.clear()
    words.clear()
    stage.querySelectorAll('.agent').forEach((el) => el.classList.remove('here', 'pressed'))
  }
  async function run() {
    try {
      await rest(300)
      do {
        await script(a)
        if (quick || once) return
        stage.classList.add('blink')
        await rest(420)
        clear()
        await rest(260)
        stage.classList.remove('blink')
        await rest(500)
      } while (!signal.aborted)
    } catch (stop) {
      if (stop !== GONE) throw stop
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      wake?.()
      clear()
      stage.classList.remove('blink')
    },
    { once: true },
  )
  return {
    run,
    see(now) {
      visible = now || quick
      if (visible) wake?.()
    },
  }
}

export function mountAgents(signal) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const shows = new Map()
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        const seen = isIntersecting && intersectionRatio > 0.3
        target.classList.toggle('live', isIntersecting)
        if (!shows.has(target)) {
          const script = scripts[target.dataset.demo]
          if (!seen || !script) continue
          const player = direct(target, script, signal, { quick: calm })
          shows.set(target, player)
          player.see(true)
          player.run()
        } else shows.get(target).see(seen)
      }
    },
    { threshold: [0, 0.31, 0.6] },
  )
  document.querySelectorAll('[data-demo]').forEach((el) => watch.observe(el))
  signal.addEventListener('abort', () => watch.disconnect(), { once: true })
}
