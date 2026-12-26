import { Platform, Pressable } from 'react-native'
import Svg, { Circle, Image, Rect, Text } from 'react-native-svg'
import { LOGO_JPG } from './logo-data'
import { HEIGHT, WIDTH, type Face, type Shape } from './pdf'

// The letters a phone or computer already has that look like the ones in the PDF.
const SANS = Platform.select({ web: 'Helvetica, Arial, sans-serif', ios: 'Helvetica', default: 'sans-serif' })
const SERIF = Platform.select({ web: "'Times New Roman', Times, serif", ios: 'Times New Roman', default: 'serif' })
const FACES: Record<Face, { fontFamily: string; fontWeight?: 'bold'; fontStyle?: 'italic' }> = {
  regular: { fontFamily: SANS },
  bold: { fontFamily: SANS, fontWeight: 'bold' },
  title: { fontFamily: SERIF, fontWeight: 'bold' },
  italic: { fontFamily: SERIF, fontWeight: 'bold', fontStyle: 'italic' },
}

function draw(shape: Shape, key: number) {
  const { x, y } = shape
  if (shape.is === 'text') {
    return <Text key={key} x={x} y={y} fontSize={shape.size} fill={shape.color} textAnchor={shape.right ? 'end' : 'start'} {...FACES[shape.face]}>{shape.text}</Text>
  }
  const { width, height } = shape
  if (shape.is === 'logo') return <Image key={key} x={x} y={y} width={width} height={height} href={`data:image/jpeg;base64,${LOGO_JPG}`} />
  if (shape.round) return <Circle key={key} cx={x + width / 2} cy={y + height / 2} r={width / 2} fill={shape.color} />
  return <Rect key={key} x={x} y={y} width={width} height={height} fill={shape.color} />
}

/** The first page of the PDF, drawn by the app, because many phones cannot show a PDF inside another screen. A tap opens the real one. */
export const PdfPreview = ({ page, label, onPress }: { page: Shape[]; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ width: '100%', aspectRatio: WIDTH / HEIGHT, backgroundColor: '#fff', borderRadius: 6, overflow: 'hidden' }}>
    <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>{page.map(draw)}</Svg>
  </Pressable>
)
