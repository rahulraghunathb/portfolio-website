/* Small moving pictures of the products. All names and figures in them are made up,
   and every window says so. agents.js moves the cursors and sets the classes. */
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowRight, Check, FileText, Phone, Sparkles, UserRound } from 'lucide-react'

const css = (values: Record<string, string | number>) => values as CSSProperties
const BLUE = '#3f7bff',
  ORANGE = '#f0691f',
  GREEN = '#12a579',
  VIOLET = '#8a5cf6',
  RED = '#e4475f'

function Agent({ id, name, tint }: { id: string; name: string; tint: string }) {
  return (
    <span className="agent" data-agent={id} style={css({ '--tint': tint })}>
      <i />
      <svg viewBox="0 0 22 24" aria-hidden="true">
        <path d="M2 2 8 21.5 12.3 13.4 21 11Z" />
      </svg>
      <b>{name}</b>
    </span>
  )
}
function Win({ title, children, note = 'Sample data' }: { title: string; children: ReactNode; note?: string }) {
  return (
    <div className="win">
      <div className="win-head">
        <span>{title}</span>
        <small>{note}</small>
      </div>
      <div className="win-body">{children}</div>
    </div>
  )
}
/* Text that arrives word by word when `.on` is set. */
function Typed({ text, className = '' }: { text: string; className?: string }) {
  return (
    <p className={'typed ' + className}>
      {text.split(' ').map((word, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span style={css({ '--i': i })}>{word}</span>
        </Fragment>
      ))}
    </p>
  )
}
function Wave({ bars = 22 }: { bars?: number }) {
  return (
    <div className="wave">
      {Array.from({ length: bars }, (_, i) => (
        <i key={i} style={css({ '--i': i, '--h': Math.round(28 + 70 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.47))) })} />
      ))}
    </div>
  )
}

function Mdm() {
  return (
    <>
      <Win title="New vendor request">
        <div className="mdm">
          <div className="mdm-in">
            <h4>Possible duplicates</h4>
            <ul>
              {[
                ['Northwind Bearings Ltd', 'SAP ECC', '98%'],
                ['NORTHWIND BRG. LIMITED', 'Old vendor list', '94%'],
                ['Northwind Bearing', 'Supplier form', '91%'],
              ].map(([name, from, match]) => (
                <li className="src" key={name}>
                  <Check />
                  <span>
                    {name}
                    <small>{from}</small>
                  </span>
                  <em>{match} match</em>
                </li>
              ))}
            </ul>
            <div className="paperwork">
              <FileText />
              <span>
                Tax certificate.pdf <small>Reading 2 pages</small>
              </span>
            </div>
            <span className="press merge">Merge into one</span>
          </div>
          <div className="golden">
            <h4>
              Golden record <Sparkles />
            </h4>
            {[
              ['Legal name', 'Northwind Bearings Ltd', 'from SAP'],
              ['Tax ID', '84-•••••37', 'from PDF'],
              ['Address', '1200 Dock Road, Houston', 'standardised'],
              ['Industry', 'Rotating equipment', 'enriched'],
              ['Terms', 'Net 45', 'newest wins'],
            ].map(([field, value, source]) => (
              <div className="fact" key={field}>
                <span>{field}</span>
                <b>{value}</b>
                <small>{source}</small>
              </div>
            ))}
            <span className="press approve">
              <Check /> <span>Approve</span>
            </span>
          </div>
        </div>
      </Win>
      <Agent id="dedupe" name="Dedupe agent" tint={BLUE} />
      <Agent id="document" name="Document agent" tint={ORANGE} />
      <Agent id="steward" name="Data steward" tint={GREEN} />
    </>
  )
}

