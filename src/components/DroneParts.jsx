/* Drawn parts of the drone, all seen from the same angle. Colors are tokens, so both themes work.
   Ground position (x, y) and height z become screen position (x - y, (x + y) / 2 - z), which turns
   a circle on the ground into an ellipse twice as wide as it is high. */
const at = (x, y, z = 0) => `${x - y},${(x + y) / 2 - z}`
const ON_GROUND = 'matrix(1 .5 -1 .5 0 0)' // draws flat artwork on a horizontal face
const ON_LEFT = 'matrix(1 .5 0 1 0 0)' // and on the left face: y here is the face's ground y minus the height

const fill = (color, shade) => ({ fill: `var(--p-${color}-${shade})`, stroke: `var(--p-${color}-${shade})`, strokeWidth: 2, strokeLinejoin: 'round' })

function Box({ x = 0, y = 0, z = 0, size: [a, b, h], color = 'navy' }) {
  const [X, Y, Z] = [x + a, y + b, z + h]
  return (
    <>
      <polygon points={[at(x, Y, z), at(X, Y, z), at(X, Y, Z), at(x, Y, Z)].join(' ')} {...fill(color, 2)} />
      <polygon points={[at(X, y, z), at(X, Y, z), at(X, Y, Z), at(X, y, Z)].join(' ')} {...fill(color, 3)} />
      <polygon points={[at(x, y, Z), at(X, y, Z), at(X, Y, Z), at(x, Y, Z)].join(' ')} {...fill(color, 1)} />
    </>
  )
}

/** x and y are the middle of the base on the screen. */
function Cylinder({ x = 0, y = 0, r, h, color = 'navy', top = color }) {
  const q = r / 2
  return (
    <>
      <path d={`M${x - r} ${y - h}V${y}A${r} ${q} 0 0 0 ${x + r} ${y}V${y - h}Z`} {...fill(color, 2)} />
      <path d={`M${x + r * 0.25} ${y - h}V${y + q * 0.97}A${r} ${q} 0 0 0 ${x + r} ${y}V${y - h}Z`} {...fill(color, 3)} />
      <ellipse cx={x} cy={y - h} rx={r} ry={q} {...fill(top, 1)} />
    </>
  )
}

const Flat = ({ x = 0, y = 0, children }) => <g transform={`translate(${x} ${y}) scale(1 .5)`}>{children}</g>
const Ping = ({ r, delay = 0 }) => <circle r={r} fill="none" stroke="var(--p-orange-1)" strokeWidth="4" className="part-ping" style={{ animationDelay: `${delay}s` }} />

const BLADE = 'M0-8C30-10 52-27 86-23 112-20 128-8 130-1 130 4 124 6 112 6 76 7 36 9 0 8Z'
const Propeller = () => (
  <>
    <Cylinder y={62} r={42} h={12} />
    <Cylinder y={48} r={36} h={12} color="copper" />
    {[-28, -17, -6, 6, 17, 28].map((x) => <path key={x} d={`M${x} ${36 + Math.sqrt(1 - (x / 36) ** 2) * 18}v11`} stroke="var(--p-navy-3)" strokeWidth="4" />)}
    <Cylinder y={34} r={42} h={10} />
    <Cylinder y={24} r={14} h={22} color="pale" />
    <Flat>
      <circle r="130" fill="var(--p-teal-1)" opacity=".13" />
      <g className="part-spin">
        {[0, 180].map((turn) => <g key={turn} transform={`rotate(${turn})`}><path d={BLADE} {...fill('navy', 1)} /><path d="M106-20C120-15 129-7 130-1 130 4 124 6 112 6L104 6Z" {...fill('orange', 1)} /></g>)}
      </g>
    </Flat>
    <Cylinder y={2} r={13} h={9} color="orange" />
  </>
)

const Controller = () => (
  <>
    <Box x={-70} y={-46} size={[140, 92, 18]} />
    {[-58, -40, -22, 40, 54].map((x) => <Box key={x} x={x} y={32} z={18} size={[11, 8, 5]} color="pale" />)}
    {[-34, -18, -2, 14].map((y) => <Box key={y} x={52} y={y} z={18} size={[9, 11, 5]} color="pale" />)}
    <g transform={ON_LEFT}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={-106 + i * 13} y="34" width="6" height="6" rx="1" fill="var(--p-gold)" />)}</g>
    <Box x={-34} y={-34} z={18} size={[64, 60, 38]} color="orange" />
    <g transform="translate(-2 -58)"><g transform={ON_GROUND} fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round">
      <path d="M-9-9 9 9M9-9-9 9" />{[[-13, -13], [13, -13], [-13, 13], [13, 13]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="6.5" />)}
    </g></g>
    <circle cx="96" cy="16" r="4" fill="var(--p-teal-1)" className="part-blink" />
  </>
)

