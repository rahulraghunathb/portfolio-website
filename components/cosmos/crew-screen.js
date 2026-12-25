/* What the curved screen shows: six AI agents at work, drawn on a flat canvas.
   Everything on it is an illustration. `paint(t)` draws the moment t, in seconds. */
const W = 1448,
  H = 443
const CREW = [
  { name: 'Product research', tint: '#7cc4ff', says: ['reading 12 interviews', 'comparing 5 rivals', 'summary ready'] },
  { name: 'PRD agent', tint: '#ff9a5c', says: ['writing the problem', 'adding the KPIs', 'spec ready to review'] },
  { name: 'Prototype agent', tint: '#b99bff', says: ['building the screen', 'wiring sample data', 'preview is live'] },
  { name: 'UI/UX audit', tint: '#ff7d92', says: ['walking through it', 'checking contrast', '3 gaps found'] },
  { name: 'Meeting notes', tint: '#62dcc0', says: ['listening', 'finding decisions', '4 owners assigned'] },
  { name: 'Jira agent', tint: '#8fb0ff', says: ['reading the spec', 'writing tickets', 'sprint is ready'] },
]
const clamp = (v) => Math.min(1, Math.max(0, v))
const ease = (v) => ((v = clamp(v)), v * v * (3 - 2 * v))
const LAP = 9

