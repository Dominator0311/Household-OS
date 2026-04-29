import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.light.canvas,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing['3xl'],
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
    >
      <View style={{ alignItems: 'center', marginBottom: spacing['5xl'] }}>
        {/* Cobalt accent mark */}
        <View
          accessibilityLabel="Household OS logo"
          accessibilityRole="image"
          style={{
            width: 48,
            height: 48,
            borderRadius: radii.md,
            backgroundColor: colors.light.cobalt,
            marginBottom: spacing['2xl'],
          }}
        />
        <Text
          accessibilityRole="header"
          style={{
            fontFamily: fontFamily.bold,
            fontSize: fontSize.display,
            color: colors.light.textPrimary,
            marginBottom: spacing.sm,
          }}
        >
          Household OS
        </Text>
        <Text
          style={{
            fontFamily: fontFamily.medium,
            fontSize: fontSize.body,
            color: colors.light.textSecondary,
            textAlign: 'center',
          }}
        >
          Your home, managed.
        </Text>
      </View>

      <Pressable
        onPress={() => router.push('/(auth)/login')}
        accessibilityRole="button"
        accessibilityLabel="Get started"
        style={({ pressed }) => ({
          backgroundColor: colors.light.graphite,
          borderRadius: radii.md,
          paddingVertical: spacing.lg,
          paddingHorizontal: spacing['4xl'],
          width: '100%',
          alignItems: 'center',
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Text
          style={{
            fontFamily: fontFamily.semibold,
            fontSize: fontSize.body,
            color: colors.light.raised,
          }}
        >
          Get Started
        </Text>
      </Pressable>
    </View>
  );
}
