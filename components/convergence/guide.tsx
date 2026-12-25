import type { CSSProperties } from 'react'
import { Check, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import './guide.css'

const css = (style: Record<string, string | number>) => style as CSSProperties
const list = (length: number) => Array.from({ length }, (_, i) => i)

/* The numbers here repeat what the page already says in text, so screen readers skip the picture. */
function Results() {
  return (
    <div className="results" aria-hidden="true">
      <div className="results-top">
        <b>Results from my work</b>
        <span className="results-close">
          <svg viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" pathLength="1" />
          </svg>
          <X size={17} />
        </span>
      </div>
      <div className="results-grid">
        <div className="tile savings" style={css({ '--n': 0 })}>
          <p>Potential savings identified</p>
          <strong>
            $<span data-count="4">4</span>–<span data-count="5">5</span>M
          </strong>
          <div className="plants">
            {list(42).map((i) => (
              <i key={i} style={css({ '--i': (i % 14) + Math.floor(i / 14) * 2 })} />
            ))}
          </div>
          <small>42 plants, one block each</small>
        </div>
        <div className="tile accuracy" style={css({ '--n': 1 })}>
          <p>Forecast accuracy, all parts</p>
          <div className="gauge">
            <svg viewBox="0 0 200 112">
              <path pathLength="100" d="M14 102A86 86 0 0 1 186 102" />
              <path pathLength="100" d="M14 102A86 86 0 0 1 186 102" />
            </svg>
            <strong>
              <span data-count="89">89</span>%
            </strong>
          </div>
        </div>
        <div className="tile onboarding" style={css({ '--n': 2 })}>
          <p>Minutes to add a customer or vendor</p>
          <div className="race">
            <span>Before</span>
            <i className="before" />
            <b>40–50</b>
            <span>After</span>
            <i className="after" />
            <b>5</b>
          </div>
          <small>Tested with SAP users</small>
        </div>
        <div className="tile mapping" style={css({ '--n': 3 })}>
          <p>Assets mapped correctly</p>
          <div>
            <div className="hundred">
              {list(100).map((i) => (
                <i key={i} className={i < 95 ? 'yes' : undefined} style={css({ '--i': (i % 10) + Math.floor(i / 10) })} />
              ))}
            </div>
            <strong>
              <span data-count="95">95</span>%
            </strong>
          </div>
        </div>
        <div className="tile calls" style={css({ '--n': 4 })}>
          <p>Voice agent calls a month</p>
          <strong>
            <span data-count="12">12</span>K+
          </strong>
          <div className="voices">
            {list(30).map((i) => (
              <i key={i} style={css({ '--i': i })} />
            ))}
          </div>
          <small>8 Indian languages</small>
        </div>
      </div>
    </div>
  )
}

/* An AI guide that moves through the page by itself. It is a recording of steps, not a live model. */
export function Guide() {
  return (
    <div className="guide" data-guide>
      <div className="guide-frame" aria-hidden="true" />
      <div className="guide-ring" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <Results />
      <button className="guide-orb" aria-label="Start the one-minute AI guided tour">
        <span className="orb-seat">
          <canvas width="160" height="160" aria-hidden="true" />
        </span>
        <span className="guide-hint" aria-hidden="true">
          Let my AI show you around
        </span>
      </button>
      <div className="island" role="region" aria-label="AI guided tour" hidden>
        <span className="orb-seat" />
        <div className="island-text" aria-hidden="true">
          <p className="island-does">
            <i />
            <span />
          </p>
          <p className="island-says" />
        </div>
        <div className="island-keys">
          <button className="guide-sound" aria-label="Read the tour aloud" aria-pressed="false">
            <VolumeX size={18} />
            <Volume2 size={18} />
          </button>
          <button className="guide-hold" aria-label="Pause the tour">
            <Pause size={18} />
            <Play size={18} />
          </button>
          <button className="guide-stop" aria-label="End the tour">
            <X size={19} />
          </button>
        </div>
        <span className="island-bye" aria-hidden="true">
          <Check size={20} /> Your turn
        </span>
        <div className="island-steps" aria-hidden="true" />
      </div>
      <span className="agent guide-cursor" aria-hidden="true" style={css({ '--tint': '#f0691f' })}>
        <i />
        <svg viewBox="0 0 22 24">
          <path d="M2 2 8 21.5 12.3 13.4 21 11Z" />
        </svg>
        <b>AI guide</b>
      </span>
      <p className="unseen" role="status" />
    </div>
  )
}
