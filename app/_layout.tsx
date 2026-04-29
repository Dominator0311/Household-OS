import { useEffect } from 'react';
import { Alert } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import { customFonts } from '~/theme/fonts';
import { AuthProvider } from '~/providers/AuthProvider';
import { QueryProvider } from '~/providers/QueryProvider';
import { ErrorBoundary } from '~/components/ErrorBoundary';
import { OfflineBanner } from '~/components/ui';
import { useCartStore } from '~/stores/useCartStore';

const extra = Constants.expoConfig?.extra ?? {};

Sentry.init({
  dsn: extra.sentryDsn,
  tracesSampleRate: 0.2,
  environment: extra.appEnv || 'development',
  enabled: !!extra.sentryDsn,
});

SplashScreen.preventAutoHideAsync();

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(customFonts);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Check for expired cart on app launch
  useEffect(() => {
    const { isExpired, clearCart } = useCartStore.getState();
    if (isExpired()) {
      Alert.alert(
        'Cart Expired',
        'Your cart has been inactive for over 24 hours. Items may no longer be available.',
        [{ text: 'OK', onPress: clearCart }],
      );
    }
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryProvider>
          <AuthProvider>
            <BottomSheetModalProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(app)" />
                <Stack.Screen name="store" />
                <Stack.Screen
                  name="modals"
                  options={{
                    presentation: 'card',
                    animation: 'slide_from_bottom',
                    gestureDirection: 'vertical',
                  }}
                />
                <Stack.Screen
                  name="product-detail"
                  options={{
                    presentation: 'transparentModal',
                    animation: 'slide_from_bottom',
                    gestureEnabled: false,
                  }}
                />
                <Stack.Screen
                  name="checkout"
                  options={{
                    animation: 'fade',
                    animationDuration: 100,
                  }}
                />
              </Stack>
              <OfflineBanner />
              <StatusBar style="auto" />
            </BottomSheetModalProvider>
          </AuthProvider>
        </QueryProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

export default Sentry.wrap(RootLayout);
