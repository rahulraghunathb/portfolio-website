import type { CSSProperties } from 'react'
import Image from 'next/image'
import {
  ArrowUpRight,
  ArrowDown,
  FileSpreadsheet,
  GraduationCap,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { AREAS, type Area, type Kpi } from '@/content/work'
import { SIDE_PROJECTS } from '@/content/site'
import { HERO } from '@/content/hero'
import { EXPERIENCE } from '@/content/experience'
import { Demo, Fitting } from './demos'
import './path.css'
import './work.css'

function Company({ name }: { name: string }) {
  const brand = EXPERIENCE.find((c) => c.name === name)
  const macro = name === 'MacroCosmos Creations'
  if (!brand?.logo) return <span>{name}</span>
  return (
    <a
      className={'company' + (macro ? ' macro' : '')}
      href={macro ? 'https://www.macrocosmoscreations.com/' : 'https://www.verdantis.com/'}
      target="_blank"
      rel="noopener"
    >
      <Image {...brand.logo} unoptimized loading="eager" alt={name} />
      <ArrowUpRight size={16} />
    </a>
  )
}
const ARROW = { up: TrendingUp, down: TrendingDown }
function Kpis({ kpis }: { kpis: Kpi[] }) {
  return (
    <ul className="kpis" aria-label="What it moves">
      {kpis.map(([direction, name], i) => {
        const Arrow = ARROW[direction]
        return (
          <li key={name} className={direction} style={{ '--i': i } as CSSProperties}>
            <Arrow aria-hidden="true" />
            <span className="unseen">{direction === 'up' ? 'Higher: ' : 'Lower: '}</span>
            {name}
          </li>
        )
      })}
    </ul>
  )
}
function AreaCard({ area }: { area: Area }) {
  return (
    <article className={'area ' + area.size} id={'work-' + area.id} aria-labelledby={'title-' + area.id}>
      <Demo id={area.id} />
      <div className="area-text" data-rise>
        <span className="kicker">{area.label}</span>
        <h4 id={'title-' + area.id}>{area.title}</h4>
        <p>{area.text}</p>
        {area.proof && (
          <div className="figures">
            {area.proof.map((proof) => (
              <p key={proof.value}>
                <strong>{proof.value}</strong>
                <span>{proof.label}</span>
              </p>
            ))}
          </div>
        )}
        <Kpis kpis={area.kpis} />
        {area.covers && <p className="covers">{area.covers.join(' · ')}</p>}
        {area.links && (
          <p className="area-links">
            {area.links.map(([name, href]) => (
              <a key={href} href={href} target="_blank" rel="noopener">
                {name} <ArrowUpRight aria-hidden="true" />
              </a>
            ))}
          </p>
        )}
      </div>
    </article>
  )
}

/* Every company with its roles, newest first, and then what he worked on there. */
function Path() {
  return (
    <ol className="path">
      {EXPERIENCE.map((company) => (
        <li className="company-block" key={company.name}>
          <div className="employer">
            <div className="employer-name" data-rise>
              <Company name={company.name} />
              <span>{company.place}</span>
            </div>
            <ol className="roles">
              {company.roles.map((role) => (
                <li className={'role' + (role.current ? ' now' : '')} key={role.title} data-rise>
                  <h3>{role.title}</h3>
                  <span className="kicker">{role.period}</span>
                  <p>{role.summary}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="areas">
            {(AREAS[company.name] ?? []).map((area) => (
              <AreaCard key={area.id} area={area} />
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function Work() {
  return (
    <section className="paper" id="work" aria-labelledby="work-heading" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head" data-rise>
          <h2 id="work-heading">Work experience</h2>
          <span className="kicker">2023 – now</span>
        </div>
        <Path />
      </div>
    </section>
  )
}

const STYLEUP = 'https://style-up-ai-wine.vercel.app/'
const samples = [
  ['Design', 6],
  ['Engineering', 12],
  ['Product', 9],
]
function SheetSample() {
  return (
    <div className="demo grid-demo">
      <div className="demo-title">
        <FileSpreadsheet size={18} />
        Sample spreadsheet{' '}
        <button id="reset" aria-label="Reset sample hours">
          <RotateCcw size={15} />
        </button>
      </div>
      <table aria-label="Editable example of spreadsheet totals">
        <thead>
          <tr>
            <th aria-label="Row number" />
            <th>Team</th>
            <th>
              <button className="sort">
                Hours <ArrowDown size={13} />
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {samples.map(([item, value], i) => (
            <tr key={item}>
              <td>{i + 1}</td>
              <td>{item}</td>
              <td>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="999"
                  step="1"
                  defaultValue={value}
                  aria-label={item + ' hours'}
                />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>Total hours</td>
            <td>
              <output>27</output>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
function QuizSample() {
  return (
    <div className="demo quiz-demo">
      <div className="demo-title">
        <GraduationCap size={20} />
        Sample quiz{' '}
        <button className="reset-quiz" aria-label="Reset quiz">
          <RotateCcw size={15} />
        </button>
      </div>
      <p>What does DNS help a browser find?</p>
      <div role="group" aria-label="Quiz answers">
        <button aria-pressed="false">A website’s IP address</button>
        <button aria-pressed="false">The fastest Wi-Fi network</button>
      </div>
      <output aria-live="polite">Choose an answer to check your reasoning.</output>
    </div>
  )
}
export function Lab() {
  return (
    <section id="projects" aria-labelledby="projects-heading" tabIndex={-1}>
      <div className="wrap">
        <div className="section-head" data-rise>
          <h2 id="projects-heading">Personal projects</h2>
          <span className="kicker">Independent</span>
        </div>
        <article className="styleup" data-rise>
          <Fitting />
          <div>
            <div className="project-title">
              <h3>StyleUp AI</h3>
              <span>Live</span>
            </div>
            <p>
              Online shoppers can’t tell how something will look on them, so they guess. I built a fashion
              store where you upload one portrait and see any item on yourself before you buy.
            </p>
            <a href={STYLEUP} target="_blank" rel="noopener">
              Try StyleUp AI <ArrowUpRight size={16} />
            </a>
          </div>
        </article>
        <div className="bench">
          <article data-rise>
            <SheetSample />
            <div className="project-title">
              <h3>Excel Lite</h3>
              <span>71,000+ installs</span>
            </div>
            <p>
              I built a spreadsheet editor for VS Code. You can open, filter and edit a CSV without
              switching apps. Try editing the hours above or sorting the rows.
            </p>
            <a href={SIDE_PROJECTS[0].href} target="_blank" rel="noopener">
              Open in VS Marketplace <ArrowUpRight size={16} />
            </a>
          </article>
          <article data-rise>
            <QuizSample />
            <div className="project-title">
              <h3>RAG AI Tutor</h3>
              <span>Open source</span>
            </div>
            <p>
              I built a tutor that answers questions from networking textbooks and cites the pages it used.
              It also writes quizzes and explains why an answer works.
            </p>
            <a href={SIDE_PROJECTS[1].href} target="_blank" rel="noopener">
              View on GitHub <ArrowUpRight size={16} />
            </a>
          </article>
        </div>
      </div>
    </section>
  )
}

export function About() {
  return (
    <section id="about" className="paper" aria-labelledby="about-heading" tabIndex={-1}>
      <div className="wrap bio">
        <div data-rise className="portrait">
          <Image unoptimized src={HERO.photo} width={800} height={800} alt="Rahul Raghunath Bodanki" />
        </div>
        <div data-rise>
          <span className="kicker">About me</span>
          <h2 id="about-heading">I start with the decision.</h2>
          <p>
            I’m Rahul Raghunath Bodanki. When someone asks for an AI feature, my first question is what
            they’d do differently if they had it.
          </p>
          <p>
            At Verdantis, that’s taken me into plants to sit with the people who plan repairs and buy parts,
            and onto calls with clients in the US, the Middle East and Europe. I turn what I learn into
            prototypes, build them with engineering and data science, and train the teams who’ll use them.
          </p>
          <p>
            Earlier, I helped build MacroCosmos from the engineering side. I took satellite products from
            the first idea to launch and shipped a voice agent in eight Indian languages.
          </p>

          <a className="resume-link" href={HERO.resume} target="_blank" rel="noopener">
            View résumé <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
    </section>
  )
}