const Lidar = () => (
  <>
    <Flat y={-22}>
      <g className="part-spin slow"><path d="M0 0 138-34A142 142 0 0 1 138 34Z" fill="var(--p-orange-1)" opacity=".3" /><path d="M0 0 138 34" stroke="var(--p-orange-1)" strokeWidth="4" /></g>
      <circle r="142" fill="none" stroke="var(--p-orange-1)" strokeWidth="2.5" strokeDasharray="4 12" opacity=".7" />
    </Flat>
    <Box x={-44} y={-44} size={[88, 88, 34]} />
    <g transform={ON_LEFT}><rect x="-62" y="20" width="36" height="13" rx="3" fill="var(--p-gold)" /></g>
    <Cylinder y={-34} r={46} h={8} color="teal" />
    <Cylinder y={-42} r={50} h={30} />
    <ellipse cx="0" cy="-72" rx="34" ry="17" fill="none" stroke="var(--p-navy-3)" strokeWidth="2.5" opacity=".5" />
  </>
)

const Battery = () => (
  <>
    <path d="M-92-24C-128-34-140 0-122 26-112 42-116 58-120 70" fill="none" stroke="var(--p-red)" strokeWidth="9" strokeLinecap="round" />
    <path d="M-88-12C-112-16-118 8-106 28-98 44-104 58-108 72" fill="none" stroke="var(--p-navy-2)" strokeWidth="9" strokeLinecap="round" />
    <rect x="-130" y="66" width="32" height="24" rx="4" fill="var(--p-gold)" />
    <Box x={-84} y={-36} size={[26, 72, 50]} />
    <Box x={-58} y={-36} size={[142, 72, 50]} color="orange" />
    <g transform="translate(24 -34)"><g transform={ON_GROUND}><path d="M10-26-16 5H-1L-9 27 18-6H3Z" fill="#fff" /></g></g>
    <g transform={ON_LEFT}>{[0, 1, 2, 3].map((i) => <g key={i}><rect x={-76 + i * 29} y="-2" width="22" height="26" rx="4" fill="#fff" opacity=".28" /><rect x={-76 + i * 29} y="-2" width="22" height="26" rx="4" fill="#fff" className="part-charge" style={{ animationDelay: `${i * 0.45}s` }} /></g>)}</g>
  </>
)

