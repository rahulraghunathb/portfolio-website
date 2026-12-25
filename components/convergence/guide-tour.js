/* The AI guide: it scrolls the page, points at things and clicks, like an agent that uses a computer.
   Every step is written down below, there is no AI model behind it. */
import { orb } from './orb'

const STOPPED = Symbol('stopped')
const between = (low, value, high) => Math.min(high, Math.max(low, value))
const glide = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2)

const middle = (query, show) => () => {
  const box = document.querySelector(query).getBoundingClientRect()
  // Under the island there is less room, so things sit a little lower than the middle.
  const top = scrollY + box.top + box.height / 2 - innerHeight * 0.54
  if (!show) return top
  // `show` is the part the guide points at. It has to be in view, clear of the lower edge.
  return Math.max(top, scrollY + document.querySelector(show).getBoundingClientRect().bottom - innerHeight * 0.84)
}
const scene = (name, part) => () => {
  const box = document.querySelector(`.track[data-scene="${name}"]`).getBoundingClientRect()
  return scrollY + box.top - innerHeight / 2 + box.height * part
}

/* One function for each stop. `g` holds the few things the guide can do. */
const stops = [
  async (g) => {
    g.does('Starting')
    const said = g.say('Hi, I’m Rahul’s AI guide. Sit back, I’ll do the scrolling and clicking.')
    await g.move([0.5, 0.52])
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to his skills', scene('galaxy', 0.42))
    const said = g.say('He connects AI to the ERP systems that companies already run on.')
    g.ring('.capabilities', 'Reading what he does')
    for (const n of [1, 2, 3, 4]) await g.move(`.capabilities div:nth-child(${n})`, { at: [0.72, 0.62], pace: 0.8 })
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to his AI agents', scene('desk', 0.72))
    const said = g.say('Six agents do the legwork. Rahul sets the goal and makes the calls.')
    g.ring('.crew', 'Reading the agent list')
    await g.move('.crew li:nth-child(2)', { at: [0.7, 0.6] })
    await g.move('.crew li:nth-child(5)', { at: [0.7, 0.6] })
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to his work at Verdantis', middle('#work-mdm', '#work-mdm .figures'))
    const said = g.say('Adding a vendor took 40 to 50 minutes. In tests with SAP users, it took 5.')
    await g.move('#work-mdm .figures strong', { at: [0.8, 0.8] })
    g.ring('#work-mdm .figures', 'Pointing at the result')
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to inventory', middle('#work-stock', '#work-stock .figures'))
    const said = g.say('He found $4–5M in possible savings across 42 plants. Let me chart his results.')
    g.ring('#work-stock .figures', 'Pointing at the savings')
    await g.move('#work-stock .figures strong', { at: [0.7, 0.7] })
    await said
    g.does('Clicking to open the charts')
    await g.press()
    await g.results()
  },
  async (g) => {
    await g.scroll('Scrolling to his client work', middle('#work-client', '#work-client .room'))
    const said = g.say('He runs the client calls himself, across the US, the Middle East and Europe.')
    g.ring('#work-client .room', 'Pointing at the clients')
    for (const n of [1, 2, 3]) await g.move(`#work-client .seat:nth-child(${n})`, { at: [0.6, 0.72] })
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to the voice agent', middle('#work-call', '#work-call .figures'))
    const said = g.say('Before that, he built a voice agent: 12,000+ calls a month in 8 Indian languages.')
    await g.move('#work-call .figures strong', { at: [0.8, 0.8] })
    g.ring('#work-call .figures', 'Pointing at the call volume')
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to his own projects', middle('.bench article:first-child', '.bench article:first-child .project-title'))
    const said = g.say('He builds in his own time too. Excel Lite has 71,000+ installs.')
    g.ring('.bench article:first-child .project-title', 'Pointing at the installs')
    await g.move('.bench article:first-child .project-title span', { at: [0.5, 0.8] })
    await said
  },
  async (g) => {
    await g.scroll('Scrolling to his email', middle('.email'))
    const said = g.say('That’s the tour. If this is the person you need, here’s his email.')
    await g.move('.email a', { at: [0.62, 0.7] })
    g.ring('.email a', 'Pointing at his email')
    await g.press()
    await said
    await g.wait(500)
  },
]

