import { Linking, View } from 'react-native'
import { LinkBtn } from './ui'

const SITE = 'https://missmilolocuisine.web.app'

/** Pages that everyone can read without signing in. They are in public/. */
export const PageLinks = () => (
  <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
    <LinkBtn onPress={() => Linking.openURL(`${SITE}/privacy/`)}>Privacy</LinkBtn>
    <LinkBtn onPress={() => Linking.openURL(`${SITE}/support/`)}>Help</LinkBtn>
  </View>
)