const JOBS = [
  { name: 'Grease conveyor bearing', s: 4, o: 5, d: 3, to: 3 },
  { name: 'Inspect boiler valve', s: 9, o: 4, d: 6, to: 0 },
  { name: 'Check motor alignment', s: 5, o: 4, d: 4, to: -0 },
  { name: 'Replace pump seal', s: 8, o: 6, d: 5, to: -3 },
]
function Plan() {
  return (
    <>
      <Win title="This week’s work orders">
        <div className="plan">
          <div className="jobs">
            <h4>
              Risk score <small>severity × occurrence × detection</small>
            </h4>
            <div className="job-list">
              {JOBS.map((job) => {
                const score = job.s * job.o * job.d
                return (
                  <div className="job" key={job.name} style={css({ '--to': job.to, '--score': score / 240 })}>
                    <span>{job.name}</span>
                    <small>
                      {job.s} × {job.o} × {job.d}
                    </small>
                    <b className={score > 200 ? 'high' : ''}>{score}</b>
                    <i />
                  </div>
                )
              })}
            </div>
            <span className="press rank">Rank by risk</span>
          </div>
          <div className="week">
            <div className="days">
              {['Mon', 'Tue', 'Wed', 'Thu'].map((day) => (
                <small key={day}>{day}</small>
              ))}
            </div>
            {['Crew A', 'Crew B', 'Crew C'].map((crew) => (
              <div className="lane" key={crew}>
                <small>{crew}</small>
              </div>
            ))}
            <span className="slot s1" style={css({ '--c': RED })}>
              Pump seal
            </span>
            <span className="slot s2" style={css({ '--c': ORANGE })}>
              Boiler valve
            </span>
            <span className="slot s3" style={css({ '--c': BLUE })}>
              Motor
            </span>
            <span className="slot s4" style={css({ '--c': BLUE })}>
              Conveyor
            </span>
            <span className="absent">Crew B called in sick</span>
          </div>
          <p className="outcome">
            <Check /> Plan revised. Both high-risk jobs still finish by Tuesday.
          </p>
        </div>
      </Win>
      <Agent id="risk" name="Risk agent" tint={RED} />
      <Agent id="schedule" name="Scheduling agent" tint={VIOLET} />
      <Agent id="planner" name="Planner" tint={GREEN} />
    </>
  )
}

function Stock() {
  return (
    <>
      <Win title="Bearing 6205, Plant 7">
        <div className="stock">
          <div className="chart">
            <svg viewBox="0 0 520 250" role="img" aria-label="Sample chart: stock falls towards a reorder point, which the agent lowers">
              {[30, 85, 140, 195].map((y) => (
                <path key={y} className="rule" d={`M0 ${y}H520`} />
              ))}
              <path className="spare" d="M0 60 L70 84 70 40 150 76 150 34 240 78 240 40 310 70 L310 250 0 250Z" />
              <path className="past" pathLength="1" d="M0 60 L70 84 70 40 150 76 150 34 240 78 240 40 310 70" />
              <path className="next" pathLength="1" d="M310 70 C350 96 370 118 400 140 S470 176 520 190" />
              <path className="today" d="M310 12V238" />
              <text x="318" y="24">Today</text>
              <g className="reorder">
                <path d="M0 108H520" />
                <rect x="6" y="94" width="112" height="28" rx="14" />
                <text x="20" y="113">Reorder point</text>
              </g>
              <text className="tag-next" x="420" y="132">Forecast</text>
            </svg>
          </div>
          <div className="freed">
            <small>Capital freed</small>
            <strong data-to="18400">$0</strong>
          </div>
          <ul className="choices">
            <li className="buy">
              <span>Buy 6 new</span> <small>3 weeks</small>
            </li>
            <li className="move">
              <span>Move 6 from Plant 14</span> <small>2 days</small>
              <Check />
            </li>
          </ul>
        </div>
      </Win>
      <Agent id="forecast" name="Forecast agent" tint={ORANGE} />
      <Agent id="stock" name="Inventory agent" tint={BLUE} />
    </>
  )
}