export function crewScreen(family = 'sans-serif', mono = 'monospace') {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')
  const box = (x, y, w, h, r, fill, line) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.strokeStyle = line
      c.stroke()
    }
  }
  const bar = (x, y, w, fill, h = 8) => w > 1 && box(x, y, w, h, h / 2, fill)

  /* One small moving picture for each agent, in a field of 128 by 92. */
  const pictures = [
    (p, tint) => {
      for (let i = 0; i < 4; i++) {
        const a = ease(p * 5 - i)
        bar(0, 8 + i * 22, 128, '#ffffff12', 10)
        bar(0, 8 + i * 22, 128 * a * [0.92, 0.66, 0.8, 0.44][i], i === 0 ? tint : tint + '88', 10)
      }
    },
    (p, tint) => {
      box(14, 0, 100, 92, 7, '#ffffff10')
      bar(26, 13, 52 * ease(p * 6), tint, 9)
      for (let i = 0; i < 5; i++) bar(26, 32 + i * 11, 76 * [1, 0.85, 0.95, 0.6, 0.8][i] * ease(p * 6 - 1 - i), '#ffffff66', 5)
    },
    (p, tint) => {
      box(0, 0, 128, 92, 7, '#ffffff10')
      const put = (i, x, y, w, h, fill) => {
        const a = ease(p * 6 - i)
        c.globalAlpha = a
        box(x, y + (1 - a) * 16, w, h, 5, fill)
        c.globalAlpha = 1
      }
      put(0, 9, 9, 110, 13, tint)
      put(1, 9, 30, 50, 52, '#ffffff33')
      put(2, 67, 30, 52, 22, '#ffffff33')
      put(3, 67, 60, 52, 22, tint + 'aa')
    },
    (p, tint) => {
      box(0, 0, 128, 92, 7, '#ffffff10')
      for (const [x, y, w, h] of [[10, 12, 46, 30], [70, 12, 46, 30], [10, 54, 106, 26]]) box(x, y, w, h, 4, '#ffffff22')
      const y = 4 + 84 * (0.5 - 0.5 * Math.cos(p * 9))
      c.fillStyle = tint
      c.fillRect(0, y, 128, 2.5)
      ;[[56, 12], [116, 42], [10, 80]].forEach(([x, z], i) => {
        const a = ease(p * 6 - 1.4 - i * 1.2)
        c.beginPath()
        c.arc(x, z, 9 * a, 0, 7)
        c.fill()
      })
    },
    (p, tint, t) => {
      for (let i = 0; i < 16; i++) {
        const live = 1 - ease(p * 2.4 - 0.7)
        const high = 6 + 52 * Math.abs(Math.sin(i * 1.7 + t * 5) * Math.sin(i * 0.6 + t * 2.1)) * live
        c.globalAlpha = Math.max(0.0, live)
        bar(i * 8, 46 - high / 2, 4.5, tint, high)
        c.globalAlpha = 1
      }
      for (let i = 0; i < 3; i++) {
        const a = ease(p * 6 - 2.6 - i * 0.9)
        c.globalAlpha = a
        box(0, 10 + i * 28, 15, 15, 4, tint)
        bar(25, 14 + i * 28, 100 * a * [1, 0.78, 0.9][i], '#ffffff66', 7)
        c.globalAlpha = 1
      }
    },
    (p, tint) => {
      for (let i = 0; i < 3; i++) box(i * 44, 0, 40, 92, 6, '#ffffff10')
      for (let i = 0; i < 4; i++) {
        const at = ease(p * 4.4 - i * 0.6) + ease(p * 4.4 - i * 0.6 - 1.4) * (i < 2 ? 1 : 0)
        box(5 + at * 44, 7 + i * 21, 30, 15, 4, at > 1.5 ? tint : at > 0.5 ? tint + '99' : '#ffffff44')
      }
    },
  ]
  const seat = (i) => [14 + (i % 3) * 476, 62 + Math.floor(i / 3) * 188]

  function pointer(x, y, tint, press) {
    c.save()
    c.translate(x, y)
    if (press > 0 && press < 1) {
      c.globalAlpha = 1 - press
      c.lineWidth = 4
      c.strokeStyle = tint
      c.beginPath()
      c.arc(0, 0, 10 + press * 44, 0, 7)
      c.stroke()
      c.globalAlpha = 1
    }
    c.scale(1.5, 1.5)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(5.5, 19)
    c.lineTo(9.6, 11)
    c.lineTo(18.4, 8.4)
    c.closePath()
    c.fillStyle = '#fff'
    c.lineWidth = 2
    c.strokeStyle = '#04070e'
    c.stroke()
    c.fill()
    c.restore()
    c.font = `600 21px ${family}`
    const wide = c.measureText('Rahul').width + 24
    box(x + 24, y + 26, wide, 32, 16, '#ff9a5c')
    c.fillStyle = '#1b0d04'
    c.fillText('Rahul', x + 36, y + 49)
  }

  function paint(t) {
    c.fillStyle = '#060b18'
    c.fillRect(0, 0, W, H)
    c.lineWidth = 2
    // The cursor calls on one agent after another and sets it to work.
    const turn = t / 1.5,
      now = Math.floor(turn) % 6,
      on = turn % 1
    c.font = `600 25px ${family}`
    c.fillStyle = '#fff'
    c.fillText('Goal: cut the time from request to order', 20, 40)
    c.font = `500 20px ${mono}`
    c.fillStyle = '#62dcc0'
    c.textAlign = 'right'
    c.fillText('6 agents working', W - 20, 39)
    c.textAlign = 'left'
    c.beginPath()
    c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 5)
    c.arc(W - 232, 33, 6, 0, 7)
    c.fill()
    c.globalAlpha = 1

    CREW.forEach((agent, i) => {
      const [x, y] = seat(i)
      // Each lap starts when the cursor has clicked.
      const p = ((((t - i * 1.5 - 0.9) % LAP) + LAP) % LAP) / LAP
      const busy = p < 0.86
      const fresh = 1 - clamp(p * 9)
      box(x, y, 468, 178, 14, '#0e1629', fresh > 0 ? agent.tint : '#ffffff1c')
      if (fresh > 0) {
        c.globalAlpha = fresh * 0.22
        box(x, y, 468, 178, 14, agent.tint)
        c.globalAlpha = 1
      }
      c.beginPath()
      c.arc(x + 28, y + 36, 8, 0, 7)
      c.fillStyle = agent.tint
      c.fill()
      c.font = `600 31px ${family}`
      c.fillStyle = '#fff'
      c.fillText(agent.name, x + 48, y + 46)
      const step = p < 0.32 ? 0 : p < 0.62 ? 1 : 2
      const part = (p - [0, 0.32, 0.62][step]) / 0.13
      c.font = `500 21px ${mono}`
      c.fillStyle = step === 2 ? agent.tint : '#a9badb'
      const line = agent.says[step]
      c.fillText(line.slice(0, Math.ceil(line.length * clamp(part))) + (busy && t % 0.8 < 0.4 ? '_' : ''), x + 22, y + 92)
      bar(x + 22, y + 142, 270, '#ffffff16', 9)
      bar(x + 22, y + 142, 270 * ease(p / 0.66), agent.tint, 9)
      c.save()
      c.translate(x + 322, y + 58)
      pictures[i](clamp(p / 0.7), agent.tint, t)
      c.restore()
    })
    const spot = (i) => {
      const [x, y] = seat((i + 6) % 6)
      return [x + 236, y + 104]
    }
    const a = spot(now - 1),
      b = spot(now),
      m = ease(on / 0.52)
    pointer(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m - Math.sin(m * Math.PI) * 26, CREW[now].tint, (on - 0.58) / 0.4)
    return canvas
  }
  return { canvas, paint }
}
