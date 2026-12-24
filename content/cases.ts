// The figures describe different measures. Keep the qualifier and number together.
export const cases = [
  {
    title: 'Inventory decisions',
    company: 'Verdantis',
    question: 'Before we buy a part, do we already own it?',
    summary:
      'I designed AI agents to check stock across 42 plants. They recommend moving spare parts between sites and flag open orders that buyers could cancel.',
    value: '$4–5M',
    measure: 'in potential inventory savings identified',
    tension:
      'One plant can have a part sitting unused while another has a purchase order open for it. Each decision looks reasonable if you only see one warehouse.',
    decision:
      'I designed the agents around the buyer’s next decision. They look for stock that could cover a shortage, identify the order it could replace and recommend changes to reorder points.',
    evidence:
      'Across 42 plants, the agents identified $4–5M in potential inventory savings. The buyer still has to confirm whether a transfer or cancellation makes sense.',
    flow: ['Check surplus stock', 'Match another site’s need', 'Review the open order'],
    tags: 'Inventory optimisation · AI agents · Procurement',
  },
  {
    title: 'Maintenance planning',
    company: 'Verdantis',
    question: 'A technician calls in sick. Which jobs can still go ahead?',
    summary:
      'I built planning and scheduling workflows for MRO360. Seven agents help planners coordinate work orders, technicians and spare parts when priorities change.',
    value: '7',
    measure: 'AI agents working together on maintenance',
    tension:
      'A single crew change can make several work orders impossible to finish on time. An urgent repair adds another constraint. The team has to check people, parts and timing again.',
    decision:
      'I worked on how a job moves from fault diagnosis to planning, scheduling and parts procurement. A scheduling agent revises the plan when a technician is absent or an emergency takes priority.',
    evidence:
      'Seven agents work together to give planners a revised schedule and the parts needed for each job. Technicians can use the field app to report faults with photos.',
    flow: ['Identify the fault', 'Check people and parts', 'Revise the schedule'],
    tags: 'MRO360 · Scheduling · Field operations',
  },
  {
    title: 'Demand forecasting',
    company: 'Verdantis',
    question: 'Which spare parts will the plant need next?',
    summary:
      'Some parts wear out predictably. Others sit idle for months. I designed a system that chooses a forecasting model for each part based on how often the plant uses it.',
    value: '89%',
    measure: 'overall forecast accuracy for spare parts',
    tension:
      'A part that moves every week and a spare that only moves when a machine fails can have the same annual demand. Their monthly histories look very different.',
    decision:
      'I designed the logic that uses a part’s consumption history to choose a forecasting model. The options included TimesFM, Timestral, Random Forest and XGBoost.',
    evidence:
      'Overall accuracy reached 89% across the forecasts. Planners can use those estimates when they decide how much inventory to keep.',
    flow: ['Read usage history', 'Choose a model', 'Forecast demand'],
    tags: 'Time series · Model selection · Stock planning',
  },
  {
    title: 'Asset data',
    company: 'Verdantis',
    question: 'Where does each piece of equipment belong?',
    summary:
      'I worked on a platform that reconciles old equipment records with piping diagrams and maps each asset to its place in SAP S/4HANA.',
    value: '95%',
    measure: 'accuracy mapping assets to their locations',
    tension:
      'For an oil and gas team moving to SAP, a clean list of equipment still leaves an important question. Which unit or system does each asset belong to?',
    decision:
      'I helped design how the platform reads legacy records and piping and instrumentation diagrams, cleans the entries and reconstructs the equipment hierarchy.',
    evidence:
      'The platform mapped assets to their functional locations with 95% accuracy, giving the team a structured starting point for migration.',
    flow: ['Read records and diagrams', 'Reconcile equipment', 'Map locations in SAP'],
    tags: 'Document AI · Asset management · SAP S/4HANA',
  },
  {
    title: 'Vendor onboarding',
    company: 'Verdantis',
    question: 'Why should one new record take most of an hour?',
    summary:
      'I took an AI workflow for customer and vendor records from prototype through testing with SAP users. A task that took 40–50 minutes came down to five.',
    value: '5 min',
    measure: 'to onboard a customer or vendor record',
    tension:
      'Creating each master record in SAP took 40 to 50 minutes. Every new customer or vendor added another round of manual entry and review.',
    decision:
      'I worked through the process with users, wrote the requirements and led the design of the SAP workflow. I took the prototype into user acceptance testing so the team could check it against their actual work.',
    evidence:
      'Onboarding time fell to five minutes per record, saving roughly 35 to 45 minutes each time the team creates one.',
    flow: ['Collect record details', 'Prepare the SAP entry', 'Check the result'],
    tags: 'Master data · Workflow design · User testing',
  },
  {
    title: 'Multilingual voice AI',
    company: 'MacroCosmos Creations',
    question: 'Can callers use the language they know best?',
    summary:
      'At MacroCosmos, I shipped a voice agent that handles conversations in eight Indian languages. I worked on real-time speech and controls to keep responses within scope.',
    value: '12K+',
    measure: 'calls handled each month',
    tension:
      'A caller expects a conversation to keep moving while the system listens, interprets the question and prepares a spoken reply. That has to work across languages.',
    decision:
      'I connected speech recognition and voice generation using Deepgram, ElevenLabs, LiveKit and WebRTC. I worked on guardrails that limit what the agent can answer.',
    evidence: 'The voice agent handled more than 12,000 calls per month across eight Indian languages.',
    flow: ['Listen to the caller', 'Check the response', 'Speak the reply'],
    tags: 'Conversational AI · LiveKit · WebRTC',
  },
  {
    title: 'Satellite intelligence',
    company: 'MacroCosmos Creations',
    question: 'What changed inside this boundary?',
    summary:
      'I helped build satellite analytics products from scratch. I worked on location boundaries and the system that delivers alerts when something changes.',
    value: '~300K',
    measure: 'notifications per day through the event system',
    tension:
      'Satellite coverage can span an enormous area. A customer may only care about a change inside one small boundary.',
    decision:
      'I built geofencing and event-driven notifications to connect events with the areas customers follow. I also worked on sign-in and payments as we built the product around that service.',
    evidence:
      'The notification system handled about 300,000 messages a day. The work took me from backend engineering into building satellite products for both businesses and consumers.',
    flow: ['Set the boundary', 'Match incoming events', 'Notify the customer'],
    tags: 'Geofencing · Satellite analytics · Event processing',
  },
] as const

