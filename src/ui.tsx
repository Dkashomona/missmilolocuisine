import { LinearGradient } from 'expo-linear-gradient'
import { createContext, useContext, useEffect, useState, type ReactNode, type Ref } from 'react'
import {
  AccessibilityInfo, Animated, Easing, Image, ImageBackground, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View,
  type StyleProp, type TextInputInstance, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg'

/** Spelled as on the logo. */
export const SLOGAN = 'Tolambaka kaka'

/** Every colour of the app. The northern lights are only behind the sign-in and the PIN; inside, the background is plain so the numbers stand out.
 * Teal is for what can be pressed or is picked, and gold is only for the logo name and the money count. */
export const color = {
  bg: '#0d1a21',
  bar: '#11222b',
  card: '#152831',
  sheet: '#152831',
  foot: '#11222b',
  picked: '#2b434e',
  text: '#fbf3dc',
  muted: '#b6cdd0',
  faint: '#7f9aa0',
  line: '#ffffff17',
  edge: '#ffffff2b',
  soft: '#ffffff12',
  goldEdge: '#f0c46573',
  dangerEdge: '#ff9d9466',
  mainSoft: '#6fdccb26',
  glow: '#7ff0dc',
  main: '#6fdccb',
  onMain: '#04211d',
  spent: '#8fb1ff',
  gold: '#f0c465',
  danger: '#ff9d94',
  warn: '#ffb27d',
  good: '#7ff0b8',
  dark: '#0a141a',
  badge: '#c62828',
  white: '#ffffff',
  veil: '#040b0fcc',
  shade: '#000000a6',
  keyEdge: '#0a1419',
  keyMainEdge: '#1c5f55',
}
const FONT = Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined
const KEY = ['#37505b', '#253a44'] as const
const KEY_MAIN = ['#8ceadb', '#4bb9a8'] as const

export const inputLook = {
  color: color.text, backgroundColor: color.dark, borderColor: color.edge, borderWidth: 1, borderRadius: 10,
  minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16,
} as const

type Tone = 'muted' | 'good' | 'danger' | 'warn' | 'main'
export function T({ tone, small, bold, h1, h2, num, center, style, ...rest }: TextProps & {
  tone?: Tone; small?: boolean; bold?: boolean; h1?: boolean; h2?: boolean; num?: boolean; center?: boolean
}) {
  return (
    <Text accessibilityRole={h1 || h2 ? 'header' : undefined} {...rest} style={[
      { color: tone ? color[tone] : color.text, fontSize: small ? 14 : 16, lineHeight: small ? 20 : 23 },
      bold && { fontWeight: '700' },
      h2 && { fontSize: 17, fontWeight: '700' },
      h1 && { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.4 },
      num && { fontVariant: ['tabular-nums'], fontWeight: '700' },
      center && { textAlign: 'center' },
      style,
    ]} />
  )
}

/** A flat button; `main` is for the main action. `big` is a raised key of the PIN pad. */
export function Btn({ children, main, danger, big, disabled, onPress, label, style, id }: {
  children: string; main?: boolean; danger?: boolean; big?: boolean; disabled?: boolean; onPress: () => void; label?: string; style?: StyleProp<ViewStyle>; id?: string
}) {
  const ink = main ? color.onMain : danger ? color.danger : color.text
  const press = { id, accessibilityRole: 'button', accessibilityLabel: label, disabled, onPress } as const
  if (big) {
    return (
      <Pressable {...press} style={({ pressed }) => [{ borderRadius: 16, backgroundColor: main ? color.keyMainEdge : color.keyEdge, paddingBottom: pressed ? 1 : 4, marginTop: pressed ? 3 : 0, opacity: disabled ? 0.45 : 1 }, style]}>
        <LinearGradient colors={main ? KEY_MAIN : KEY} style={{ borderRadius: 16, minHeight: 54, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: ink, fontWeight: '800', fontSize: 22, textAlign: 'center' }}>{children}</Text>
        </LinearGradient>
      </Pressable>
    )
  }
  return (
    <Pressable {...press} style={({ pressed }) => [s.btn, main ? { backgroundColor: color.main, borderColor: color.main } : danger && { borderColor: color.dangerEdge }, { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }, style]}>
      <Text style={{ color: ink, fontWeight: '700', fontSize: 16, textAlign: 'center' }}>{children}</Text>
    </Pressable>
  )
}

export const LinkBtn = ({ children, onPress }: { children: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
    <T tone="main" bold center>{children}</T>
  </Pressable>
)

/** The northern lights, behind the sign-in and the PIN. */
function Aurora({ children }: { children: ReactNode }) {
  return (
    <ImageBackground source={require('../assets/aurora.jpg')} resizeMode="cover" style={{ flex: 1, backgroundColor: color.bg }}
      // A browser would keep the size of the picture itself, which is smaller than a big screen.
      imageStyle={{ width: '100%', height: '100%' }}>
      {children}
    </ImageBackground>
  )
}

/** From this width on, a page has two columns. */
const LAPTOP = 1000
export const PAGE = 1400
export const useLaptop = () => useWindowDimensions().width >= LAPTOP

/** Two parts of a page: next to each other on a laptop, one after the other on a phone. */
export function Columns({ left, right }: { left: ReactNode; right: ReactNode }) {
  const laptop = useLaptop()
  const part = [{ gap: 12 }, laptop && { flex: 1, minWidth: 0 }]
  return (
    <View style={laptop ? { flexDirection: 'row', alignItems: 'flex-start', gap: 16 } : { gap: 12 }}>
      <View style={part}>{left}</View>
      <View style={part}>{right}</View>
    </View>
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
            style={{ width: '100%', maxWidth: 360, alignSelf: 'center', borderWidth: 1, borderColor: color.edge, borderRadius: 26, boxShadow: `0 24px 60px ${color.shade}`, padding: 20, gap: 14 }}>
            <View style={[s.line, { gap: 14 }]}>
              <Image source={require('../assets/logo.jpg')} accessibilityLabel="Miss Milolo Cuisine logo" style={{ width: 104, height: 104, borderRadius: 20 }} />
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
        <Drawing icon={open ? 'up' : 'down'} ink={color.muted} />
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
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: color.main, backgroundColor: checked ? color.main : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {checked && <Text style={{ color: color.onMain, fontWeight: '800', fontSize: 14, lineHeight: 18 }}>✓</Text>}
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

/** Says that a tap shows more. It stays on the line of the words before it. */
export const Go = ({ small }: { small?: boolean }) => <T small={small} style={{ color: color.faint }}> ›</T>

export const Facts = ({ rows, wide }: { /** For words and phone numbers, which need more room than amounts. */ wide?: boolean; rows: { name: string; value: string; tone?: Tone; onPress?: () => void }[] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
    {rows.map((r) => (
      <Open key={r.name} label={`${r.name}, ${r.value}`} onPress={r.onPress} style={{ flexGrow: 1, flexBasis: wide ? 130 : 96 }}>
        <T small tone="muted">{r.name}{r.onPress && <Go small />}</T>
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

/** What just happened, or is happening now. A sheet covers the app, so the sheet shows it too. */
export const Notice = createContext<ReactNode>(null)

/** A form or a list over the app: from the bottom on a phone, in the middle on a computer. `foot` always stays in view. */
export function Sheet({ title, sub, onClose, foot, children }: { title: string; sub?: string; onClose: () => void; foot?: ReactNode; children: ReactNode }) {
  const safe = useSafeAreaInsets()
  const locked = useContext(Locked)
  const notice = useContext(Notice)
  const ready = useTurn()
  const { width } = useWindowDimensions()
  const wide = width >= 700
  const bottom = wide ? 0 : safe.bottom
  return (
    <Modal visible={ready && !locked} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center', backgroundColor: color.veil, paddingTop: 24 + safe.top, paddingBottom: wide ? 24 : 0 }}>
        <View accessibilityLabel={title} style={[s.sheet, wide && s.sheetWide]}>
          <View style={s.sheetHead}>
            <View style={{ flex: 1 }}>
              <T h2 style={{ fontSize: 19, lineHeight: 25 }}>{title}</T>
              {sub ? <T small tone="muted" numberOfLines={1}>{sub}</T> : null}
            </View>
            <IconBtn icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16, padding: 20, paddingBottom: 20 + (foot ? 0 : bottom) }}>{children}</ScrollView>
          {foot && <View style={[s.sheetFoot, { paddingBottom: 14 + bottom }]}>{foot}</View>}
        </View>
      </KeyboardAvoidingView>
      {notice}
    </Modal>
  )
}

/** The buttons at the bottom of a form. Delete asks once more. */
export function Actions({ error, busy, ask, onCancel, onSave, onDelete }: {
  error?: string; busy?: boolean; ask?: string; onCancel: () => void; onSave: () => void; onDelete?: () => void
}) {
  const [sure, setSure] = useState(false)
  if (sure && onDelete) return <Sure ask={ask} onNo={() => setSure(false)} onYes={onDelete} />
  return (
    <View style={{ gap: 10 }}>
      {error ? <T tone="danger" role="alert">{error}</T> : null}
      <View style={s.line}>
        {onDelete && <Flat danger disabled={busy} onPress={() => setSure(true)}>Delete</Flat>}
        <View style={{ flex: 1 }} />
        <Flat disabled={busy} onPress={onCancel}>Cancel</Flat>
        <Btn main style={{ minWidth: 120 }} disabled={busy} onPress={onSave}>Save</Btn>
      </View>
    </View>
  )
}

export const Sure = ({ ask = 'Delete this?', onYes, onNo }: { ask?: string; onYes: () => void; onNo: () => void }) => (
  <View role="alert" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
    <T bold style={{ flexGrow: 1, flexShrink: 1, flexBasis: ask.length > 20 ? '100%' : 'auto' }}>{ask}</T>
    <Flat onPress={onNo}>Keep it</Flat>
    <Flat danger onPress={onYes}>Yes, delete</Flat>
  </View>
)

/** Edit and Delete under one line of a list. Delete asks first. */
export function LineTools({ what, ask, onEdit, onDelete }: { what: string; ask?: string; onEdit: () => void; onDelete?: () => void }) {
  const [sure, setSure] = useState(false)
  if (sure) return <View style={{ paddingBottom: 10 }}><Sure ask={ask} onNo={() => setSure(false)} onYes={() => { setSure(false); onDelete?.() }} /></View>
  return (
    <View style={{ flexDirection: 'row', gap: 18, marginTop: -12, marginBottom: -2 }}>
      <Small icon="edit" ink={color.muted} label={`Edit ${what}`} onPress={onEdit}>Edit</Small>
      {onDelete && <Small icon="trash" ink={color.muted} label={`Delete ${what}`} onPress={() => setSure(true)}>Delete</Small>}
    </View>
  )
}

const Small = ({ icon, ink, label, onPress, children }: { icon: Icon; ink: string; label: string; onPress: () => void; children: string }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
    <Drawing icon={icon} ink={ink} size={16} /><T small bold style={{ color: ink }}>{children}</T>
  </Pressable>
)

/** A quiet button with a thin line around it. `round` is for a word to pick, `on` for the picked one. */
export function Flat({ children, danger, disabled, round, on, label, icon, onPress, style, id }: {
  children: string; danger?: boolean; disabled?: boolean; round?: boolean; on?: boolean; label?: string; icon?: Icon; onPress: () => void; style?: StyleProp<ViewStyle>; id?: string
}) {
  const ink = on ? color.main : danger ? color.danger : color.text
  return (
    <Pressable id={id} accessibilityRole="button" accessibilityLabel={label} aria-pressed={round ? !!on : undefined} accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.flat, round && s.chip, danger && { borderColor: color.dangerEdge }, on && { borderColor: color.main, backgroundColor: color.mainSoft }, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }, style]}>
      {icon && <Drawing icon={icon} ink={ink} />}
      <Text style={{ color: ink, fontWeight: '600', fontSize: 15, textAlign: 'center', flexShrink: 1 }}>{children}</Text>
    </Pressable>
  )
}

const ICONS = {
  home: 'M4 11l8-7l8 7v9h-5.5v-6h-5v6H4z',
  dish: 'M3 18h18M5 15a7 7 0 0 1 14 0zM12 8V6',
  truck: 'M3 6h11v10.5H3zM14 10h4l3 3.5v3h-7zM7.5 16.5a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 0 0 0-3.6zM17 16.5a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 0 0 0-3.6z',
  store: 'M5 11v9h14v-9M4 4h16l1 5a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0zM10 20v-5h4v5',
  chart: 'M4 20h16M7 16v-4M12 16V5M17 16V9',
  down: 'M6 9.5l6 6l6-6',
  up: 'M6 14.5l6-6l6 6',
  close: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM16 16l5 5',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9h8M8 12h8M8 15h5',
  photo: 'M4 6h16v13H4zM4 16l5-5l4 4l2-2l5 5M15.5 9.5h.01',
  camera: 'M4 7.5h3.5L9 5h6l1.5 2.5H20V19H4zM12 9.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 0 0 0-6.4z',
  plus: 'M12 5v14M5 12h14',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6',
  send: 'M12 20V5M5.5 11.5L12 5l6.5 6.5',
} as const
export type Icon = keyof typeof ICONS
export const Drawing = ({ icon, ink = color.text, size = 19 }: { icon: Icon; ink?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS[icon]} fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
)
export const IconBtn = ({ icon, label, ink, onPress }: { icon: Icon; label: string; ink?: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: color.soft, opacity: pressed ? 0.6 : 1 })}>
    <Drawing icon={icon} ink={ink} />
  </Pressable>
)

/** Turns over while the app works. It stays still for people who asked their device for less motion. */
export function Hourglass({ size = 44 }: { size?: number }) {
  const [turn] = useState(() => new Animated.Value(0))
  useEffect(() => {
    let gone = false
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(450),
      Animated.timing(turn, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }),
    ]))
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => { if (!less && !gone) loop.start() })
    return () => { gone = true; loop.stop() }
  }, [turn])
  return (
    <Animated.View aria-hidden style={{ width: size, height: size, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Path d="M14 8c0 9 7 11 7 16s-7 7-7 16h20c0-9-7-11-7-16s7-7 7-16z" fill="#7ff0dc26" stroke={color.glow} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M17.5 15h13c-1.5 4-5 5-6 8.5h-1c-1-3.5-4.5-4.5-6-8.5zM16.5 38c.8-5 5-6 7.5-8.5c2.5 2.5 6.7 3.5 7.5 8.5z" fill={color.main} />
        <Path d="M11 7h26M11 41h26" stroke={color.main} strokeWidth={4} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  )
}

/** The hourglass with words, inside a form or a card. */
export const Working = ({ children }: { children: string }) => (
  <View role="status" aria-live="polite" style={[s.line, { gap: 12, paddingVertical: 4 }]}><Hourglass size={36} /><T style={{ flex: 1 }}>{children}</T></View>
)

export const Labeled = ({ label, children, style }: { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ gap: 6 }, style]}><T small tone="muted" style={{ fontWeight: '500' }}>{label}</T>{children}</View>
)

