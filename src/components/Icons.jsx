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
