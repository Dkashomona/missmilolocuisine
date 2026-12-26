import { LinearGradient } from 'expo-linear-gradient'
import { createContext, useContext, useEffect, useState, type ReactNode, type Ref } from 'react'
import {
  Image, ImageBackground, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputInstance, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Text as SvgText } from 'react-native-svg'

/** Spelled as on the logo. */
export const SLOGAN = 'Tolambaka kaka'

/** The style of the Mistore sign-in: northern lights, glass cards, raised keys, gold for the main button. */
export const color = {
  bg: '#0f2029',
  card: '#132c38e8',
  sheet: '#16313e',
  text: '#fbf3dc',
  muted: '#b6cdd0',
  faint: '#7f9aa0',
  border: '#7ff0dc40',
  glow: '#7ff0dc',
  gold: '#f0c465',
  onGold: '#1e1505',
  danger: '#ff9d94',
  warn: '#f7c04a',
  good: '#7ff0b8',
  dark: '#0a1a22',
}
const FONT = Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined
const KEY = ['#484852', '#2d2d36'] as const
const GOLD = ['#fae3a4', '#d9a23a'] as const

export const inputLook = {
  color: color.text, backgroundColor: color.dark, borderColor: color.border, borderWidth: 1, borderRadius: 10,
  minHeight: 46, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16,
} as const

type Tone = 'muted' | 'good' | 'danger' | 'warn' | 'gold'
export function T({ tone, small, bold, h1, h2, num, center, style, ...rest }: TextProps & {
  tone?: Tone; small?: boolean; bold?: boolean; h1?: boolean; h2?: boolean; num?: boolean; center?: boolean
}) {
  return (
    <Text accessibilityRole={h1 || h2 ? 'header' : undefined} {...rest} style={[
      { color: tone ? color[tone] : color.text, fontSize: small ? 14 : 16, lineHeight: small ? 20 : 23 },
      bold && { fontWeight: '700' },
      h2 && { fontSize: 17, fontWeight: '700' },
      h1 && { fontSize: 24, lineHeight: 30, fontWeight: '800' },
      num && { fontVariant: ['tabular-nums'], fontWeight: '700' },
      center && { textAlign: 'center' },
      style,
    ]} />
  )
}

/** A raised key. Gold is for the main action. */
export function Btn({ children, gold, danger, big, disabled, onPress, label, style, id }: {
  children: string; gold?: boolean; danger?: boolean; big?: boolean; disabled?: boolean; onPress: () => void; label?: string; style?: StyleProp<ViewStyle>; id?: string
}) {
  return (
    <Pressable id={id} accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [
        { borderRadius: big ? 16 : 12, backgroundColor: gold ? '#855a10' : '#09090c', paddingBottom: pressed ? 1 : 4, marginTop: pressed ? 3 : 0, opacity: disabled ? 0.45 : 1 },
        gold && !disabled && { boxShadow: '0 4px 16px #f0c46533' },
        style,
      ]}>
      <LinearGradient colors={gold ? GOLD : KEY} style={{ borderRadius: big ? 16 : 12, minHeight: big ? 54 : 44, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: gold ? color.onGold : danger ? color.danger : color.text, fontWeight: big ? '800' : '700', fontSize: big ? 22 : 16, textAlign: 'center' }}>{children}</Text>
      </LinearGradient>
    </Pressable>
  )
}

export const LinkBtn = ({ children, onPress }: { children: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
    <T tone="gold" bold center>{children}</T>
  </Pressable>
)

export function Aurora({ dim, children }: { dim?: boolean; children: ReactNode }) {
  return (
    <ImageBackground source={require('../assets/aurora.jpg')} resizeMode="cover" style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ flex: 1, backgroundColor: dim ? '#0b1a22a6' : undefined }}>{children}</View>
    </ImageBackground>
  )
}