export function mountGuide(signal) {
  const root = document.querySelector('[data-guide]')
  if (!root) return
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const find = (query) => root.querySelector(query)
  const [button, island, canvas, cursor, ring, results, frame, says, does, live, hold, sound] = [
    '.guide-orb',
    '.island',
    'canvas',
    '.guide-cursor',
    '.guide-ring',
    '.results',
    '.guide-frame',
    '.island-says',
    '.island-does span',
    '[role=status]',
    '.guide-hold',
    '.guide-sound',
  ].map(find)
  const tag = cursor.querySelector('b'),
    name = tag.textContent
  const face = orb(canvas, signal, calm)
  const on = (el, type, run, options) => el.addEventListener(type, run, { signal, ...options })
  const place = { x: 0, y: 0 }
  let run = null, // the part of the tour that is going on; a new object for each start
    at = 0,
    open = false,
    aloud = false,
    invited = false

  const marks = stops.map(() => {
    const mark = document.createElement('i')
    find('.island-steps').append(mark)
    return mark
  })

  function put(x, y) {
    place.x = x
    place.y = y
    cursor.style.transform = `translate(${x}px, ${y}px)`
    cursor.classList.toggle('flip', x > innerWidth - 130)
  }
  function hush() {
    window.speechSynthesis?.cancel()
    face.level = 0
    root.classList.remove('speaking')
  }

  /* What the guide can do. All of it stops at once when `mine` is no longer the current run. */
  function hands(mine) {
    const check = () => {
      if (run !== mine || signal.aborted) throw STOPPED
    }
    // Several things run at once. When the visitor stops the tour they all end, and only one of them is awaited.
    const quiet = (promise) => (promise.catch(() => {}), promise)
    function animate(ms, draw) {
      const played = new Promise((done, fail) => {
        let spent = 0,
          last = performance.now()
        const step = (now) => {
          if (run !== mine || signal.aborted) return fail(STOPPED)
          // Time stands still while the tab is in the background.
          spent += Math.min(60, Math.max(0, now - last))
          last = now
          const p = ms ? Math.min(1, spent / ms) : 1
          draw?.(p)
          if (p < 1) requestAnimationFrame(step)
          else done()
        }
        requestAnimationFrame(step)
      })
      return quiet(played)
    }
    const wait = (ms) => animate(ms)
    async function speak(text) {
      check()
      live.textContent = text
      const words = text.split(' ')
      says.replaceChildren(
        ...words.flatMap((word, i) => {
          const span = document.createElement('span')
          span.textContent = word
          span.style.setProperty('--i', i)
          return [span, ' ']
        }),
      )
      root.classList.add('speaking')
      face.level = 1
      let spoken = true
      if (aloud) {
        spoken = false
        const voice = speechSynthesis.getVoices()
        const line = new SpeechSynthesisUtterance(text.replace('$4–5M', '4 to 5 million dollars').replace(/\+/g, ' plus'))
        line.lang = 'en-US'
        line.voice = voice.find((v) => /^en/.test(v.lang) && /natural|google|siri|samantha/i.test(v.name)) ?? voice.find((v) => /^en/.test(v.lang)) ?? null
        line.onend = line.onerror = () => (spoken = true)
        speechSynthesis.cancel()
        speechSynthesis.speak(line)
      }
      await wait(700 + words.length * 215)
      for (let more = 0; !spoken && more < 60; more++) await wait(150)
      face.level = 0
      root.classList.remove('speaking')
      await wait(calm ? 1200 : 450)
    }
    const g = {
      wait,
      does(text) {
        does.textContent = text
        does.parentElement.classList.remove('new')
        void does.offsetWidth
        does.parentElement.classList.add('new')
      },
      say: (text) => quiet(speak(text)),
      async scroll(text, target) {
        check()
        g.does(text)
        ring.classList.remove('on')
        tag.textContent = 'Scrolling'
        cursor.classList.add('scrolling')
        const from = scrollY,
          far = Math.abs(target() - from)
        const top = () => between(0, target(), document.documentElement.scrollHeight - innerHeight)
        if (calm) scrollTo({ top: top(), behavior: 'instant' })
        else {
          // The cursor waits at the side while the page moves.
          const rest = { ...place },
            aside = [innerWidth * 0.8, innerHeight * 0.62]
          await animate(between(1000, 900 + far * 0.24, 3000), (p) => {
            scrollTo({ top: from + (top() - from) * glide(p), behavior: 'instant' })
            const q = glide(Math.min(1, p * 2.4))
            put(rest.x + (aside[0] - rest.x) * q, rest.y + (aside[1] - rest.y) * q + Math.sin(p * 26) * 7 * (1 - p) * q)
          })
        }
        cursor.classList.remove('scrolling')
        tag.textContent = name
        // Things that appear on scroll need a moment before they can be measured.
        await wait(420)
        scrollTo({ top: top(), behavior: 'instant' })
        await wait(80)
      },
      /* `to` is a query, or a place in the window: [0.5, 0.5] is its centre. */
      async move(to, { at: [ax, ay] = [0.5, 0.6], pace = 1 } = {}) {
        check()
        let x, y
        if (typeof to === 'string') {
          const box = document.querySelector(to).getBoundingClientRect()
          x = box.left + box.width * ax
          y = box.top + box.height * ay
        } else [x, y] = [innerWidth * to[0], innerHeight * to[1]]
        if (calm) {
          put(x, y)
          return wait(250)
        }
        // A hand moves in a slight curve.
        const from = { ...place },
          dx = x - from.x,
          dy = y - from.y,
          far = Math.hypot(dx, dy),
          bow = Math.min(70, far * 0.16)
        const mid = [from.x + dx / 2 - (dy / (far || 1)) * bow, from.y + dy / 2 + (dx / (far || 1)) * bow]
        await animate(between(300, 260 + far * 1.05, 1050) * pace, (p) => {
          const q = glide(p),
            r = 1 - q
          put(r * r * from.x + 2 * r * q * mid[0] + q * q * x, r * r * from.y + 2 * r * q * mid[1] + q * q * y)
        })
        await wait(110)
      },
      ring(query, text) {
        check()
        if (text) g.does(text)
        const box = document.querySelector(query).getBoundingClientRect(),
          pad = Math.min(18, innerWidth * 0.022)
        const left = Math.max(5, box.left - pad),
          right = Math.min(document.documentElement.clientWidth - 5, box.right + pad)
        Object.assign(ring.style, {
          left: left + 'px',
          top: box.top - pad + 'px',
          width: right - left + 'px',
          height: box.height + pad * 2 + 'px',
        })
        ring.classList.remove('on')
        void ring.offsetWidth
        ring.classList.add('on')
      },
      async press() {
        check()
        cursor.classList.remove('pressed')
        void cursor.offsetWidth
        cursor.classList.add('pressed')
        await wait(330)
      },
      /* The charts open over the page, stay for three seconds, and the guide closes them. */
      async results() {
        check()
        ring.classList.remove('on')
        results.style.setProperty('--x', place.x + 'px')
        results.style.setProperty('--y', place.y + 'px')
        results.classList.add('open')
        g.does('Showing the charts')
        const numbers = [...results.querySelectorAll('[data-count]')]
        const count = animate(calm ? 0 : 1300, (p) => {
          const q = 1 - (1 - between(0, (p - 0.25) / 0.75, 1)) ** 3
          for (const el of numbers) el.textContent = Math.round(el.dataset.count * q)
        })
        const said = g.say('Same results, side by side.')
        await g.move('.accuracy .gauge', { at: [0.72, 0.5] })
        await count
        results.classList.add('counting')
        const three = wait(3000)
        await g.move('.onboarding .after', { at: [0.9, 0.7], pace: 1.2 })
        await Promise.all([said, three])
        await g.move('.results-close', { at: [0.5, 0.55], pace: 0.8 })
        g.does('Closing the charts')
        await g.press()
        results.style.setProperty('--x', place.x + 'px')
        results.style.setProperty('--y', place.y + 'px')
        close()
        await wait(620)
      },
    }
    return g
  }

  function close() {
    if (!results.classList.contains('open')) return
    results.classList.add('closing')
    results.classList.remove('open', 'counting')
    setTimeout(() => results.classList.remove('closing'), 600)
  }
  function mark(done = at) {
    marks.forEach((el, i) => {
      el.classList.toggle('now', i === done)
      el.classList.toggle('done', i < done)
    })
  }

  async function play() {
    const mine = (run = {})
    root.classList.remove('held')
    hold.setAttribute('aria-label', 'Pause the tour')
    cursor.classList.add('here')
    frame.classList.add('on')
    const g = hands(mine)
    try {
      for (; at < stops.length; at++) {
        mark()
        await stops[at](g)
      }
      mark()
      stop(true)
    } catch (reason) {
      if (reason !== STOPPED) {
        stop()
        throw reason
      }
    }
  }
  /* The visitor takes over. The tour starts again at the same stop when they say so. */
  function pause(text) {
    if (!open || !run) return
    run = null
    hush()
    close()
    ring.classList.remove('on')
    frame.classList.remove('on')
    cursor.classList.remove('here', 'scrolling', 'pressed')
    tag.textContent = name
    root.classList.add('held')
    hold.setAttribute('aria-label', 'Continue the tour')
    does.textContent = 'Paused'
    live.textContent = says.textContent = text
  }

  /* The ball flies from the corner to the top and becomes the island. */
  function morph(back) {
    const box = island.getBoundingClientRect(),
      ball = button.querySelector('.orb-seat').getBoundingClientRect()
    const dx = ball.left + ball.width / 2 - (box.left + box.width / 2),
      dy = ball.top - box.top
    const small = { width: ball.width + 'px', height: ball.height + 'px' }
    const steps = [
      { ...small, transform: `translate(calc(-50% + ${dx}px), ${dy}px)`, easing: 'cubic-bezier(.6,0,.2,1)' },
      { ...small, transform: 'translate(-50%, 0)', offset: 0.55, easing: 'cubic-bezier(.3,1.35,.5,1)' },
      { width: box.width + 'px', height: box.height + 'px', transform: 'translate(-50%, 0)' },
    ]
    if (calm) return island.animate({ opacity: back ? [1, 0] : [0, 1] }, 200).finished
    return island.animate(steps, { duration: back ? 850 : 1050, direction: back ? 'reverse' : 'normal', fill: back ? 'forwards' : 'none' }).finished
  }
  async function start() {
    if (open) return
    open = invited = true
    at = 0
    mark()
    says.textContent = ''
    does.textContent = 'Starting'
    const ball = button.getBoundingClientRect()
    put(ball.left + ball.width / 2, ball.top + ball.height / 2)
    island.hidden = false
    island.getAnimations().forEach((a) => a.cancel())
    island.querySelector('.orb-seat').append(canvas)
    root.classList.add('touring', 'folded')
    hold.focus({ preventScroll: true })
    const opened = morph().catch(() => {})
    setTimeout(() => root.classList.remove('folded'), calm ? 0 : 640)
    await opened
    if (open && !signal.aborted) play()
  }
  async function stop(finished) {
    if (!open) return
    run = null
    open = false
    hush()
    close()
    ring.classList.remove('on')
    frame.classList.remove('on')
    cursor.classList.remove('here', 'scrolling', 'pressed')
    tag.textContent = name
    live.textContent = finished ? 'The tour is over.' : 'The tour has ended.'
    root.classList.remove('held')
    const inside = island.contains(document.activeElement)
    if (finished) {
      root.classList.add('bye')
      await new Promise((go) => setTimeout(go, 1500))
    }
    root.classList.add('folded')
    await morph(true).catch(() => {})
    if (signal.aborted) return
    button.querySelector('.orb-seat').append(canvas)
    island.hidden = true
    root.classList.remove('touring', 'folded', 'bye')
    if (inside) button.focus({ preventScroll: true })
  }

  on(button, 'click', start)
  on(find('.guide-stop'), 'click', () => stop())
  on(hold, 'click', () => (run ? pause('Paused. Press play when you’re ready.') : open && play()))
  if (!('speechSynthesis' in window)) sound.hidden = true
  on(sound, 'click', () => {
    aloud = !aloud
    sound.setAttribute('aria-pressed', aloud)
    if (!aloud) window.speechSynthesis.cancel()
    // Start this stop again, so that its line can be heard.
    else if (run) {
      close()
      play()
    }
  })
  const TAKE_OVER = 'You have the wheel. Press play and I’ll carry on.'
  on(window, 'wheel', () => pause(TAKE_OVER), { passive: true })
  on(window, 'touchmove', () => pause(TAKE_OVER), { passive: true })
  on(window, 'pointerdown', (event) => !island.contains(event.target) && pause(TAKE_OVER))
  on(window, 'keydown', (event) => {
    if (event.key === 'Escape') stop()
    else if ([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key) && !island.contains(event.target)) pause(TAKE_OVER)
  })
  // On phones the height changes when the address bar hides, so only the width counts.
  let width = innerWidth
  on(window, 'resize', () => {
    if (width === innerWidth) return
    width = innerWidth
    pause('Paused. Press play when you’re ready.')
  })

  // The invitation shows once, after the visitor has seen the opening.
  const invite = () => {
    if (invited || open || scrollY < innerHeight * 0.9) return
    invited = true
    root.classList.add('invite')
    setTimeout(() => root.classList.remove('invite'), 6500)
  }
  on(window, 'scroll', invite, { passive: true })
  root.classList.add('ready')
  signal.addEventListener(
    'abort',
    () => {
      run = null
      hush()
      marks.forEach((el) => el.remove())
      island.hidden = true
      find('.guide-orb .orb-seat').append(canvas)
      root.className = 'guide'
      results.className = 'results'
    },
    { once: true },
  )
}
