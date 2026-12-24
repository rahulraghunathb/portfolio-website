import Image from 'next/image'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  ChevronRight,
  Plus,
  X,
  FileSpreadsheet,
  GraduationCap,
  RotateCcw,
} from 'lucide-react'
import { cases, modules } from '@/content/cases'
import { SIDE_PROJECTS } from '@/content/site'
import { HERO } from '@/content/hero'
import { EXPERIENCE } from '@/content/experience'
import './path.css'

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
function Case({ entry, i }: { entry: (typeof cases)[number]; i: number }) {
  const id = 'case-' + i
  return (
    <article className="case" id={id} aria-labelledby={id + '-title'} hidden={i !== 0}>
      <Company name={entry.company} />
      <h3 id={id + '-title'}>{entry.question}</h3>
      <p>{entry.summary}</p>
      <div className="result">
        <strong>{entry.value}</strong>
        <span>{entry.measure}</span>
      </div>
      <button className="story-link" aria-haspopup="dialog" aria-controls={'story-' + i}>
        Read the case study <ArrowUpRight size={17} />
      </button>
      <dialog id={'story-' + i} aria-labelledby={id + '-heading'}>
        <div className="sheet">
          <div className="sheet-head">
            <span className="kicker">
              {entry.company} / 0{i + 1}
            </span>
            <form method="dialog">
              <button aria-label="Close case study">
                <X size={22} />
              </button>
            </form>
          </div>
          <div className="sheet-copy">
            <h2 id={id + '-heading'}>{entry.title}</h2>
            <p>{entry.tension}</p>
            <h4>What I built</h4>
            <p>{entry.decision}</p>
            <ol className="flow">
              {entry.flow.map((step, n) => (
                <li key={step}>
                  <span className="kicker">0{n + 1}</span>
                  {step}
                  {n < 2 && <ChevronRight size={17} />}
                </li>
              ))}
            </ol>
            <h4>What changed</h4>
            <p>{entry.evidence}</p>
            <p className="tags">{entry.tags}</p>
            <button className="next-case" data-next={(i + 1) % cases.length}>
              <span>Next case</span>
              {cases[(i + 1) % cases.length].title} <ArrowRight size={21} />
            </button>
          </div>
        </div>
      </dialog>
    </article>
  )
}

/* Every company with its roles, newest first. */
function Path() {
  return (
    <ol className="path">
      {EXPERIENCE.map((company) => (
        <li className="employer" key={company.name}>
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
        <div className="section-head cases-head" data-rise>
          <h2>Selected work</h2>
          <span className="kicker">2024 – 2026</span>
        </div>
        <div className="projects">
          <div className="stories" aria-live="polite">
            {cases.map((entry, i) => (
              <Case entry={entry} key={entry.title} i={i} />
            ))}
          </div>
          <div className="case-list" role="group" aria-label="Choose a project" data-rise>
            {cases.map((entry, i) => (
              <button key={entry.title} aria-pressed={i === 0} aria-controls={'case-' + i}>
                <span className="kicker">0{i + 1}</span>
                {entry.title}
                <ArrowRight />
              </button>
            ))}
          </div>
        </div>
        <details className="scope">
          <summary>
            My work across MRO360 <Plus />
          </summary>
          <div>
            {modules.map(([title, description, products]) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
                <ul className="product-links">
                  {products.map(([name, url]) => (
                    <li key={name}>
                      <a href={url} target="_blank" rel="noopener">
                        {name} <ArrowUpRight size={16} />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <a href="https://www.verdantis.com/" target="_blank" rel="noopener">
            Visit Verdantis <ArrowUpRight size={16} />
          </a>
        </details>
      </div>
    </section>
  )
}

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
        <div className="bench">
          <article data-rise>
            <SheetSample />
            <div className="project-title">
              <h3>Excel Lite</h3>
              <span>57,000+ installs</span>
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
            At Verdantis, that’s taken me into plants to sit with the people who plan repairs and buy parts.
            I turn what I learn into prototypes, work with engineering and data science to build them, and
            test them with the teams who’ll use them.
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