function Quotes() {
  return (
    <>
      <Win title="Quotes for a gearbox">
        <div className="quotes" role="presentation">
          <div className="quote head">
            <span>Supplier</span>
            <span>Price</span>
            <span>Lead time</span>
            <span>On time</span>
            <span>Score</span>
          </div>
          {[
            ['Supplier A', '$9,200', '7 weeks', '71%', 58],
            ['Supplier B', '$9,850', '2 weeks', '96%', 91],
            ['Supplier C', '$10,400', '3 weeks', '88%', 74],
          ].map(([name, price, lead, rate, score]) => (
            <div className="quote" key={name}>
              <span>{name}</span>
              <span>{price}</span>
              <span>{lead}</span>
              <span>{rate}</span>
              <span className="score" style={css({ '--score': Number(score) / 100 })}>
                <i />
                <b>{score}</b>
              </span>
            </div>
          ))}
          <Typed className="why" text="B costs 7% more than A and arrives 5 weeks sooner." />
          <span className="press choose">Send to the buyer</span>
        </div>
      </Win>
      <Agent id="sourcing" name="Sourcing agent" tint={ORANGE} />
    </>
  )
}

const HUB = [
  ['Work orders', 70, 48],
  ['Failure notes', 58, 168],
  ['Manuals', 260, 24],
  ['Parts used', 452, 52],
  ['Inspections', 462, 168],
] as const
function Memory() {
  return (
    <>
      <Win title="Memory hub">
        <div className="memory">
          <svg viewBox="0 0 520 215" aria-hidden="true">
            {HUB.map(([name, x, y], i) => (
              <g key={name} className="link" style={css({ '--i': i })}>
                <path pathLength="1" d={`M${x} ${y} Q${(x + 260) / 2} ${y} 260 112`} />
                <circle r="4" style={css({ offsetPath: `path("M${x} ${y} Q${(x + 260) / 2} ${y} 260 112")` })} />
                <rect x={x - 56} y={y - 16} width="112" height="32" rx="16" />
                <text x={x} y={y + 5}>{name}</text>
              </g>
            ))}
            <g className="core">
              <circle cx="260" cy="112" r="44" />
              <circle cx="260" cy="112" r="31" />
              <text x="260" y="117">Memory</text>
            </g>
          </svg>
          <Typed className="ask" text="Pump 204 is vibrating again. What fixed it last time?" />
          <Typed className="reply" text="In March, a new seal and bearing together. The seal alone lasted 19 days." />
        </div>
      </Win>
      <Agent id="memory" name="Memory agent" tint={VIOLET} />
    </>
  )
}

function Repair() {
  return (
    <>
      <Win title="Field app, hands-free">
        <div className="repair">
          <div className="camera">
            <svg viewBox="0 0 300 250" aria-hidden="true">
              <g className="metal">
                <path d="M20 208H280M44 208V186H256V208" />
                <rect x="38" y="92" width="96" height="94" rx="10" />
                {[104, 118, 132, 146, 160, 174].map((y) => (
                  <path key={y} d={`M50 ${y}H122`} />
                ))}
                <rect x="134" y="122" width="22" height="34" rx="3" />
                <g className="shaft">
                  <rect x="156" y="131" width="26" height="16" rx="3" />
                  <path d="M162 131V147M169 131V147M176 131V147" />
                </g>
                <circle cx="222" cy="139" r="42" />
                <circle cx="222" cy="139" r="16" />
                <path d="M208 98V58H238V100" />
              </g>
              <g className="found f1">
                <rect x="148" y="116" width="42" height="46" rx="5" />
                <text x="118" y="106">Coupling worn</text>
              </g>
              <g className="found f2">
                <rect x="196" y="52" width="54" height="34" rx="5" />
                <text x="182" y="42">Flange dry, no leak</text>
              </g>
            </svg>
            <span className="live">Live</span>
          </div>
          <div className="talk">
            <Typed className="person" text="Both my hands are on the pump. What’s next?" />
            <Typed className="machine" text="Lock out the power, then take off the guard." />
            <Typed className="machine second" text="The coupling looks worn. I’ve added it to the work order." />
            <Wave bars={18} />
          </div>
        </div>
      </Win>
      <Agent id="vision" name="Omni model" tint={ORANGE} />
    </>
  )
}