const FAN = 'M0-7C8-22 24-31 36-25 40-13 30 0 7 3Z'
const Computer = () => (
  <>
    <Box x={-72} y={-72} size={[144, 144, 10]} color="teal" />
    {[-58, -34, -10].map((x) => <Box key={x} x={x} y={52} z={10} size={[17, 16, 12]} color="pale" />)}
    {[-60, -48, -36, -24, -12, 0, 12, 24, 36, 48].map((y) => <Box key={y} x={58} y={y} z={10} size={[6, 6, 7]} color="gold" />)}
    <Box x={-54} y={-56} z={10} size={[100, 98, 36]} />
    <g stroke="var(--p-navy-1)" strokeWidth="3.5" opacity=".75">{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${-88 + i * 14} ${-32 + i * 7}v26M${15 + i * 13.5} ${7 - i * 6.75}v26`} />)}</g>
    <Flat x={3} y={-50}>
      <circle r="52" fill="var(--p-navy-3)" />
      <g className="part-spin mid" fill="var(--p-navy-1)">{[0, 60, 120, 180, 240, 300].map((t) => <path key={t} d={FAN} transform={`rotate(${t}) scale(1.15)`} />)}</g>
      <circle r="13" fill="var(--p-orange-1)" />
    </Flat>
  </>
)

const ROUTE = 'M-52 44-52-40-18-40-18 30 16 30 16-44 48-44'
const Mission = () => (
  <>
    <Box x={-76} y={-76} size={[152, 152, 14]} color="teal" />
    <g transform="translate(0 -14)">
      <g transform={ON_GROUND}>
        <rect x="-76" y="-76" width="152" height="152" rx="2" fill="var(--p-field)" />
        <path d="M76 6C44 12 50 40 28 46S-4 60-8 76H28C34 64 56 62 76 40Z" fill="var(--p-teal-1)" />
        <path d={ROUTE} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
        <path d={ROUTE} fill="none" stroke="var(--p-orange-1)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" pathLength="100" className="part-route" />
        {[[-52, 44], [-52, -40], [-18, 30], [16, -44]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="#fff" stroke="var(--p-orange-2)" strokeWidth="4" />)}
        <circle cx="48" cy="-44" r="11" fill="var(--p-navy-3)" opacity=".35" />
      </g>
      <g className="part-hop"><path d="M92 2C80-20 66-32 66-48a26 26 0 0 1 52 0C118-32 104-20 92 2Z" {...fill('orange', 2)} /><circle cx="92" cy="-48" r="10" fill="#fff" /></g>
    </g>
  </>
)

const Payload = () => (
  <g className="part-sway">
    <path d="M-88-30-14 72M-30-16-8 68M30-16 8 68M88-30 14 72" stroke="var(--p-navy-1)" strokeWidth="2.5" />
    <path d="M-92-28C-92-82-50-118 0-118S92-82 92-28C80-38 46-38 32-18 20-30-20-30-32-18-46-38-80-38-92-28Z" {...fill('orange', 2)} />
    <path d="M-32-18C-40-66-26-104 0-118 26-104 40-66 32-18 20-30-20-30-32-18Z" {...fill('pale', 1)} />
    <path d="M32-18C40-66 26-104 0-118 50-118 92-82 92-28 80-38 46-38 32-18Z" {...fill('orange', 3)} />
    <g transform="translate(0 92)">
      <Box x={-26} y={-26} size={[52, 52, 38]} color="pale" />
      <Box x={-6} y={-26.5} size={[12, 53, 38.5]} color="orange" />
    </g>
  </g>
)

const Camera = () => (
  <>
    <g transform="translate(0 -58)"><Box x={-34} y={-34} size={[68, 68, 20]} /></g>
    <rect x="-13" y="-42" width="26" height="34" rx="5" {...fill('navy', 3)} />
    <rect x="-68" y="2" width="136" height="38" rx="12" {...fill('navy', 2)} />
    {[-68, 52].map((x) => <rect key={x} x={x} y="2" width="16" height="38" rx="7" {...fill('orange', 2)} />)}
    <circle cy="22" r="45" {...fill('navy', 1)} />
    <path d="M32-10A45 45 0 0 1-32 54 50 50 0 0 0 32-10Z" {...fill('navy', 2)} />
    <circle cy="22" r="30" fill="var(--p-navy-3)" /><circle cy="22" r="22" fill="var(--p-teal-3)" /><circle cy="22" r="13" fill="var(--p-teal-2)" className="part-iris" />
    <circle cx="-9" cy="12" r="6" fill="#fff" /><circle cx="8" cy="31" r="3" fill="#fff" opacity=".7" />
    <path d="M-88-22V-38H-72M88-22V-38H72M-88 66V82H-72M88 66V82H72" fill="none" stroke="var(--p-orange-1)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="part-focus" />
  </>
)

const Gps = () => (
  <>
    <Cylinder y={34} r={74} h={18} />
    <Cylinder y={14} r={56} h={8} color="pale" />
    <Flat y={6}><path d="M0-36 24 24 0 11-24 24Z" {...fill('orange', 2)} /></Flat>
    <Flat y={-22}><Ping r={78} /><Ping r={78} delay={-1} /><Ping r={78} delay={-2} /></Flat>
  </>
)

const Radio = () => (
  <>
    {[[-22, -34], [26, -46]].map(([x, y]) => <g key={x}><path d={`M${x} ${y}v-66`} stroke="var(--p-navy-1)" strokeWidth="11" strokeLinecap="round" /><path d={`M${x} ${y}v-10`} stroke="var(--p-gold)" strokeWidth="13" /></g>)}
    <g fill="none" stroke="var(--p-orange-1)" strokeWidth="6" strokeLinecap="round">{[18, 34, 50].map((r, i) => <path key={r} d={`M${2 - r * 0.8} ${-116 - r * 0.6}A${r} ${r} 0 0 1 ${2 + r * 0.8} ${-116 - r * 0.6}`} className="part-wave" style={{ animationDelay: `${i * 0.25}s` }} />)}</g>
    <Box x={-30} y={-34} z={-56} size={[64, 64, 92]} />
    <g transform={ON_LEFT}><rect x="-50" y="18" width="42" height="40" rx="5" fill="var(--p-pale-1)" />{[28, 38, 48].map((y) => <path key={y} d={`M-43 ${y}h28`} stroke="var(--p-pale-3)" strokeWidth="4" strokeLinecap="round" />)}<circle cx="-42" cy="74" r="5" fill="var(--p-teal-1)" className="part-blink" /><circle cx="-28" cy="74" r="5" fill="var(--p-orange-1)" /></g>
  </>
)

const PARTS = {
  propeller: [Propeller, '-134 -72 268 166'],
  controller: [Controller, '-122 -96 244 160'],
  lidar: [Lidar, '-146 -96 292 150'],
  battery: [Battery, '-138 -116 260 212'],
  computer: [Computer, '-148 -116 296 194'],
  mission: [Mission, '-156 -94 312 176'],
  payload: [Payload, '-98 -124 196 248'],
  camera: [Camera, '-94 -122 188 210'],
  gps: [Gps, '-122 -92 244 166'],
  radio: [Radio, '-70 -178 140 272'],
}

export default function DronePart({ name, className = '' }) {
  const [Art, viewBox] = PARTS[name]
  return <svg viewBox={viewBox} className={`drone-part block h-auto w-full overflow-visible ${className}`} aria-hidden="true"><Art /></svg>
}
