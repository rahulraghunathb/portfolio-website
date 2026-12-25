// DOM enhancements shared with the self-contained, offline version.
export function mountPortfolio(signal) {
  const get = (s) => document.querySelector(s)
  const all = (s) => Array.from(document.querySelectorAll(s))
  const listen = (node, type, fn) => node.addEventListener(type, fn, { signal })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const behaviour = () => (reduced.matches ? 'instant' : 'smooth')
  const menu = get('.menu'),
    nav = get('#links')
  const setMenu = (open) => {
    menu.setAttribute('aria-expanded', String(open))
    nav.classList.toggle('open', open)
  }
  listen(document, 'click', (event) => {
    setMenu(menu.contains(event.target) && !nav.classList.contains('open'))
    const link = event.target.closest('a[href^="#"]')
    if (!link) return
    const target = document.getElementById(link.hash.slice(1))
    if (!target) return
    event.preventDefault()
    target.scrollIntoView({ behavior: behaviour() })
    target.tabIndex = -1
    target.focus({ preventScroll: true })
    if (location.hash !== link.hash) history.replaceState(history.state, '', link.hash)
  })
  listen(document, 'keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false)
      menu.focus()
    }
  })
  listen(document, 'focusin', (event) => {
    if (!event.target.closest('header')) setMenu(false)
  })
  const observer = new IntersectionObserver(
    (entries) => {
      for (const item of entries)
        if (item.isIntersecting) {
          item.target.classList.add('shown')
          observer.unobserve(item.target)
        }
    },
    { rootMargin: '0px 0px -4% 0px' },
  )
  all('[data-rise]').forEach((el) => observer.observe(el))
  document.documentElement.classList.add('enhanced')
  const body = get('.grid-demo tbody')
  const rows = Array.from(body.rows)
  const sort = get('.sort')
  const col = sort.closest('th')
  const value = (row) => row.querySelector('input')
  function updateSheet() {
    const total = rows.reduce((sum, row) => sum + Number(value(row).value), 0)
    get('.grid-demo output').value = String(total)
  }
  function showRows(order) {
    order.forEach((row, i) => {
      body.append(row)
      row.cells[0].textContent = String(i + 1)
    })
  }
  listen(body, 'input', (e) => {
    const input = e.target
    if (input.value) input.value = String(Math.min(999, Math.max(0, Math.round(Number(input.value)))))
    col.removeAttribute('aria-sort')
    updateSheet()
  })
  listen(body, 'change', (e) => {
    if (!e.target.value) e.target.value = '0'
    updateSheet()
  })
  listen(sort, 'click', () => {
    const direction = col.getAttribute('aria-sort') === 'descending' ? 1 : -1
    col.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending')
    showRows([...rows].sort((a, b) => direction * (Number(value(a).value) - Number(value(b).value))))
  })
  listen(get('#reset'), 'click', () => {
    rows.forEach((row) => (value(row).value = value(row).defaultValue))
    showRows(rows)
    col.removeAttribute('aria-sort')
    updateSheet()
  })
  const choices = all('.quiz-demo [role=group] button')
  const answer = get('.quiz-demo output')
  const question = answer.textContent
  function quiz(choice) {
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(choice === i)))
    answer.textContent =
      choice === -1
        ? question
        : choice === 0
          ? 'Correct. DNS maps a name like example.com to an IP address.'
          : 'Try again. Your device chooses the network. DNS looks up a domain name.'
  }
  choices.forEach((b, i) => listen(b, 'click', () => quiz(i)))
  listen(get('.reset-quiz'), 'click', () => quiz(-1))
  const copy = get('.email button'),
    note = get('.email span')
  let clearNote
  listen(copy, 'click', async () => {
    const address = get('.email a')
    try {
      await navigator.clipboard.writeText(address.textContent)
      note.textContent = 'Copied'
      copy.classList.add('copied')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(address)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      note.textContent = 'Email selected'
    }
    clearTimeout(clearNote)
    clearNote = setTimeout(() => {
      note.textContent = ''
      copy.classList.remove('copied')
    }, 2000)
  })
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect()
      clearTimeout(clearNote)
      document.documentElement.classList.remove('enhanced')
    },
    { once: true },
  )
}