function Asset() {
  return (
    <>
      <Win title="Piping diagram to SAP">
        <div className="asset">
          <svg viewBox="0 0 270 230" aria-hidden="true">
            <path className="pipe" d="M58 66V40H190V62M190 128V168H150M94 168H58V122" />
            {[
              ['T-101', 34, 66, 'M34 66h48v56h-48z'],
              ['E-310', 164, 62, 'M190 62a33 33 0 1 0 .1 0M168 95h12l6-14 8 28 6-14h12'],
              ['P-204', 94, 140, 'M122 140a28 28 0 1 0 .1 0M122 140h34v18'],
              ['V-118', 112, 24, 'M112 28 140 52V28L112 52Z'],
            ].map(([tag, x, y, d]) => (
              <g className="unit" key={tag}>
                <path d={String(d)} />
                <text x={Number(x) + (tag === 'E-310' ? 56 : 0)} y={Number(y) - 8}>{tag}</text>
              </g>
            ))}
          </svg>
          <div className="tree">
            <b>Refinery 2</b>
            <b className="in">Cooling system</b>
            {[
              ['T-101', 'Water tank'],
              ['E-310', 'Heat exchanger'],
              ['P-204', 'Feed pump'],
              ['V-118', 'Control valve'],
            ].map(([tag, name]) => (
              <span className="leaf" key={tag}>
                <Check />
                <em>{tag}</em> {name}
              </span>
            ))}
          </div>
        </div>
      </Win>
      <Agent id="mapping" name="Mapping agent" tint={BLUE} />
    </>
  )
}

function Client() {
  return (
    <>
      <div className="client">
        <div className="room">
          {['US', 'Middle East', 'Europe'].map((place, i) => (
            <div className="seat" key={place} style={css({ '--i': i })}>
              <span>
                <UserRound />
              </span>
              <Wave bars={9} />
              <b>{place}</b>
            </div>
          ))}
        </div>
        <div className="needs">
          <h4>
            Requirements <small>Sample call</small>
          </h4>
          {['Buyers see the last price paid', 'Approvals stay inside SAP', 'Planners get trained before go-live'].map((need) => (
            <p className="need" key={need}>
              <Check /> {need}
            </p>
          ))}
        </div>
        <ol className="rail">
          {['Discover', 'Requirements', 'Demo', 'User training', 'Go-live', 'Measure'].map((step) => (
            <li key={step}>
              <i />
              {step}
            </li>
          ))}
        </ol>
      </div>
      <Agent id="rahul" name="Rahul" tint={ORANGE} />
    </>
  )
}

/* A field map of 14 by 8 tiles. A few tiles in the middle are under stress. */
const FENCE = [[118, 176], [212, 62], [400, 28], [562, 88], [606, 214], [500, 316], [318, 340], [166, 296]]
const EDGE = 'M' + FENCE.map((point) => point.join(' ')).join('L') + 'Z'
/* One tile is 36 units wide. Tiles whose middle lies inside the field boundary get processed. */
const TILES = Array.from({ length: 140 }, (_, n) => {
  const x = 116 + (n % 14) * 36,
    y = 14 + Math.floor(n / 14) * 36
  const dry = Math.exp(-(((x - 434) / 78) ** 2) - ((y - 204) / 56) ** 2)
  const grain = Math.sin(x * 12.99 + y * 78.23) * 0.5 + 0.5
  let inside = false
  FENCE.forEach(([ax, ay], i) => {
    const [bx, by] = FENCE[(i + 1) % FENCE.length]
    if (ay > y + 18 !== by > y + 18 && x + 18 < ((bx - ax) * (y + 18 - ay)) / (by - ay) + ax) inside = !inside
  })
  return { x, y, inside, dry, grain }
})
const HEAT = (dry: number, grain: number) =>
  dry > 0.72 ? '#ff5232' : dry > 0.46 ? '#ff8f34' : dry > 0.27 ? '#ffd052' : dry > 0.15 ? '#b5e05c' : grain > 0.62 ? '#5fe08a' : grain > 0.3 ? '#3fcb74' : '#2bb266'
