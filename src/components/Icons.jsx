const S = ({ children, className = 'h-4 w-4', ...p }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
)

export const Chevron = ({ className }) => <S className={className} strokeWidth="2.6"><path d="m6 9 6 6 6-6" /></S>
export const Close = ({ className }) => <S className={className}><path d="M6 6l12 12M18 6 6 18" /></S>
export const ArrowRight = ({ className = 'h-[1em] w-[1em]' }) => (
  <span className="arrow arrow-right shrink-0"><S className={className}><path d="M4 12h16M14 6l6 6-6 6" /></S></span>
)
export const ArrowUp = ({ className = 'h-[1em] w-[1em]' }) => (
  <span className="arrow arrow-up shrink-0"><S className={className}><path d="M6 18 18 6M8 6h10v10" /></S></span>
)
export const ToTop = ({ className = 'h-[1em] w-[1em]' }) => (
  <span className="arrow arrow-top shrink-0"><S className={className} strokeWidth="2.200"><path d="M12 20V4M6 10l6-6 6 6" /></S></span>
)
export const Search = ({ className }) => <S className={className} strokeWidth="2.200"><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></S>
export const Sun = ({ className }) => <S className={className} strokeWidth="2"><circle cx="12" cy="12" r="4" /><path d="M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1.100 1.100M17.300 17.300l1.100 1.100M5.600 18.400l1.100-1.100M17.300 6.700l1.100-1.100" /></S>
export const Moon = ({ className }) => <S className={className} strokeWidth="2"><path d="M20 14.500A8.200 8.200 0 0 1 9.500 4 8.200 8.200 0 1 0 20 14.500Z" /></S>
export const Play = ({ className }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M7 4.300v15.400c0 .9 1 1.500 1.800 1L21 13c.7-.5.7-1.500 0-2L8.800 3.300C8 2.800 7 3.400 7 4.300Z" /></svg>
export const Share = ({ className }) => <S className={className}><path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v6.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V12" /></S>
export const Mail = ({ className }) => <S className={className} strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2.500" /><path d="m3.500 7.500 8.500 6 8.500-6" /></S>
export const LinkedIn = ({ className }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M3.300 9h3.900v12H3.300zM5.250 3a2.250 2.250 0 1 1 0 4.500 2.250 2.250 0 0 1 0-4.500ZM9.600 9h3.700v1.650h.05c.52-.98 1.780-1.950 3.660-1.950 3.900 0 4.620 2.500 4.620 5.760V21h-3.850v-5.800c0-1.380-.03-3.160-1.950-3.160-1.960 0-2.260 1.500-2.260 3.060V21H9.600z" /></svg>
export const Phone = ({ className }) => <S className={className} strokeWidth="2"><path d="M8.300 3.500H5.200A1.700 1.700 0 0 0 3.500 5.300C4.100 13.300 10.700 19.900 18.700 20.500a1.700 1.700 0 0 0 1.800-1.700v-3.100l-4.700-1.900-1.900 2.300a13 13 0 0 1-6-6l2.300-1.900z" /></S>
export const Facebook = ({ className }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.560 9.880v-6.990H7.900V12h2.540V9.800c0-2.510 1.490-3.890 3.780-3.890 1.090 0 2.240.19 2.240.19v2.460H15.200c-1.240 0-1.630.77-1.630 1.560V12h2.770l-.44 2.890h-2.330v6.990A10 10 0 0 0 22 12Z" /></svg>
export const Instagram = ({ className }) => <S className={className} strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5.200" /><circle cx="12" cy="12" r="4.200" /><path d="M17.200 6.800h.01" strokeWidth="2.800" /></S>
export const YouTube = ({ className }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d="M21.600 7.200a2.500 2.500 0 0 0-1.760-1.770C18.250 5 12 5 12 5s-6.250 0-7.840.43A2.500 2.500 0 0 0 2.400 7.200 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.800 2.500 2.500 0 0 0 1.760 1.770C5.750 19 12 19 12 19s6.250 0 7.840-.43a2.500 2.500 0 0 0 1.760-1.770A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.800ZM10 15V9l5.200 3z" /></svg>
export const Eye = ({ className }) => <S className={className} strokeWidth="2"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="3" /></S>
export const EyeOff = ({ className }) => <S className={className} strokeWidth="2"><path d="M9.500 5.800A9.300 9.300 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-2.700 3.500M6.300 7.200A15.500 15.500 0 0 0 2.500 12S6 18.500 12 18.500a9.500 9.500 0 0 0 4.500-1.200M9.900 9.900a3 3 0 0 0 4.200 4.200M4 4l16 16" /></S>
export const Download = ({ className }) => <S className={className}><path d="M12 4v11.500M8 11.500l4 4 4-4M5 16v2.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V16" /></S>
export const Check = ({ className }) => <S className={className} strokeWidth="2.600"><path d="m5 12.500 4.500 4.500L19 7.500" /></S>
export const Link = ({ className }) => <S className={className} strokeWidth="2"><path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1" /></S>
export const WhatsApp = ({ className }) => <S className={className} strokeWidth="2"><path d="M3.500 20.500 4.800 16A8.600 8.600 0 1 1 8 19.200Z" /><path d="M9 8.300c-.5 3.200 3.500 7.200 6.700 6.700l.6-1.700-2-1-.9.800a5 5 0 0 1-2.500-2.500l.8-.9-1-2Z" fill="currentColor" stroke="none" /></S>
