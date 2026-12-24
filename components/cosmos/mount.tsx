'use client'
import { useEffect } from 'react'

let settled = false

/* The page grows after it opens: the intro and the skills get their scroll length. Until then
   this holds the visitor at the section the link names or, after a reload, where they were.
   It lets go as soon as they move. */
function holdPlace(signal: AbortSignal) {
  addEventListener(
    'pagehide',
    () => {
      try {
        sessionStorage.setItem('place', String(scrollY))
      } catch {}
    },
    { signal },
  )
  if (settled) return
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  let goal: Element | number | null = null
  try {
    goal =
      visit?.type === 'reload' || visit?.type === 'back_forward'
        ? Number(sessionStorage.getItem('place'))
        : document.getElementById(decodeURIComponent(location.hash.slice(1)))
  } catch {}
  if (!goal) return
  const go = () => {
    if (typeof goal === 'number') scrollTo({ top: goal, behavior: 'instant' })
    else goal?.scrollIntoView({ behavior: 'instant' })
  }
  const growth = new ResizeObserver(go)
  const end = () => {
    settled = true
    growth.disconnect()
  }
  const timer = setTimeout(end, 4000)
  growth.observe(document.body)
  for (const move of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
    addEventListener(move, end, { signal, passive: true })
  signal.addEventListener('abort', () => {
    growth.disconnect()
    clearTimeout(timer)
  })
}

/* Loads the dust after the page itself works. Without it, the words stand on their own. */
export function CosmosMount() {
  useEffect(() => {
    const stop = new AbortController()
    holdPlace(stop.signal)
    import('./engine.js')
      .then(({ mountCosmos }) => {
        if (!stop.signal.aborted) mountCosmos(document.querySelector('.cosmos'), stop.signal)
      })
      .catch(() => {
        // Then the opening scrolls away as a whole and the words follow as a plain page.
        document.querySelector('.cosmos')?.setAttribute('data-flat', '')
        document.querySelector('#intro')?.classList.add('passed')
      })
    return () => stop.abort()
  }, [])
  return null
}