function Field() {
  return (
    <>
      <div className="field">
        <svg viewBox="0 0 700 400" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g className="ground">
            {[
              ['M0 0H210L176 150 0 176Z', '#4c5b34'],
              ['M210 0H452L430 118 176 150Z', '#68683a'],
              ['M452 0H700V142L430 118Z', '#3f5530'],
              ['M0 176 176 150 214 292 0 318Z', '#6d6540'],
              ['M176 150 430 118 470 268 214 292Z', '#556738'],
              ['M430 118 700 142V282L470 268Z', '#75693f'],
              ['M0 318 214 292 236 400H0Z', '#465a33'],
              ['M214 292 470 268 492 400H236Z', '#6a7040'],
              ['M470 268 700 282V400H492Z', '#4a5f36'],
            ].map(([d, fill]) => (
              <path key={d} d={d} fill={fill} />
            ))}
            <path className="river" d="M-10 214C120 190 150 332 286 318S420 214 520 236 640 330 710 316" />
            <path className="road" d="M330-10C318 120 360 210 336 410" />
          </g>
          <clipPath id="fence-clip">
            <path d={EDGE} />
          </clipPath>
          <g className="tiles" clipPath="url(#fence-clip)">
            {TILES.map(({ x, y, dry, grain }) => (
              <rect key={x + '-' + y} x={x + 0.75} y={y + 0.75} width="34.5" height="34.5" rx="2" fill={HEAT(dry, grain)} style={css({ '--i': (((x + y) / 36) % 9) + Math.round(grain * 5) })} />
            ))}
          </g>
          <path className="fence" pathLength="1" d={EDGE} />
          <g className="stress">
            <circle cx="452" cy="222" r="15" />
            <path d="M462 210 486 172" />
            <rect x="468" y="142" width="110" height="31" rx="8" />
            <text x="523" y="162.5">Crop stress</text>
          </g>
        </svg>
        <div className="jobs-bar">
          <span>{TILES.filter((tile) => tile.inside).length} tiles, processed in parallel</span>
          <i />
        </div>
        <small className="field-note">Illustration</small>
      </div>
      <Agent id="analyst" name="Analyst" tint={BLUE} />
      <Agent id="satellite" name="Vision model" tint={ORANGE} />
    </>
  )
}

function Call() {
  return (
    <>
      <Win title="Incoming call" note="Sample call">
        <div className="call">
          <div className="dial">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <circle key={i} cx="100" cy="100" r="86" pathLength="80" style={css({ '--i': i, rotate: i * 45 - 90 + 'deg' })} />
              ))}
            </svg>
            <Phone />
            <small>8 languages</small>
          </div>
          <div className="talk">
            <Typed className="person" text="My order was due yesterday. Where is it?" />
            <Typed className="machine" text="It left the plant this morning and reaches you by six." />
            <span className="guard">
              <Check /> On topic, answer checked
            </span>
            <Wave bars={20} />
          </div>
        </div>
      </Win>
    </>
  )
}

function Alerts() {
  return (
    <>
      <Win title="Rain alert template">
        <div className="alerts">
          <p className="template">
            Hello <mark data-fill="Asha">{'{{name}}'}</mark>, heavy rain is expected near{' '}
            <mark data-fill="Field 12">{'{{field}}'}</mark> on <mark data-fill="Thursday">{'{{day}}'}</mark>. Hold off on
            spraying.
          </p>
          <span className="press send">Send to everyone in the rain area</span>
          <div className="outbox">
            {['Field 12', 'Field 31', 'Field 8', 'Field 27'].map((field, i) => (
              <span key={field} style={css({ '--i': i })}>
                {field}
                <svg viewBox="0 0 20 12" aria-hidden="true">
                  <path d="M1 6 5 10 13 2M8 9l1.4 1L18 2" />
                </svg>
              </span>
            ))}
          </div>
        </div>
      </Win>
      <Agent id="alert" name="Alert agent" tint={GREEN} />
    </>
  )
}

function Rag() {
  return (
    <>
      <Win title="Field assistant">
        <div className="rag">
          <Typed className="ask" text="When should we harvest block C?" />
          <div className="passages">
            {['Harvest guide, page 14', 'Weather bulletin, 12 March', 'Mill intake plan, week 11'].map((name, i) => (
              <div className="passage" key={name}>
                <small>{name}</small>
                <i style={css({ '--w': '94%' })} />
                <i className={i === 1 ? '' : 'lit'} style={css({ '--w': i ? '72%' : '86%' })} />
                <i style={css({ '--w': '58%' })} />
              </div>
            ))}
          </div>
          <Typed className="reply" text="Start on Monday. Moisture is in range and the mill has room that week." />
          <p className="cites">
            <span>Harvest guide, p. 14</span>
            <span>Intake plan, week 11</span>
          </p>
        </div>
      </Win>
      <Agent id="search" name="Search agent" tint={VIOLET} />
    </>
  )
}

