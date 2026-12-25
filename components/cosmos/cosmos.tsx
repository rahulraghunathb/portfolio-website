import { Fragment, type CSSProperties } from 'react'
import Image from 'next/image'
import { ArrowUpRight } from 'lucide-react'
import { capabilities, opening, pins, questions, skills, tracks, type Beat } from '@/content/skills'
import { CERTIFICATIONS, EDUCATION } from '@/content/site'
import { CosmosMount } from './mount'
import './cosmos.css'

const css = (values: Record<string, string | number>) => values as CSSProperties

/* Each word arrives a moment after the one before it. */
function Words({ text }: { text: string }) {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span style={css({ '--i': i })}>{word}</span>
    </Fragment>
  ))
}

function Said({ beat }: { beat: Beat }) {
  return (
    <div className="beat" data-beat={beat.scene}>
      <p className="beat-text">{beat.text}</p>
      {beat.scene === 'solids' && (
        <ul className="heard">
          {questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ul>
      )}
      {beat.agents && (
        <ul className="crew">
          {beat.agents.map((agent, i) => (
            <li key={agent.name} style={css({ '--i': i })}>
              <strong>{agent.name}</strong> <span>{agent.does}</span>
            </li>
          ))}
        </ul>
      )}
      {beat.proof && (
        <p className="proof">
          <strong data-count={beat.proof.count}>{beat.proof.value}</strong> <span>{beat.proof.label}</span>
        </p>
      )}
      {beat.scene === 'skyline' && (
        <Image
          className="flat-picture"
          src="/cosmos/github-2025.png"
          alt="GitHub contribution chart for 2025, with 782 contributions"
          width={965}
          height={295}
        />
      )}
      {beat.link && (
        <a className="out" href={beat.link.href} target="_blank" rel="noreferrer">
          {beat.link.label} <ArrowUpRight aria-hidden="true" />
        </a>
      )}
    </div>
  )
}

function Skills() {
  return (
    <section id="skills" className="skills" aria-labelledby="skills-heading" tabIndex={-1}>
      <div className="skill-stage">
        <div className="skill-words">
          <div className="skill skill-opening on" data-show="galaxy">
            <span className="kicker">{opening.kicker}</span>
            <h2 id="skills-heading">
              <Words text={opening.title} />
            </h2>
            <p className="beat-text">{opening.text}</p>
            <dl className="capabilities">
              {capabilities.map((entry, i) => (
                <div key={entry.name} style={css({ '--i': i })}>
                  <dt>{entry.name}</dt>
                  <dd>{entry.does}</dd>
                </div>
              ))}
            </dl>
          </div>
          {skills.map((skill) => (
            <div className="skill" key={skill.id} data-for={skill.id} data-show={skill.beats.map((b) => b.scene).join(' ')}>
              <h3>
                <Words text={skill.name} />
              </h3>
              <div className="beats">
                {skill.beats.map((beat) => (
                  <Said key={beat.scene} beat={beat} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="skill-tabs" role="navigation" aria-label="My skills">
          {skills.map((skill) => (
            <a key={skill.id} href={'#' + skill.id}>
              <span>{skill.name}</span>
              <i />
            </a>
          ))}
        </div>
        <span className="turn-hint" aria-hidden="true">
          Drag to turn
        </span>
      </div>
      {tracks.map((track) => (
        <div key={track.scene} id={track.id} className="track" data-scene={track.scene} style={css({ '--long': track.long })} />
      ))}
    </section>
  )
}

function Education() {
  return (
    <section id="education" className="education" data-scene="emblem" aria-labelledby="education-heading" tabIndex={-1}>
      <div className="education-words">
        <span className="kicker" data-rise>
          Education
        </span>
        <div className="education-title" data-rise>
          <Image src={EDUCATION.logo} alt="" width={96} height={96} />
          <h2 id="education-heading">{EDUCATION.school}</h2>
        </div>
        <p className="beat-text" data-rise>
          {EDUCATION.degree}
          <span>{EDUCATION.years}</span>
        </p>
        <div className="courses" data-rise>
          <h3>Courses since then</h3>
          <ul>
            {CERTIFICATIONS.map((course) => (
              <li key={course.href}>
                <a href={course.href} target="_blank" rel="noreferrer">
                  <span>{course.name}</span>
                  <small>{course.by}</small>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* Skills and education share one canvas of dust. The view stays on the screen
   while the words and the rest of the page move over it. */
export function Cosmos() {
  return (
    <div className="cosmos">
      <div className="cosmos-view" aria-hidden="true">
        <div className="pins">
          {Object.entries(pins).map(([scene, labels]) =>
            labels.map((label) => (
              <div className={label === 'One roadmap' ? 'pin main' : 'pin'} data-scene={scene} key={scene + label}>
                <span>{label}</span>
              </div>
            )),
          )}
        </div>
      </div>
      <Skills />
      <Education />
      <CosmosMount />
    </div>
  )
}
