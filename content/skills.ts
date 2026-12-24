/* The four skills, in the order in which the dust shows them.
   Every figure also appears in cases.ts or in the résumé, with the same qualifier. */
import { cases } from './cases'

export type Beat = {
  /** The dust form these words belong to. */
  scene: string
  text: string
  proof?: { value: string; label: string; count?: number }
  link?: { href: string; label: string }
}
export type Skill = { id: string; name: string; beats: Beat[] }

export const opening = {
  kicker: 'Skills',
  title: 'How I work',
  text: 'Four things I bring to a team.',
}

/* The first five cases, all from Verdantis. */
export const questions = cases.slice(0, 5).map((entry) => entry.question)

export const skills: Skill[] = [
  {
    id: 'first-principles',
    name: 'First-principles thinking',
    beats: [
      {
        scene: 'brain',
        text: 'I take a problem apart until only the facts are left, then build up from there.',
      },
      {
        scene: 'solids',
        text: 'Then I ask the one question the product has to answer. Each of these became a project at Verdantis.',
        proof: { value: '$4–5M', label: 'in potential inventory savings identified across 42 plants' },
      },
    ],
  },
  {
    id: 'stakeholders',
    name: 'Stakeholder management',
    beats: [
      {
        scene: 'council',
        text: 'I visit the plant, run the demo, listen to the feedback, and turn it into one roadmap.',
        proof: {
          value: '5 min',
          label: 'to onboard a customer or vendor record, down from 40–50 and tested with SAP users',
        },
      },
    ],
  },
  {
    id: 'building',
    name: 'Building',
    beats: [
      {
        scene: 'desk',
        text: 'Backend intern, founding engineer, lead engineer, then product. I still build.',
        proof: { value: '57K+', label: 'installs of Excel Lite, my VS Code extension' },
      },
      {
        scene: 'skyline',
        text: 'Each tower is one day of 2025.',
        proof: { value: '782', label: 'contributions on GitHub that year', count: 782 },
        link: { href: 'https://github.com/rahulraghunathb', label: 'See my GitHub' },
      },
    ],
  },
  {
    id: 'strategizing',
    name: 'Strategizing',
    beats: [
      {
        scene: 'chess',
        text: 'I start with the cost of a problem and decide what’s worth solving. Then I plan the moves. This one is mate in three.',
        proof: { value: '0 to 1', label: 'on satellite analytics, for enterprises and for consumers' },
      },
    ],
  },
]

/* Which form follows which, and how far the visitor scrolls through each, in screen heights.
   The last one keeps half a screen for the words to leave. */
export const tracks: { scene: string; long: number; id?: string }[] = [
  { scene: 'galaxy', long: 0.95 },
  { scene: 'brain', long: 0.75, id: 'first-principles' },
  { scene: 'solids', long: 1.05 },
  { scene: 'council', long: 1.15, id: 'stakeholders' },
  { scene: 'desk', long: 1.55, id: 'building' },
  { scene: 'skyline', long: 0.8 },
  { scene: 'chess', long: 1.5, id: 'strategizing' },
]

/* Labels that are pinned to points of a form, in the order in which scenes.js lists the points. */
export const pins: Record<string, string[]> = {
  solids: questions,
  council: ['Plant teams', 'Customers', 'Data Science', 'Sales', 'Engineering', 'Research', 'One roadmap'],
  desk: ['github.com/rahulraghunathb'],
  skyline: ['Jan', 'Dec'],
  chess: ['Nf3', 'Ng5', 'Nf7, mate'],
}