function Carbon() {
  return (
    <>
      <Win title="Carbon credits">
        <div className="carbon">
          <div className="credit">
            <svg viewBox="0 0 320 120" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
              {[0, 1, 2, 3, 4].map((i) => (
                <path key={i} style={css({ '--i': i })} d={`M-10 ${54 + i * 15}Q80 ${34 + i * 15} 170 ${56 + i * 14}T330 ${46 + i * 15}V130H-10Z`} />
              ))}
              <circle cx="262" cy="30" r="13" />
            </svg>
            <b>Rice field project</b>
            <span>120 credits</span>
          </div>
          <ol className="journey">
            {['Measured', 'Verified', 'Listed', 'Sold'].map((step) => (
              <li key={step}>
                <Check /> {step}
              </li>
            ))}
          </ol>
          <span className="press purchase">Buy credits</span>
        </div>
      </Win>
      <Agent id="buyer" name="Buyer" tint={BLUE} />
    </>
  )
}

const AWS = ['EC2', 'ECS', 'Lambda', 'Simple Storage Service', 'RDS', 'ElastiCache', 'SageMaker', 'CloudWatch']
function Platform() {
  const lanes = [40, 95, 150, 205]
  return (
    <div className="platform">
      <svg viewBox="0 0 900 246" role="img" aria-label="Events enter a queue, workers process them in parallel, and results go out as alerts, maps and calls">
        {lanes.map((y, i) => {
          const paths = [`M112 ${y}C190 ${y} 200 122 280 122`, `M396 122C470 122 474 ${y} 540 ${y}`, `M652 ${y}H776`]
          return (
            <g key={y} style={css({ '--i': i })}>
              {paths.map((d, n) => (
                <Fragment key={d}>
                  <path className="wire" d={d} />
                  {[0, 1].map((k) => (
                    <circle key={k} className="packet" r="4.5" style={css({ offsetPath: `path("${d}")`, '--d': n * 0.55 + i * 0.31 + k * 1.1 })} />
                  ))}
                </Fragment>
              ))}
              <text x="104" y={y + 6} textAnchor="end">{['Satellite', 'Weather', 'Calls', 'Payments'][i]}</text>
              <rect x="540" y={y - 20} width="112" height="40" rx="8" />
              <text x="596" y={y + 6} textAnchor="middle">Worker</text>
              <text x="786" y={y + 6}>{['Field maps', 'Alerts', 'Answers', 'Receipts'][i]}</text>
            </g>
          )
        })}
        <rect className="queue" x="280" y="76" width="116" height="92" rx="12" />
        <text x="338" y="116" textAnchor="middle">Event</text>
        <text x="338" y="140" textAnchor="middle">queue</text>
      </svg>
      <ul className="aws">
        {AWS.map((name) => (
          <li key={name}>
            <Image src={`/${name}.svg`} alt="" width={34} height={34} unoptimized />
            <span>{name === 'Simple Storage Service' ? 'S3' : name}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* The virtual fitting room, drawn: a figure, a rail of clothes, and the look it makes. */
export function Fitting() {
  return (
    <div className="show fitting" data-demo="fitting" aria-hidden="true">
      <div className="looks">
        <div className="mirror">
          <svg viewBox="0 0 300 330" preserveAspectRatio="xMidYMax slice">
            <path className="hair" d="M106 104C98 48 128 26 156 28 190 28 204 56 195 106 192 124 108 124 106 104Z" />
            <path className="skin" d="M133 126V164Q150 184 167 164V126Z" />
            <path className="shade" d="M133 140Q150 158 167 140V152Q150 170 133 152Z" />
            <path className="skin" d="M115 84C115 54 185 54 185 84 186 122 170 146 150 146S114 122 115 84Z" />
            <path className="hair" d="M112 92C108 58 130 44 154 46 178 46 192 62 188 94 182 82 176 74 168 70 150 80 128 78 119 74 115 80 114 86 112 92Z" />
            <path className="skin" d="M133 156C112 172 84 172 70 190 54 212 48 270 44 330H256C252 270 246 212 230 190 216 172 188 172 167 156Q150 178 133 156Z" />
            <path className="vest" d="M125 162C134 184 166 184 175 162 198 174 220 176 233 191 246 206 253 236 257 266L221 274 214 246 216 330H84L86 246 79 274 43 266C47 236 54 206 67 191 80 176 102 174 125 162Z" />
            {['tee', 'shirt', 'coat'].map((look) => (
              <g className={'look ' + look} key={look}>
                {look === 'tee' && (
                  <>
                    <path d="M125 162C134 184 166 184 175 162 198 174 220 176 233 191 246 206 253 236 257 266L221 274 214 246 216 330H84L86 246 79 274 43 266C47 236 54 206 67 191 80 176 102 174 125 162Z" />
                    <path className="seam" d="M129 168C138 189 162 189 171 168M86 246 90 222M214 246 210 222" />
                  </>
                )}
                {look === 'shirt' && (
                  <>
                    <path d="M126 158 150 192 174 158C198 172 222 174 235 192 250 212 256 270 260 330H40C44 270 50 212 65 192 78 174 102 172 126 158Z" />
                    <path className="fold" d="M127 154 150 192 131 206 115 164ZM173 154 150 192 169 206 185 164Z" />
                    <path className="seam" d="M150 194V330M84 330C84 292 86 262 91 236M216 330C216 292 214 262 209 236M156 220h.1M156 252h.1M156 284h.1M156 316h.1" />
                  </>
                )}
                {look === 'coat' && (
                  <>
                    <path d="M122 156 150 264 178 156C204 170 228 174 241 194 256 216 262 272 266 330H34C38 272 44 216 59 194 72 174 96 170 122 156Z" />
                    <path className="under" d="M125 160C134 182 166 182 175 160L150 264Z" />
                    <path className="fold" d="M122 154 150 264 108 212 121 204 102 192ZM178 154 150 264 192 212 179 204 198 192Z" />
                    <path className="seam" d="M150 264V330M82 330C82 292 84 262 89 236M218 330C218 292 216 262 211 236M158 290h.1M158 314h.1" />
                  </>
                )}
              </g>
            ))}
            <path className="scan" d="M0 0H300" />
          </svg>
          <small>Your photo</small>
        </div>
        <div className="rack">
          {['tee', 'shirt', 'coat'].map((look) => (
            <span key={look} className={'hanger ' + look}>
              <svg viewBox="0 0 60 60">
                <path d="M30 12V8a4 4 0 1 1 4 4M30 12 10 24H50Z" className="wire" />
                <path d={look === 'coat' ? 'M18 20 30 30 42 20 50 28 48 56H12L10 28Z' : look === 'shirt' ? 'M18 20 30 28 42 20 52 28 47 36 43 33V54H17V33L13 36 8 28Z' : 'M20 20Q30 26 40 20L52 28 47 36 42 33V50H18V33L13 36 8 28Z'} />
              </svg>
            </span>
          ))}
          <span className="press wear">
            Try it on <ArrowRight />
          </span>
        </div>
      </div>
      <Agent id="shopper" name="Stylist agent" tint={VIOLET} />
    </div>
  )
}

const DEMOS: Record<string, () => ReactNode> = {
  mdm: Mdm,
  plan: Plan,
  stock: Stock,
  quotes: Quotes,
  memory: Memory,
  repair: Repair,
  asset: Asset,
  client: Client,
  field: Field,
  call: Call,
  alerts: Alerts,
  rag: Rag,
  carbon: Carbon,
  platform: Platform,
}
export function Demo({ id }: { id: string }) {
  const Picture = DEMOS[id]
  return (
    <div className={'show show-' + id} data-demo={id} aria-hidden="true">
      <Picture />
    </div>
  )
}
