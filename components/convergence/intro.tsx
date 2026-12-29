import Image from 'next/image'
import {
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  Menu,
  X,
  Play,
  Pause,
  RotateCcw,
  ChevronsDown,
  AudioLines,
  Check,
  Copy,
} from 'lucide-react'
import { HERO } from '@/content/hero'
import { CONTACT } from '@/content/site'
import { disciplines } from '@/content/disciplines'

function Resume() {
  return (
    <a href={HERO.resume} target="_blank" rel="noopener">
      Résumé <ArrowUpRight size={16} />
    </a>
  )
}

export function Introduction() {
  return (
    <section id="intro" aria-label="Introduction">
      <div className="stage">
        <Image
          id="solar-map"
          hidden
          unoptimized
          src="/convergence/sun.jpg"
          width={1280}
          height={1280}
          loading="eager"
          alt=""
        />
        <Image
          className="sky"
          unoptimized
          alt=""
          src="/convergence/sky.png"
          width={1672}
          height={941}
          loading="eager"
          fetchPriority="high"
        />
        <canvas id="dust" aria-hidden="true" />
        <canvas id="suns" aria-hidden="true" />
        <canvas id="fallback" hidden aria-hidden="true" />
        <canvas id="burst" aria-hidden="true" />
        <Image
          id="stardust"
          unoptimized
          src="/convergence/rahul-stardust.webp"
          width={1254}
          height={1254}
          loading="eager"
          fetchPriority="low"
          alt=""
        />
        <header>
          <a className="identity" href="#intro">
            <Image unoptimized src={HERO.photo} width={38} height={38} loading="eager" alt="" />
            Rahul Raghunath
          </a>
          <nav id="links" aria-label="Main">
            <a href="#work">Work</a>
            <a href="#projects">Projects</a>
            <a href="#about">About</a>
            <Resume />
          </nav>
          <a className="contact" href="#contact">
            Let’s talk <ArrowUpRight size={17} />
          </a>
          <button className="menu" aria-label="Menu" aria-controls="links" aria-expanded="false">
            <Menu />
            <X />
          </button>
        </header>
        <div id="disciplines" role="group" aria-label="Explore what I do">
          {disciplines.map(([name, detail], i) => (
            <button
              key={name}
              className="star"
              aria-pressed="false"
              aria-describedby={'discipline-' + i}
            >
              <b>{name}</b>
              <small id={'discipline-' + i} aria-hidden="true">
                {detail}
              </small>
            </button>
          ))}
        </div>
        <div className="reveal">
          <h1>
            <span>Rahul</span> <span>Raghunath</span>
          </h1>
          <p>
            <span>AI consulting, product and strategy for ERP automation.</span>{' '}
            <span>Less downtime, shorter cycle times, more capital freed.</span>
          </p>
          <a className="action" href="#work">
            Explore my work <ArrowDown size={18} />
          </a>
        </div>
        <div className="controls">
          <button id="play" aria-label="Play intro">
            <span className="ring">
              <Play />
              <Pause />
              <RotateCcw />
            </span>
            <span className="control-label">Play intro</span>
          </button>
          <button id="merge">
            <span>Scroll to fall in</span>
            <ChevronsDown />
          </button>
          <input
            id="scrub"
            aria-label="Scrub through the fall into the black hole"
            type="range"
            min={0}
            max={1000}
            defaultValue={0}
            inert
          />
          <button id="sound" aria-label="Sound" aria-pressed="false">
            <AudioLines />
            <span className="control-label">Sound off</span>
          </button>
        </div>
      </div>
    </section>
  )
}

export function Contact() {
  return (
    <footer id="contact" tabIndex={-1}>
      <div className="wrap">
        <a className="hello" data-rise href={'mailto:' + CONTACT.email}>
          Let’s talk <ArrowUpRight />
        </a>
        <div className="email">
          <a href={'mailto:' + CONTACT.email}>{CONTACT.email}</a>
          <button aria-label="Copy email address">
            <Copy size={16} />
            <Check size={16} />
          </button>
          <span role="status" />
        </div>
        <div className="footlinks">
          <a href={HERO.linkedin} target="_blank" rel="noopener">
            LinkedIn <ArrowUpRight size={16} />
          </a>
          <a href={HERO.github} target="_blank" rel="noopener">
            GitHub <ArrowUpRight size={16} />
          </a>
          <Resume />
          <a href="#intro" aria-label="Back to top">
            <span>Back to top</span>
            <ArrowUp size={18} />
          </a>
        </div>
        <small>
          Solar imagery ·{' '}
          <a href="https://svs.gsfc.nasa.gov/13982/" rel="noopener" target="_blank">
            NASA / GSFC / SDO
          </a>
        </small>
      </div>
    </footer>
  )
}