export function Logo() {
  return (
    <View style={s.line}>
      <Image source={require('../assets/logo-face.jpg')} style={{ width: 44, height: 44, borderRadius: 12 }} />
      <View>
        <Text style={{ color: color.text, fontSize: 20, lineHeight: 23, fontWeight: '800' }}>Miss Milolo</Text>
        <Text style={{ color: color.gold, fontSize: 13, fontWeight: '600' }}>{SLOGAN}</Text>
      </View>
    </View>
  )
}

/** The card people see before the app opens. */
export function Glass({ children }: { children: ReactNode }) {
  const safe = useSafeAreaInsets()
  return (
    <Aurora>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingTop: 16 + safe.top, paddingBottom: 16 + safe.bottom }}>
          <LinearGradient colors={['#35566af2', '#1c4a50ee', '#14202ef5']} locations={[0, 0.45, 1]} start={{ x: 0.1, y: 0 }} end={{ x: 0.6, y: 1 }}
            style={{ width: '100%', maxWidth: 360, alignSelf: 'center', borderWidth: 2, borderColor: color.glow, borderRadius: 26, boxShadow: '0 0 28px #7ff0dc80', padding: 20, gap: 14 }}>
            <View style={[s.line, { gap: 14 }]}>
              <View style={{ borderRadius: 20, backgroundColor: '#3d0000', paddingBottom: 4 }}>
                <Image source={require('../assets/logo.jpg')} accessibilityLabel="Miss Milolo Cuisine logo" style={{ width: 104, height: 104, borderRadius: 20 }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: color.text, fontSize: 19, lineHeight: 24, fontWeight: '700' }}>Miss Milolo Cuisine</Text>
                <Text style={{ color: color.gold, fontSize: 15, fontWeight: '700', marginTop: 4 }}>{SLOGAN}</Text>
              </View>
            </View>
            {children}
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>
    </Aurora>
  )
}

export const Card = ({ title, children, style }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.card, style]}>
    {title && <T h2>{title}</T>}
    {children}
  </View>
)

/** Remembers which cards are open while the app runs. */
const folds = new Map<string, boolean>()

/** A card that opens and closes when its title is tapped. The note stays visible when it is closed. */
export function Fold({ title, note, closed, children }: { title: string; note?: string; closed?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(folds.get(title) ?? !closed)
  return (
    <View style={[s.card, { paddingVertical: 4 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={open} accessibilityState={{ expanded: open }}
        onPress={() => { folds.set(title, !open); setOpen(!open) }} style={[s.between, { minHeight: 46 }]}>
        <T h2 style={{ flex: 1 }}>{title}</T>
        {note && <T small tone="muted">{note}</T>}
        <T tone="gold" bold>{open ? '▴' : '▾'}</T>
      </Pressable>
      {open && <View style={{ gap: 10, paddingBottom: 10 }}>{children}</View>}
    </View>
  )
}
export const Two = ({ children }: { children: ReactNode }) => <View style={s.two}>{children}</View>
export const Head = ({ children }: { children: ReactNode }) => <View style={s.between}>{children}</View>
export const Pill = ({ children }: { children: string }) => (
  <View style={s.pill}><Text style={{ color: color.text, fontSize: 13, fontWeight: '600' }}>{children}</Text></View>
)

/** One line in a list. The first line has no border above it. */
export function Row({ first, title, detail, right, onPress, faded }: {
  first?: boolean; title: string; detail?: string; right: ReactNode; onPress?: () => void; faded?: boolean
}) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => [s.row, !first && s.above, { opacity: pressed ? 0.6 : faded ? 0.6 : 1 }]}>
      <View style={{ flex: 1 }}>
        <T bold>{title}</T>
        {detail ? <T small tone="muted">{detail}</T> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>{right}</View>
    </Pressable>
  )
}

export function Check({ first, checked, title, detail, late, choice, onChange }: {
  first?: boolean; checked: boolean; title: string; detail: string; late?: boolean; /** A choice, not a task: it is not crossed out. */ choice?: boolean; onChange: () => void
}) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} aria-checked={checked} accessibilityLabel={title} onPress={onChange} style={[s.line, { minHeight: 52, gap: 12, paddingVertical: 6 }, !first && s.above]}>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: color.gold, backgroundColor: checked ? color.gold : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {checked && <Text style={{ color: color.onGold, fontWeight: '800', fontSize: 14, lineHeight: 18 }}>✓</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <T bold tone={checked && !choice ? 'muted' : undefined} style={checked && !choice && { textDecorationLine: 'line-through' }}>{title}</T>
        <T small tone={late ? 'danger' : 'muted'}>{detail}</T>
      </View>
    </Pressable>
  )
}

