import { useState } from 'react'
import { Linking, Platform } from 'react-native'
import { emailLink, quoteText, receiptText, whatsappLink } from './messages'
import type { Entry, Job } from './types'
import { Btn, Field, s, Sheet, T, Two } from './ui'

/** Shows the message first, so it can be changed before it goes to the customer. */
export function SendSheet({ what, job, entries, onClose }: { what: 'quote' | 'receipt'; job: Job; entries: Entry[]; onClose: () => void }) {
  const [text, setText] = useState(() => (what === 'quote' ? quoteText : receiptText)(job, entries))
  const [phone, setPhone] = useState(job.phone ?? '')
  const [email, setEmail] = useState(job.email ?? '')
  const [error, setError] = useState('')
  const subject = `${what === 'quote' ? 'Catering quote' : 'Receipt'} from Miss Milolo Cuisine`

  const open = async (link: string, app: string) => {
    setError('')
    try {
      // A new browser tab would stay behind empty for an email link.
      if (Platform.OS === 'web' && link.startsWith('mailto:')) window.location.href = link
      else await Linking.openURL(link)
    } catch {
      setError(`${app} could not be opened on this device.`)
    }
  }
  return (
    <Sheet title={what === 'quote' ? 'Send the quote' : 'Send the receipt'} onClose={onClose}>
      <Field id="message" label="Message, change it if you want" multiline value={text} onChangeText={setText} look={{ minHeight: 280 }} />
      <Two>
        <Field id="send-phone" label="WhatsApp number" style={s.half} inputMode="tel" value={phone} onChangeText={setPhone} />
        <Field id="send-email" label="Email" style={s.half} inputMode="email" autoCapitalize="none" value={email} onChangeText={setEmail} />
      </Two>
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        <Btn gold style={s.half} onPress={() => open(whatsappLink(phone, text), 'WhatsApp')}>WhatsApp</Btn>
        <Btn gold style={s.half} onPress={() => open(emailLink(email, subject, text), 'Email')}>Email</Btn>
      </Two>
      <T small tone="muted">WhatsApp or your email opens with the message ready. You press send there. Numbers outside the US need the country code, like +243.</T>
    </Sheet>
  )
}
