import { useEffect, useState } from 'react'
import { Linking, Platform } from 'react-native'
import type { Ctx } from './App'
import { BusinessForm } from './BusinessForm'
import { coverText, emailLink, whatsappLink, type DocKind } from './messages'
import { makePdf, pdfName } from './pdf'
import { canShare, openFile, saveFile, shareFile } from './platform/share-file'
import type { Job } from './types'
import { Btn, Field, LinkBtn, s, Sheet, T, Two } from './ui'

const PHONE_APP = Platform.OS !== 'web'

/** Makes the PDF, shows it, and hands it to WhatsApp, email or another app. */
export function SendSheet({ kind, job, ctx, onClose }: { kind: DocKind; job: Job; ctx: Ctx; onClose: () => void }) {
  const { entries, packages, business: details } = ctx.rows
  const business = details.find((b) => b.id === 'main')
  const [pdf, setPdf] = useState<Uint8Array>()
  const [text, setText] = useState(() => coverText(kind, job, entries))
  const [phone, setPhone] = useState(job.phone ?? '')
  const [email, setEmail] = useState(job.email ?? '')
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const name = pdfName(kind, job)

  // Made before a button is tapped, because browsers only share right after a tap.
  useEffect(() => {
    let gone = false
    makePdf({ kind, job, entries, packages, business, today: ctx.today })
      .then((bytes) => { if (!gone) setPdf(bytes) }, () => { if (!gone) setError('The PDF could not be made. Close this and try again.') })
    return () => { gone = true }
  }, [kind, job, entries, packages, business, ctx.today])

  const run = async (work: () => unknown, problem: string) => {
    setError('')
    try { await work() } catch { setError(problem) }
  }
  const message = (link: string, app: string) => run(() => {
    if (!PHONE_APP && pdf && !share) { saveFile(pdf, name); setSaved(true) }
    // A new browser tab would stay behind empty for an email link.
    if (!PHONE_APP && link.startsWith('mailto:')) window.location.href = link
    else return Linking.openURL(link)
  }, `${app} could not be opened on this device.`)
  const share = !!pdf && canShare(pdf, name)

  if (editing) {
    return <BusinessForm business={business} onClose={() => setEditing(false)} onSave={(b) => { ctx.save('business', b); setEditing(false) }} />
  }
  return (
    <Sheet title={`Send the ${kind.toLowerCase()}`} onClose={onClose}>
      <Two>
        <Btn style={s.half} disabled={!pdf} onPress={() => pdf && run(() => openFile(pdf, name), 'The PDF could not be opened.')}>See the PDF</Btn>
        {!PHONE_APP && <Btn style={s.half} disabled={!pdf} onPress={() => pdf && saveFile(pdf, name)}>Save the PDF</Btn>}
      </Two>
      {ctx.admin && <LinkBtn onPress={() => setEditing(true)}>{business ? 'Change your details on the PDF' : 'Add your phone and how to pay to the PDF'}</LinkBtn>}
      {share && (
        <>
          <Btn gold onPress={() => pdf && run(() => shareFile(pdf, name, text), 'The PDF could not be shared on this device.')}>Send the PDF</Btn>
          <T small tone="muted">Pick WhatsApp, email or another app, then pick the customer. The PDF is attached. The buttons below send only the message.</T>
        </>
      )}
      <Field id="message" label="Message, change it if you want" multiline value={text} onChangeText={setText} look={{ minHeight: 190 }} />
      <Two>
        <Field id="send-phone" label="WhatsApp number" style={s.half} inputMode="tel" value={phone} onChangeText={setPhone} />
        <Field id="send-email" label="Email" style={s.half} inputMode="email" autoCapitalize="none" value={email} onChangeText={setEmail} />
      </Two>
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        <Btn gold={!share} style={s.half} disabled={!pdf} onPress={() => message(whatsappLink(phone, text), 'WhatsApp')}>WhatsApp</Btn>
        <Btn gold={!share} style={s.half} disabled={!pdf} onPress={() => message(emailLink(email, `${kind} from Miss Milolo Cuisine`, text), 'Email')}>Email</Btn>
      </Two>
      {!share && (
        <T small tone={saved ? 'warn' : 'muted'} role="status">
          {saved
            ? `The PDF "${name}" is in your Downloads. Drag it into the message before you press send.`
            : 'The PDF is saved in your Downloads and the message opens. Drag the PDF into the message, then press send.'}
        </T>
      )}
      <T small tone="muted">Numbers outside the US need the country code, like +243.</T>
    </Sheet>
  )
}