/** Something that shows more when it is tapped. Without onPress it is only shown. */
export const Open = ({ label, onPress, style, children }: { label: string; onPress?: () => void; style?: StyleProp<ViewStyle>; children: ReactNode }) =>
  onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [{ minHeight: 44, opacity: pressed ? 0.6 : 1 }, style]}>{children}</Pressable>
  ) : (
    <View style={style}>{children}</View>
  )

export const Facts = ({ rows }: { rows: { name: string; value: string; tone?: Tone; onPress?: () => void }[] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
    {rows.map((r) => (
      <Open key={r.name} label={`${r.name}, ${r.value}`} onPress={r.onPress} style={{ flexGrow: 1, flexBasis: 130 }}>
        <T small tone="muted">{r.name}{r.onPress && <T small tone="gold"> ›</T>}</T>
        <T num tone={r.tone}>{r.value}</T>
      </Open>
    ))}
  </View>
)

/** Set while the PIN lock is up, so an open form hides under it without losing what was typed. */
export const Locked = createContext(false)

/** iPhones refuse to open a sheet while another one is still closing. */
let closedAt = 0
function useTurn() {
  const [ready, setReady] = useState(Platform.OS !== 'ios')
  useEffect(() => {
    const wait = Platform.OS === 'ios' && Date.now() - closedAt < 500 ? 450 : 0
    const timer = setTimeout(() => setReady(true), wait)
    return () => {
      clearTimeout(timer)
      closedAt = Date.now()
    }
  }, [])
  return ready
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const safe = useSafeAreaInsets()
  const locked = useContext(Locked)
  const ready = useTurn()
  return (
    <Modal visible={ready && !locked} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: '#0009', paddingTop: 24 + safe.top }}>
        <View accessibilityLabel={title} style={s.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, padding: 16, paddingBottom: 16 + safe.bottom }}>
            <Head><T h2>{title}</T><Btn onPress={onClose}>Close</Btn></Head>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export const Labeled = ({ label, children, style }: { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ gap: 4 }, style]}><T small tone="muted">{label}</T>{children}</View>
)

export const Field = ({ label, style, look, ...rest }: Omit<TextInputProps, 'style'> & { ref?: Ref<TextInputInstance>; label: string; style?: StyleProp<ViewStyle>; look?: StyleProp<TextStyle> }) => (
  <Labeled label={label} style={style}>
    <TextInput accessibilityLabel={label} placeholderTextColor={color.faint} keyboardAppearance="dark" {...rest}
      style={[inputLook, rest.multiline && { minHeight: 88, textAlignVertical: 'top' }, look]} />
  </Labeled>
)

/** Opens in place, so it works the same on every phone. */
export function Select({ id, label, options, value, onPick, style }: {
  id: string; label: string; options: { value: string; name: string }[]; value: string; onPick: (v: string) => void; style?: StyleProp<ViewStyle>
}) {
  const [open, setOpen] = useState(false)
  const now = options.find((o) => o.value === value)?.name ?? ''
  return (
    <Labeled label={label} style={style}>
      <Pressable id={id} accessibilityRole="button" accessibilityLabel={`${label}, ${now}`} aria-expanded={open} onPress={() => setOpen(!open)} style={[inputLook, s.between]}>
        <T style={{ flex: 1 }} numberOfLines={1}>{now}</T><T tone="gold">{open ? '▴' : '▾'}</T>
      </Pressable>
      {open && (
        <View style={{ backgroundColor: color.dark, borderRadius: 10, borderWidth: 1, borderColor: color.border }}>
          {options.map((o, i) => (
            <Pressable key={o.value} accessibilityRole="button" onPress={() => { onPick(o.value); setOpen(false) }} style={[{ minHeight: 46, justifyContent: 'center', paddingHorizontal: 12 }, i > 0 && s.above]}>
              <T bold={o.value === value} tone={o.value === value ? 'gold' : undefined}>{o.name}</T>
            </Pressable>
          ))}
        </View>
      )}
    </Labeled>
  )
}