export const Field = ({ label, style, look, ...rest }: Omit<TextInputProps, 'style'> & { ref?: Ref<TextInputInstance>; label: string; style?: StyleProp<ViewStyle>; look?: StyleProp<TextStyle> }) => (
  <Labeled label={label} style={style}>
    <TextInput accessibilityLabel={label} placeholderTextColor={color.faint} keyboardAppearance="dark" {...rest}
      // The website only knows the older name. Without it a late blur can take the cursor from the next field.
      blurOnSubmit={rest.submitBehavior === 'submit' ? false : undefined}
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
        <T style={{ flex: 1 }} numberOfLines={1}>{now}</T><Drawing icon={open ? 'up' : 'down'} ink={color.muted} />
      </Pressable>
      {open && (
        <View style={{ backgroundColor: color.dark, borderRadius: 10, borderWidth: 1, borderColor: color.edge }}>
          {options.map((o, i) => (
            <Pressable key={o.value} accessibilityRole="button" onPress={() => { onPick(o.value); setOpen(false) }} style={[{ minHeight: 46, justifyContent: 'center', paddingHorizontal: 12 }, i > 0 && s.above]}>
              <T bold={o.value === value} tone={o.value === value ? 'main' : undefined}>{o.name}</T>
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
        {options.map((o) => <Flat key={o} round on={o === value} onPress={() => onPick(o)}>{o}</Flat>)}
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
          style={{ flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: o === value ? color.picked : undefined }}>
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
          <Head><T>{name}{onOpen && <Go />}</T><T num>{format(n)}</T></Head>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: color.dark, overflow: 'hidden' }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: color.main, width: `${(n / max) * 100}%` }} />
          </View>
        </Open>
      ))}
    </View>
  )
}

