import type { ReactNode } from 'react'
import { View } from 'react-native'
import { addMonths, monthWeeks } from './calendar'
import { unitName } from './dates'
import { Btn, Head, T } from './ui'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** One month with arrows. The caller draws each day. */
export function MonthGrid({ month, onMonth, children }: { month: string; onMonth: (first: string) => void; children: (day: string) => ReactNode }) {
  return (
    <>
      <Head>
        <Btn label="Month before" onPress={() => onMonth(addMonths(month, -1))}>‹</Btn>
        <T bold aria-live="polite">{unitName('Month', [month, month])}</T>
        <Btn label="Next month" onPress={() => onMonth(addMonths(month, 1))}>›</Btn>
      </Head>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {WEEKDAYS.map((w) => <T key={w} center tone="muted" style={{ flex: 1, fontSize: 12, lineHeight: 16 }}>{w}</T>)}
        </View>
        {monthWeeks(month).map((week, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 4 }}>
            {week.map((d, k) => <View key={d ?? k} style={{ flex: 1 }}>{d && children(d)}</View>)}
          </View>
        ))}
      </View>
    </>
  )
}
