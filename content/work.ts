/* What he worked on at each company, in the order of the page.
   Every value in `proof` is his own result, from the résumé. The KPIs name what each product
   is there to move. They carry no figure, because he has not given one. */
export type Kpi = [direction: 'up' | 'down', name: string]
export type Area = {
  /** Also the name of the moving picture in demos.tsx and of its script in agents.js. */
  id: string
  size: 'wide' | 'half' | 'strip'
  label: string
  title: string
  text: string
  proof?: { value: string; label: string }[]
  kpis: Kpi[]
  covers?: string[]
  links?: [name: string, href: string][]
}

const MRO = 'https://www.verdantis.com/mro360/'

export const AREAS: Record<string, Area[]> = {
  Verdantis: [
    {
      id: 'mdm',
      size: 'wide',
      label: 'Customer and vendor master data',
      title: 'One trusted record for every customer and vendor',
      text: 'Duplicates cause double payments, slow orders and failed audits. Here AI finds them, reads the compliance documents and fills in what’s missing. Survivorship rules build the golden record, and a data steward approves it.',
      proof: [{ value: '5 min', label: 'to onboard a record, down from 40–50 and tested with SAP users' }],
      kpis: [['down', 'Turnaround time'], ['down', 'Duplicate records'], ['up', 'Audit readiness']],
      covers: ['AI deduplication', 'Document extraction', 'Data standardisation', 'Enrichment', 'Survivorship', 'Governance'],
    },
    {
      id: 'plan',
      size: 'wide',
      label: 'Work orders, planning and scheduling',
      title: 'The riskiest job gets done first',
      text: 'Agents score each work order by severity, occurrence and detection, and weigh in how critical the asset is. Then they match it with a crew and the parts. When a technician calls in sick, they redo the plan and the planner approves it.',
      proof: [{ value: '7', label: 'AI agents working together, from the fault to the finished job' }],
      kpis: [['down', 'Unplanned downtime'], ['down', 'Work order cycle time'], ['up', 'Schedule compliance']],
      covers: ['Risk priority number', 'Asset criticality', 'MTBF and MTTR', 'Backlog', 'Crew and parts matching'],
      links: [
        ['Planner & Scheduler', MRO + 'maintenance-planning-scheduling-software/'],
        ['Equipment Criticality', MRO + 'equipment-criticality-analysis/'],
      ],
    },
    {
      id: 'stock',
      size: 'wide',
      label: 'Inventory optimisation',
      title: 'Capital comes off the shelf',
      text: 'Plants often buy parts that another site already owns. The agents look across all of them, forecast demand part by part and reset the reorder points. They suggest a transfer before a purchase.',
      proof: [
        { value: '$4–5M', label: 'in potential savings identified across 42 plants' },
        { value: '89%', label: 'overall forecast accuracy for spare parts' },
      ],
      kpis: [['up', 'Capital freed'], ['down', 'Stock-outs'], ['down', 'Emergency purchases']],
      links: [
        ['Demand Forecasting', MRO + 'spare-parts-demand-forecasting/'],
        ['Reorder Point Review', MRO + 'reorder-point-optimization/'],
        ['Inter-Plant Transfer', MRO + 'inter-plant-inventory-transfer/'],
        ['Obsolete Check', MRO + 'parts-obsolescence-management-software/'],
      ],
    },
    {
      id: 'quotes',
      size: 'half',
      label: 'Supplier quotation comparison',
      title: 'Compare quotes on more than price',
      text: 'The agent reads every quote and lines up price, lead time, payment terms and past delivery. The buyer sees why one supplier wins.',
      kpis: [['down', 'Procurement cycle time'], ['down', 'Landed cost'], ['up', 'On-time delivery']],
      links: [['Vendor Intelligence', MRO + 'work-order-parts-planning/']],
    },
    {
      id: 'memory',
      size: 'half',
      label: 'Super memory hub',
      title: 'The plant remembers what fixed it',
      text: 'What a repair teaches usually leaves with the technician. The hub turns maintenance history into findings, enriches the asset data and answers when the same fault comes back.',
      kpis: [['down', 'Repeat failures'], ['down', 'Mean time to repair'], ['up', 'Data completeness']],
    },
    {
      id: 'repair',
      size: 'half',
      label: 'Voice agent and live repair analysis',
      title: 'Help that talks, so hands stay on the job',
      text: 'Technicians speak to the app and it speaks back. An omni model follows the repair through the camera, points out what looks wrong and logs the finding.',
      kpis: [['up', 'Wrench time'], ['up', 'First-time fix rate'], ['down', 'Time spent on reports']],
    },
    {
      id: 'asset',
      size: 'half',
      label: 'Asset data for SAP S/4HANA',
      title: 'Old equipment records, ready to migrate',
      text: 'The platform reads legacy lists and piping diagrams, then places each asset where it belongs in SAP.',
      proof: [{ value: '95%', label: 'accuracy mapping assets to their locations' }],
      kpis: [['down', 'Time to value'], ['down', 'Migration rework']],
    },
    {
      id: 'client',
      size: 'strip',
      label: 'Client work',
      title: 'With the client from the first call to go-live',
      text: 'I gather requirements directly from client teams in the US, the Middle East and Europe. I show a demo early, train the people who’ll use it, and check the number we agreed to move.',
      kpis: [['down', 'Time to value'], ['up', 'User adoption'], ['down', 'Change requests after launch']],
    },
  ],
  'MacroCosmos Creations': [
    {
      id: 'field',
      size: 'wide',
      label: 'Satellite imagery, ML and deep learning',
      title: 'See the whole supply area without driving to it',
      text: 'Agri-processing companies need to know what is growing, where, and how it’s doing. I built machine learning and deep learning pipelines on satellite images. Splitting each image into tiles and running them in parallel made the difference.',
      proof: [{ value: 'Minutes to seconds', label: 'to process satellite jobs' }],
      kpis: [['down', 'Turnaround time'], ['up', 'Supply visibility'], ['down', 'Field visits']],
      covers: ['Geofencing', 'Crop health', 'Change detection', 'Parallel processing'],
    },
    {
      id: 'call',
      size: 'half',
      label: 'Conversational voice agent',
      title: 'Every caller heard in their own language',
      text: 'A real-time voice agent with guardrails that keep it on topic. It hands the call to a person when the caller sounds upset.',
      proof: [{ value: '12K+', label: 'calls a month in 8 Indian languages' }],
      kpis: [['down', 'Response time'], ['up', 'Calls answered']],
    },
    {
      id: 'alerts',
      size: 'half',
      label: 'WhatsApp template automation',
      title: 'One template, the right alert for each field',
      text: 'Weather, crop and price alerts go out from approved WhatsApp templates. The system fills in the name, field and language.',
      proof: [{ value: '~300K', label: 'notifications a day through the event system' }],
      kpis: [['down', 'Time to alert'], ['up', 'Reach']],
    },
    {
      id: 'rag',
      size: 'half',
      label: 'RAG-based AI assistant',
      title: 'Answers that show their source',
      text: 'Field teams ask a question in plain words. The assistant searches the company’s own documents and cites the passage it used.',
      kpis: [['down', 'Time to answer'], ['down', 'Support load']],
    },
    {
      id: 'carbon',
      size: 'half',
      label: 'Carbon credit marketplace',
      title: 'Turn better farming into revenue',
      text: 'Projects list their verified credits, and companies find and buy them in the same place.',
      kpis: [['up', 'New revenue'], ['down', 'Time to sale']],
    },
    {
      id: 'platform',
      size: 'strip',
      label: 'Architecture, DevOps and AWS',
      title: 'Built to keep up with the season',
      text: 'I built the distributed, event-driven platform behind these products. Queues absorb the peaks, workers scale out, and one slow job doesn’t hold up the rest.',
      kpis: [['down', 'Processing time'], ['up', 'Uptime'], ['down', 'Cost to serve']],
    },
  ],
}
