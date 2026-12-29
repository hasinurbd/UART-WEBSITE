/* One line icon per menu card, on a 24 × 24 grid */
const ICONS = {
  projects: <><path d="M2.500 17.500v-11A2.500 2.500 0 0 1 5 4h3.600a2 2 0 0 1 1.500.7l1.100 1.300H19a2.500 2.500 0 0 1 2.500 2.500v9A2.500 2.500 0 0 1 19 20H5a2.500 2.500 0 0 1-2.500-2.500Z" /><path d="M6 10.300h4M14 10.300h4M8 10.300v2.500h8v-2.500M10 12.800v1.400a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1.400M9.700 16.900l1-1.700M14.300 16.900l-1-1.700" /></>,
  teams: <><rect x="8.5" y="2.800" width="7" height="5.500" rx="1.600" /><rect x="2" y="15.700" width="6" height="5.500" rx="1.600" /><rect x="9" y="15.700" width="6" height="5.500" rx="1.600" /><rect x="16" y="15.700" width="6" height="5.500" rx="1.600" /><path d="M12 8.300v7.400M5 15.700V13.500A1.500 1.500 0 0 1 6.500 12h11a1.500 1.500 0 0 1 1.500 1.500v2.200" /></>,
  people: <><circle cx="9" cy="8" r="3.700" /><path d="M2.300 20.200c0-3.700 3-6 6.700-6s6.700 2.300 6.700 6" /><path d="M15.700 4.700a3.700 3.700 0 0 1 0 6.600M18.200 14.900c2.100.8 3.500 2.700 3.500 5.300" /></>,
  calendar: <><rect x="3" y="4.800" width="18" height="16.200" rx="3" /><path d="M3 10h18M8 2.800v4M16 2.800v4M8.500 15.300l2.400 2.300 4.600-4.400" /></>,
  form: <><path d="M19 11V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h4M8 8h7M8 12h4" /><path d="m14.300 20.800.6-3 4.700-4.700a1.700 1.700 0 0 1 2.400 2.400l-4.700 4.700z" /></>,
  review: <><path d="M19 9.500V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h3M8 8h7M8 12h2" /><circle cx="15.700" cy="15.700" r="3.900" /><path d="m18.600 18.600 2.900 2.900" /></>,
  interview: <><path d="M5.500 3h8A2.500 2.500 0 0 1 16 5.500v4a2.500 2.500 0 0 1-2.500 2.500H8l-3.500 3v-3.200A2.500 2.500 0 0 1 3 9.500v-4A2.500 2.500 0 0 1 5.500 3Z" /><path d="M19.300 9.100A2.500 2.500 0 0 1 21 11.500v4.200a2.500 2.500 0 0 1-1.500 2.300v3l-3.400-2.800H12a2.500 2.500 0 0 1-2.200-1.300" /></>,
  welcome: <><circle cx="9.500" cy="8" r="3.900" /><path d="M2.500 20.500c0-3.900 3.100-6.300 7-6.300 1.300 0 2.500.3 3.500.7" /><path d="m14.800 18.300 2.400 2.400 4.500-4.700" /></>,
  mail: <><rect x="2.500" y="4.500" width="19" height="15" rx="3" /><path d="m3.300 7.300 7.200 5.300a2.500 2.500 0 0 0 3 0l7.200-5.300" /></>,
  phone: <path d="M8.300 3.200H5.500a2.300 2.300 0 0 0-2.300 2.500 17 17 0 0 0 15.100 15.100 2.300 2.300 0 0 0 2.500-2.300v-2.800a1.700 1.700 0 0 0-1.300-1.600l-3-.8a1.700 1.700 0 0 0-1.700.6l-.9 1.200a13 13 0 0 1-5-5l1.200-.9a1.700 1.700 0 0 0 .6-1.700l-.8-3a1.700 1.700 0 0 0-1.600-1.300Z" />,
  idea: <><path d="M8.500 16.500c-2-1.300-3.300-3.500-3.300-6a6.800 6.800 0 1 1 13.600 0c0 2.500-1.300 4.700-3.300 6v1.700a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1zM10 22h4" /><path d="m10 11.500 2 2 2-2M12 13.500v5.500" /></>,
  megaphone: <><path d="M4.500 9.500h3.300l9.700-5v14l-9.700-5H4.500a2 2 0 0 1 0-4Z" /><path d="m8 14 1.300 5.200a1.500 1.500 0 0 0 1.500 1.100h.7a1.300 1.300 0 0 0 1.200-1.700l-.8-2.500M20.500 9.500a3 3 0 0 1 0 4" /></>,
  leaf: <><path d="M20.500 3.500c.8 8.700-2.200 15-9 15A6.500 6.500 0 0 1 5 12c0-6 6.500-8 15.500-8.500Z" /><path d="M3.500 21c1.500-4.500 4.500-8 9.500-10" /></>,
  chip: <><rect x="6" y="6" width="12" height="12" rx="2.500" /><rect x="10" y="10" width="4" height="4" rx="1" /><path d="M9.500 6V3M14.500 6V3M9.500 21v-3M14.500 21v-3M6 9.500H3M6 14.500H3M21 9.500h-3M21 14.500h-3" /></>,
  truck: <><path d="M2.500 5.500h11v11h-11zM13.500 9.500h4l4 4v3h-8z" /><circle cx="7" cy="18" r="2.200" fill="var(--card, none)" /><circle cx="17" cy="18" r="2.200" fill="var(--card, none)" /></>,
  place: <><path d="M12 21.500c4.700-4.500 7-8.200 7-11.500a7 7 0 1 0-14 0c0 3.300 2.300 7 7 11.500Z" /><circle cx="12" cy="10" r="2.600" /></>,
}

/* The cards are edited in the dashboard, so the icon follows the wording rather than the position */
const WORDS = [
  [/logistic|transport|shipping|cargo/i, 'truck'],
  [/media|outreach|visib|exposure|brand/i, 'megaphone'],
  [/sustain|green|environment|energy/i, 'leaf'],
  [/innovat|idea|research/i, 'idea'],
  [/tech|industr|hardware|software/i, 'chip'],
  [/intake|recruit|season|calendar|date|year/i, 'calendar'],
  [/welcome|aboard|onboard|joined/i, 'welcome'],
  [/interview|talk|meet/i, 'interview'],
  [/review|shortlist|screen/i, 'review'],
  [/apply|application|form/i, 'form'],
  [/sub-?\s?team|department|division/i, 'teams'],
  [/mail/i, 'mail'],
  [/phone|call/i, 'phone'],
  [/address|location|visit/i, 'place'],
  [/project/i, 'projects'],
]

export default function CardIcon({ title, className = '' }) {
  const name = WORDS.find(([words]) => words.test(title))?.[1] ?? 'people'
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
  )
}
