'use client'

import { useEffect } from 'react'
import { mountStage } from './stage'
import { mountPortfolio } from './site'
import { mountAgents } from './agents'
import { mountGuide } from './guide-tour'

// Only the DOM behaviours need hydration. The full work history is rendered on the server.
export function Interactions() {
  useEffect(() => {
    const lifecycle = new AbortController()
    mountPortfolio(lifecycle.signal)
    mountStage(lifecycle.signal)
    mountAgents(lifecycle.signal)
    mountGuide(lifecycle.signal)
    return () => lifecycle.abort()
  }, [])
  return null
}
