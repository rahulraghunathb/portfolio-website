/* Reads the last frame of the opening: every pixel with ink in its words and its button.
   The dust of the first change starts from these points. */
const { max, min } = Math

export function readOpening(stage, tall) {
  const reveal = stage?.querySelector('.reveal'),
    parts = ['h1', 'p', '.action'].map((name) => reveal?.querySelector(name)).filter(Boolean)
  const w = stage?.clientWidth,
    h = stage?.clientHeight,
    deep = reveal?.offsetHeight
  if (!w || !h || !deep || !parts.length) return null
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = deep
  const pen = sheet.getContext('2d', { willReadFrequently: true })
  if (!pen) return null

  // Letter by letter, at the place the page gives it, however far the title is still scaled up.
  function write(el) {
    const box = el.getBoundingClientRect(),
      scale = box.width / el.offsetWidth || 1,
      range = document.createRange(),
      nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    while (nodes.nextNode()) {
      const node = nodes.currentNode,
        css = getComputedStyle(node.parentElement)
      pen.font = [css.fontStyle, css.fontWeight, css.fontSize, css.fontFamily].join(' ')
      const rise = pen.measureText('H').fontBoundingBoxAscent
      for (let i = 0; i < node.length; i++) {
        if (!node.data[i].trim()) continue
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const r = range.getBoundingClientRect()
        pen.fillText(node.data[i], el.offsetLeft + (r.left - box.left) / scale, el.offsetTop + (r.top - box.top) / scale + rise)
      }
    }
  }

  let left = w,
    right = 0
  const words = parts.map((el) => {
    pen.clearRect(0, 0, w, deep)
    if (el.matches('.action')) {
      // The button is a filled shape with its label cut out.
      const round = min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, el.offsetHeight / 2)
      pen.beginPath()
      pen.roundRect(el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight, round)
      pen.fill()
      pen.globalCompositeOperation = 'destination-out'
    }
    write(el)
    pen.globalCompositeOperation = 'source-over'
    const { data } = pen.getImageData(0, 0, w, deep),
      ink = []
    for (let q = 0; q < w * deep; q++) {
      if (data[q * 4 + 3] < 120) continue
      const x = q % w
      ink.push(x, (q - x) / w)
      left = min(left, x)
      right = max(right, x)
    }
    return Uint16Array.from(ink)
  })
  if (right <= left) return null
  return { w, h, tall, top: reveal.offsetTop - deep / 2, left, right, words }
}
