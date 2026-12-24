'use client'

import { useEffect } from 'react'
import { mountStage } from './stage'
import { mountPortfolio } from './site'

// Only the DOM behaviours need hydration. The full work history is rendered on the server.
export function Interactions() {
  useEffect(() => {
    const lifecycle = new AbortController()
    mountPortfolio(lifecycle.signal)
    mountStage(lifecycle.signal)
    return () => lifecycle.abort()
  }, [])
  return null
}