export const disciplines = [
  ['Product', 'I turn customer interviews into decisions about what to build.'],
  ['Engineering', 'I build prototypes and connect them to live systems.'],
  ['AI', 'I design agents, test their answers and measure what changes.'],
  ['Design', 'I make it clear what AI suggests and what people control.'],
  ['Strategy', 'I start with the cost of a problem and decide what’s worth solving.'],
] as const

export const modules = [
  [
    'Find the right part',
    'I worked on search and risk scoring so a maintenance team can find an equivalent part and judge which repairs need attention first.',
    [
      ['Spare Part Search', 'https://www.verdantis.com/mro360/spare-part-search/'],
      ['Equipment Criticality', 'https://www.verdantis.com/mro360/equipment-criticality-analysis/'],
      ['Spare Part Criticality', 'https://www.verdantis.com/mro360/spare-parts-criticality-analysis/'],
    ],
  ],
  [
    'Decide what to stock',
    'I helped planners weigh the cost of holding a spare against the risk of a stockout, using demand history and early signs of obsolescence.',
    [
      ['Obsolete Check', 'https://www.verdantis.com/mro360/parts-obsolescence-management-software/'],
      ['Stock Velocity', 'https://www.verdantis.com/mro360/slow-moving-inventory-analysis/'],
      ['Demand Forecasting', 'https://www.verdantis.com/mro360/spare-parts-demand-forecasting/'],
      ['Reorder Point Review', 'https://www.verdantis.com/mro360/reorder-point-optimization/'],
    ],
  ],
  [
    'Get the job ready',
    'I connected scheduling with vendor information and transfers between plants. A planner can check where a part will come from before assigning a crew.',
    [
      [
        'Work Order Planner & Scheduler',
        'https://www.verdantis.com/mro360/maintenance-planning-scheduling-software/',
      ],
      [
        'Work Orders Planner and Vendor Intelligence',
        'https://www.verdantis.com/mro360/work-order-parts-planning/',
      ],
      ['Inter-Plant Transfer', 'https://www.verdantis.com/mro360/inter-plant-inventory-transfer/'],
    ],
  ],
] as const