/** Share of sales that was spent (blue) and kept (green). */
export function Ring({ sold, spent }: { sold: number; spent: number }) {
  const used = sold ? Math.min(1, spent / sold) : spent ? 1 : 0
  const length = 2 * Math.PI * 46
  const kept = sold ? Math.round((1 - spent / sold) * 100) : 0
  const none = !sold && !spent
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={none ? 'No money recorded' : sold ? `${kept}% of sales kept` : 'Only expenses so far'}>
      <Svg width={112} height={112} viewBox="0 0 112 112">
        <Circle cx={56} cy={56} r={46} fill="none" strokeWidth={13} stroke={none ? color.edge : color.good} />
        {used > 0 && <Circle cx={56} cy={56} r={46} fill="none" strokeWidth={13} stroke={color.spent} strokeDasharray={`${used * length} ${length}`} transform="rotate(-90 56 56)" />}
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
  card: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: 14, padding: 16, gap: 10 },
  pill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 2, backgroundColor: color.dark },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingVertical: 8 },
  above: { borderTopWidth: 1, borderTopColor: color.line },
  sheet: { width: '100%', maxWidth: 540, flexShrink: 1, backgroundColor: color.sheet, borderWidth: 1, borderColor: color.line, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  sheetWide: { borderRadius: 20, boxShadow: `0 24px 70px ${color.shade}` },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.line },
  sheetFoot: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.foot },
  btn: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: color.edge, backgroundColor: color.soft, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  box: { borderWidth: 1, borderColor: color.line, borderRadius: 14, backgroundColor: color.card, padding: 16, gap: 10 },
  flat: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: color.edge, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: color.edge, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
})
