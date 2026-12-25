/* The four skills, in the order in which the dust shows them.
   Every figure also appears in work.ts or in the résumé, with the same qualifier. */

export type Beat = {
  /** The dust form these words belong to. */
  scene: string
  text: string
  proof?: { value: string; label: string; count?: number }
  /** The AI agents he works with, and what each one hands back. */
  agents?: { name: string; does: string }[]
  link?: { href: string; label: string }
}
export type Skill = { id: string; name: string; beats: Beat[] }

export const opening = {
  kicker: 'What I’m good at',
  title: 'From the first client call to the result',
  text: 'I find the costly step in an ERP process, design the AI that shortens it, and stay until the users trust it.',
}

/* What he can be hired for, shown in the opening of this part. */
export const capabilities: { name: string; does: string }[] = [
  { name: 'ERP AI automation', does: 'SAP S/4HANA and ECC, master data, work orders, inventory, procurement' },
  { name: 'AI consulting', does: 'Discovery, requirements, solution design, demos, user training' },
  { name: 'Product', does: 'PRDs, roadmaps, prototypes, evals, user acceptance testing' },
  { name: 'Strategy', does: 'Business cases, prioritisation, KPI design, 0\u00a0to\u00a01' },
]

/* The first question behind five of the Verdantis products. */
export const questions = [
  'Before we buy a part, do we already own it?',
  'A technician calls in sick. Which jobs can still go ahead?',
  'Which spare parts will the plant need next?',
  'Where does each piece of equipment belong?',
  'Why should one new record take most of an hour?',
]

export const skills: Skill[] = [
  {
    id: 'first-principles',
    name: 'First-principles thinking',
    beats: [
      {
        scene: 'brain',
        text: 'I take a problem apart until only the facts are left. What does it cost, who feels it, and which number should move?',
      },
      {
        scene: 'solids',
        text: 'Then I ask the one question the product has to answer. Each of these became a product at Verdantis.',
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
        text: 'I run requirement sessions with client teams in the US, the Middle East and Europe. I demo early, train the users, and turn what they tell me into one roadmap.',
        proof: {
          value: '5 min',
          label: 'to onboard a customer or vendor record, down from 40–50 and tested with SAP users',
        },
      },
    ],
  },
  {
    id: 'building',
    name: 'Building with AI agents',
    beats: [
      {
        scene: 'desk',
        text: 'I run a small team of AI agents in Claude Code and Codex. I set the goal, they do the legwork, and I make the calls.',
        agents: [
          { name: 'Product research', does: 'Finds what users and rivals do' },
          { name: 'PRD', does: 'Turns findings into a spec' },
          { name: 'Prototype', does: 'Builds a version you can click' },
          { name: 'UI/UX audit', does: 'Tests each screen, lists the gaps' },
          { name: 'Meeting notes', does: 'Pulls out decisions and owners' },
          { name: 'Jira', does: 'Writes and updates the tickets' },
        ],
      },
      {
        scene: 'skyline',
        text: 'Backend intern, founding engineer, lead engineer, then product. I still ship code. Each tower is one day of 2025.',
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
  { scene: 'galaxy', long: 1.6 },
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
  council: ['US clients', 'Middle East clients', 'Data Science', 'Europe clients', 'Engineering', 'Plant teams', 'One roadmap'],
  desk: ['claude code + codex'],
  skyline: ['Jan', 'Dec'],
  chess: ['Nf3', 'Ng5', 'Nf7, mate'],
}