export function Chips<V extends string>({ label, options, value, onPick }: {
  label: string; options: readonly V[]; value: V; onPick: (v: V) => void
}) {
  return (
    <Labeled label={label}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => <Btn key={o} gold={o === value} onPress={() => onPick(o)}>{o}</Btn>)}
      </View>
    </Labeled>
  )
}

export function Segments<V extends string>({ options, value, onPick, label, small }: {
  label: string; options: readonly V[]; value: V; onPick: (v: V) => void; small?: boolean
}) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: color.dark, borderRadius: 12, padding: 4 }}>
      {options.map((o) => (
        <Pressable key={o} accessibilityRole="button" aria-pressed={o === value} accessibilityState={{ selected: o === value }} onPress={() => onPick(o)}
          style={{ flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: o === value ? '#3a3a44' : undefined }}>
          <T bold small={small} center tone={o === value ? undefined : 'muted'}>{o}</T>
        </Pressable>
      ))}
    </View>
  )
}

export function Bars<N extends string>({ rows, format, onOpen }: { rows: [N, number][]; format: (n: number) => string; onOpen?: (name: N) => void }) {
  const max = Math.max(...rows.map((r) => r[1]), 1)
  return (
    <View style={{ gap: 10 }}>
      {rows.map(([name, n]) => (
        <Open key={name} label={`${name}, ${format(n)}`} onPress={onOpen && (() => onOpen(name))} style={{ gap: 4 }}>
          <Head><T>{name}{onOpen && <T tone="gold"> ›</T>}</T><T num>{format(n)}</T></Head>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: color.dark, overflow: 'hidden' }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: color.gold, width: `${(n / max) * 100}%` }} />
          </View>
        </Open>
      ))}
    </View>
  )
}

/** Share of sales that was spent (gold) and kept (green). */
export function Ring({ sold, spent }: { sold: number; spent: number }) {
  const used = sold ? Math.min(1, spent / sold) : spent ? 1 : 0
  const length = 2 * Math.PI * 46
  const kept = sold ? Math.round((1 - spent / sold) * 100) : 0
  const none = !sold && !spent
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={none ? 'No money recorded' : sold ? `${kept}% of sales kept` : 'Only expenses so far'}>
      <Svg width={112} height={112} viewBox="0 0 112 112">
        <Circle cx={56} cy={56} r={46} fill="none" strokeWidth={13} stroke={none ? '#ffffff26' : color.good} />
        {used > 0 && <Circle cx={56} cy={56} r={46} fill="none" strokeWidth={13} stroke={color.gold} strokeDasharray={`${used * length} ${length}`} transform="rotate(-90 56 56)" />}
        <SvgText x={56} y={sold ? 55 : 61} textAnchor="middle" fill={color.text} fontFamily={FONT} fontSize={22} fontWeight="800">{sold ? `${kept}%` : '–'}</SvgText>
        {sold > 0 && <SvgText x={56} y={72} textAnchor="middle" fontFamily={FONT} fill={color.muted} fontSize={13}>kept</SvgText>}
      </Svg>
    </View>
  )
}

export const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  two: { flexDirection: 'row', gap: 12, alignItems: 'stretch' },
  half: { flex: 1 },
  card: { backgroundColor: color.card, borderWidth: 1, borderColor: color.border, borderRadius: 14, padding: 14, gap: 10 },
  pill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 2, backgroundColor: color.dark },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingVertical: 8 },
  above: { borderTopWidth: 1, borderTopColor: color.border },
  sheet: { width: '100%', maxWidth: 560, flexShrink: 1, backgroundColor: color.sheet, borderWidth: 1.5, borderColor: color.border, borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
})
