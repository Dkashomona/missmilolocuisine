import { useState } from 'react'
import { View } from 'react-native'
import type { Backend, Member, Person } from './data/backend'
import { allowReader, readerAllowed } from './consent'
import { DeleteAccount } from './DeleteAccount'
import { PageLinks } from './links'
import { Btn, Check, Chips, Head, Pill, s, Sheet, T } from './ui'

export type TeamList = { members: Member[]; asking: Person[] }

/** Who is signed in and, for the admin, who may open the app. */
export function AccountSheet({ backend, changePin, team, say, onClose }: {
  backend: Backend; changePin?: () => void; team?: TeamList; say: (text: string, undo?: () => void) => void; onClose: () => void
}) {
  const access = backend.team
  const [reads, setReads] = useState(readerAllowed)
  const run = (work: Promise<void>, done: string, undo?: () => void) =>
    work.then(() => say(done, undo), () => say('That did not work. Try again.'))
  const members = team && [...team.members].sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email))

  return (
    <Sheet title="Your account" onClose={onClose}>
      <View>
        <T bold>{backend.name}</T>
        {backend.name !== backend.email && <T small tone="muted">{backend.email}</T>}
        <T small tone="muted">{backend.role === 'admin' ? 'Admin' : 'Staff'}</T>
      </View>
      {access && !team && <T tone="danger">The team list could not be loaded.</T>}
      {access && team && team.asking.length > 0 && (
        <>
          <T h2>Waiting to join</T>
          {team.asking.map((p) => (
            <View key={p.email} style={[s.above, { paddingTop: 12, gap: 10 }]}>
              <Who person={p} />
              <View style={s.two}>
                <Btn style={s.half} onPress={() => run(access.decline(p.email), 'Request removed')}>Say no</Btn>
                <Btn main style={s.half} onPress={() => run(access.set({ ...p, role: 'staff' }), `${p.name || p.email} can now open the app`)}>Let in</Btn>
              </View>
            </View>
          ))}
        </>
      )}
      {access && members && (
        <>
          <T h2>Team</T>
          <T small tone="muted">Staff can record money and jobs. Admins can also change stores and the team.</T>
          {members.map((m) => (
            <View key={m.email} style={[s.above, { paddingTop: 12, gap: 10 }]}>
              <Who person={m} />
              {m.email === backend.email ? <Pill>You</Pill> : (
                <Head>
                  <Chips label={`Role of ${m.name || m.email}`} options={['Staff', 'Admin']} value={m.role === 'admin' ? 'Admin' : 'Staff'}
                    onPick={(r) => run(access.set({ ...m, role: r === 'Admin' ? 'admin' : 'staff' }), 'Role changed')} />
                  <Btn danger style={{ alignSelf: 'flex-end' }} onPress={() => run(access.remove(m.email), 'Removed from the team', () => run(access.set(m), 'Put back'))}>Remove</Btn>
                </Head>
              )}
            </View>
          ))}
        </>
      )}
      <View style={s.two}>
        {changePin && <Btn style={s.half} onPress={changePin}>Change PIN</Btn>}
        {backend.signOut && <Btn style={s.half} onPress={() => backend.signOut!()}>{backend.sample ? 'Go to sign in' : 'Sign out'}</Btn>}
      </View>
      <Check first choice checked={reads} title="Google may read my photos and recordings" detail={reads ? 'Turn it off, and you type everything yourself' : 'Off. The app asks you again when you use them'}
        onChange={() => { allowReader(!reads); setReads(!reads) }} />
      <PageLinks />
      {!backend.sample && <DeleteAccount alone={backend.role === 'admin' && !!members && !members.some((m) => m.role === 'admin' && m.email !== backend.email)} />}
    </Sheet>
  )
}

const Who = ({ person }: { person: Person }) => (
  <View>
    <T bold>{person.name || person.email}</T>
    {person.name !== '' && person.name !== person.email && <T small tone="muted">{person.email}</T>}
  </View>
)
