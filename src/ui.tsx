import { useEffect, useRef, type ReactNode } from 'react'

/** A cooking pot drawn with the four-colour corner strokes of the Mistore logo. */
export function Logo({ slogan }: { slogan?: boolean }) {
  return (
    <div className="logo">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 10V8a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2" stroke="currentColor" />
        <path d="M17 13H7v7" stroke="#34b86b" />
        <path d="M22 13h7v7" stroke="#e2367f" />
        <path d="M7 24v2a5 5 0 0 0 5 5h5" stroke="#2f86dd" />
        <path d="M29 24v2a5 5 0 0 1-5 5h-2" stroke="#f2b52b" />
      </svg>
      <span>Miss Milolo{slogan && <small>To lambaka kaka</small>}</span>
    </div>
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

/** Share of sales that was spent (pink) and kept (green). */
export function Ring({ sold, spent }: { sold: number; spent: number }) {
  const used = sold ? Math.min(1, spent / sold) : spent ? 1 : 0
  const length = 2 * Math.PI * 46
  const kept = sold ? Math.round((1 - spent / sold) * 100) : 0
  const none = !sold && !spent
  return (
    <svg viewBox="0 0 112 112" role="img" aria-label={none ? 'No money recorded' : sold ? `${kept}% of sales kept` : 'Only expenses so far'}>
      <g fill="none" strokeWidth="13" transform="rotate(-90 56 56)">
        <circle cx="56" cy="56" r="46" stroke={none ? '#ffffff26' : '#5fd38d'} />
        {used > 0 && <circle cx="56" cy="56" r="46" stroke="#ff5c9d" strokeDasharray={`${used * length} ${length}`} />}
      </g>
      <text x="56" y={sold ? 55 : 61} textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800">{sold ? `${kept}%` : '–'}</text>
      {sold > 0 && <text x="56" y="72" textAnchor="middle" fill="#c9c6ea" fontSize="13">kept</text>}
    </svg>
  )
}
