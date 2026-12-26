import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'

const LONGEST = 1800

/** Takes or picks a receipt picture and shrinks it, so it uploads fast and stays readable. Null when the person backs out. */
export async function getPhoto(from: 'camera' | 'library'): Promise<string | null> {
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error('camera')
  const result = await (from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 1 })
  if (result.canceled) return null
  const { uri, width, height } = result.assets[0]
  const work = ImageManipulator.manipulate(uri)
  if (Math.max(width, height) > LONGEST) work.resize(width > height ? { width: LONGEST } : { height: LONGEST })
  const saved = await (await work.renderAsync()).saveAsync({ compress: 0.82, format: SaveFormat.JPEG })
  return saved.uri
}
