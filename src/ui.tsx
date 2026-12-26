import { useEffect, useRef, type ReactNode } from 'react'
import face from './assets/logo-face.jpg'
import logo from './assets/logo.jpg'

/** Spelled as on the logo. */
export const SLOGAN = 'Tolambaka kaka'

export function Logo() {
  return (
    <div className="logo">
      <img src={face} width="44" height="44" alt="" />
      <span>Miss Milolo<small>{SLOGAN}</small></span>
    </div>
  )
}

/** The card people see before the app opens. */
export function Glass({ children }: { children: ReactNode }) {
  return (
    <main className="gate">
      <div className="glass">
        <div className="brand">
          <img src={logo} alt="Miss Milolo Cuisine logo" />
          <p><b>Miss Milolo Cuisine</b><span>{SLOGAN}</span></p>
        </div>
        {children}
      </div>
    </main>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <div className="sheet">
        <div className="head"><h2>{title}</h2><button type="button" onClick={onClose}>Close</button></div>
        {children}
      </div>
    </dialog>
  )
}

export function Chips<T extends string>({ label, options, value, onPick }: {
  label: string; options: readonly T[]; value: T; onPick: (v: T) => void
}) {
  return (
    <fieldset className="chips">
      <legend>{label}</legend>
      {options.map((o) => (
        <button type="button" key={o} aria-pressed={o === value} onClick={() => onPick(o)}>{o}</button>
      ))}
    </fieldset>
  )
}

export function Segments<T extends string>({ options, value, onPick, label }: {
  label: string; options: readonly T[]; value: T; onPick: (v: T) => void
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => <button key={o} aria-pressed={o === value} onClick={() => onPick(o)}>{o}</button>)}
    </div>
  )
}

export function Bars({ rows, format }: { rows: [string, number][]; format: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r[1]), 1)
  return (
    <ul className="bars">
      {rows.map(([name, n]) => (
        <li key={name}>
          <div><span>{name}</span><b className="num">{format(n)}</b></div>
          <div className="track"><i style={{ width: `${(n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

/** Share of sales that was spent (gold) and kept (green). */
export function Ring({ sold, spent }: { sold: number; spent: number }) {
  const used = sold ? Math.min(1, spent / sold) : spent ? 1 : 0
  const length = 2 * Math.PI * 46
  const kept = sold ? Math.round((1 - spent / sold) * 100) : 0
  const none = !sold && !spent
  return (
    <svg viewBox="0 0 112 112" role="img" aria-label={none ? 'No money recorded' : sold ? `${kept}% of sales kept` : 'Only expenses so far'}>
      <g fill="none" strokeWidth="13" transform="rotate(-90 56 56)">
        <circle cx="56" cy="56" r="46" stroke={none ? '#ffffff26' : '#7ff0b8'} />
        {used > 0 && <circle cx="56" cy="56" r="46" stroke="#f0c465" strokeDasharray={`${used * length} ${length}`} />}
      </g>
      <text x="56" y={sold ? 55 : 61} textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800">{sold ? `${kept}%` : '–'}</text>
      {sold > 0 && <text x="56" y="72" textAnchor="middle" fill="#cfe3e4" fontSize="13">kept</text>}
    </svg>
  )
}
