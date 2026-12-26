import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Gate } from './Gate'

export const Root = () => (
  <SafeAreaProvider>
    <StatusBar style="light" />
    <Gate />
  </SafeAreaProvider>
)
