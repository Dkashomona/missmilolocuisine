import type { Backend, Member, Person } from './data/backend'
import { Sheet } from './ui'

export type TeamList = { members: Member[]; asking: Person[] }

/** Who is signed in and, for the admin, who may open the app. */
export function AccountSheet({ backend, changePin, team, say, onClose }: {
  backend: Backend; changePin: () => void; team?: TeamList; say: (text: string, undo?: () => void) => void; onClose: () => void
}) {
  const access = backend.team
  const run = (work: Promise<void>, done: string, undo?: () => void) =>
    work.then(() => say(done, undo), () => say('That did not work. Try again.'))
  const members = team && [...team.members].sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email))

  return (
    <Sheet title="Your account" onClose={onClose}>
      <div>
        <b className="wrap">{backend.name}</b>
        {backend.name !== backend.email && <p className="muted small wrap">{backend.email}</p>}
        <p className="muted small">{backend.role === 'admin' ? 'Admin' : 'Staff'}</p>
      </div>
      {access && !team && <p className="bad">The team list could not be loaded.</p>}
      {access && team && team.asking.length > 0 && (
        <section className="person-list" aria-label="Waiting to join">
          <h2>Waiting to join</h2>
          {team.asking.map((p) => (
            <div className="person" key={p.email}>
              <Who person={p} />
              <div className="actions">
                <button onClick={() => run(access.decline(p.email), 'Request removed')}>Say no</button>
                <button className="primary" onClick={() => run(access.set({ ...p, role: 'staff' }), `${p.name || p.email} can now open the app`)}>Let in</button>
              </div>
            </div>
          ))}
        </section>
      )}
      {access && members && (
        <section className="person-list" aria-label="Team">
          <h2>Team</h2>
          <p className="muted small">Staff can record money and jobs. Admins can also change stores and the team.</p>
          {members.map((m) => (
            <div className="person" key={m.email}>
              <Who person={m} />
              {m.email === backend.email ? <span className="pill">You</span> : (
                <div className="actions">
                  <button className="danger" onClick={() => run(access.remove(m.email), 'Removed from the team', () => run(access.set(m), 'Put back'))}>Remove</button>
                  <label className="field">
                    <select aria-label={`Role of ${m.name || m.email}`} value={m.role}
                      onChange={(e) => run(access.set({ ...m, role: e.target.value as Member['role'] }), 'Role changed')}>
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
          ))}
        </section>
      )}
      <div className="actions">
        <button onClick={changePin}>Change PIN</button>
        {backend.signOut && <button onClick={() => backend.signOut!()}>Sign out</button>}
      </div>
    </Sheet>
  )
}

const Who = ({ person }: { person: Person }) => (
  <div>
    <b className="wrap">{person.name || person.email}</b>
    {person.name && person.name !== person.email && <p className="muted small wrap">{person.email}</p>}
  </div>
)
