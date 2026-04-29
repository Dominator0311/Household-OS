import { Stack } from 'expo-router';
import { colors } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

export default function MoreLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.light.canvas },
        headerTitleStyle: { fontFamily: fontFamily.semibold },
        headerTintColor: colors.light.cobalt,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="orders" options={{ headerShown: true, title: 'My Orders' }} />
      <Stack.Screen name="staff" options={{ headerShown: true, title: 'Staff' }} />
      <Stack.Screen name="services" options={{ headerShown: true, title: 'Services' }} />
      <Stack.Screen name="vehicles" options={{ headerShown: true, title: 'Vehicles' }} />
      <Stack.Screen name="profile" options={{ headerShown: true, title: 'Settings' }} />
    </Stack>
  );
}
