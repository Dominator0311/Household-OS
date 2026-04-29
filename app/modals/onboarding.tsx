import { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import type { TextInput as TextInputType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '~/providers/AuthProvider';
import { setupHousehold } from '~/services/households';
import { getErrorMessage } from '~/lib/getErrorMessage';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { user, refreshProfile, signOut } = useAuth();

  const [fullName, setFullName] = useState('');
  const [householdName, setHouseholdName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Noida');
  const [loading, setLoading] = useState(false);

  const householdNameRef = useRef<TextInputType>(null);
  const addressRef = useRef<TextInputType>(null);
  const cityRef = useRef<TextInputType>(null);

  const canSubmit =
    fullName.trim().length >= 2 &&
    householdName.trim().length >= 2 &&
    address.trim().length >= 3;

  const handleSetup = async () => {
    if (!canSubmit) return;
    if (!user?.phone) {
      Alert.alert('Error', 'Phone number not found. Please log in again.');
      return;
    }

    setLoading(true);
    try {
      await setupHousehold({
        fullName: fullName.trim(),
        phone: user.phone,
        householdName: householdName.trim(),
        address: address.trim(),
        city: city.trim() || 'Noida',
      });
      // Refresh AuthProvider state — it will detect the new household
      // and navigate to the app shell automatically
      await refreshProfile();
    } catch (error: unknown) {
      Alert.alert('Setup failed', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.light.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: spacing['3xl'],
          paddingTop: insets.top + spacing['3xl'],
          paddingBottom: insets.bottom + spacing['3xl'],
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          accessibilityRole="header"
          style={{
            fontFamily: fontFamily.bold,
            fontSize: fontSize.h1,
            color: colors.light.textPrimary,
            marginBottom: spacing.sm,
          }}
        >
          Set up your home
        </Text>
        <Text
          style={{
            fontFamily: fontFamily.medium,
            fontSize: fontSize.body,
            color: colors.light.textSecondary,
            marginBottom: spacing['4xl'],
          }}
        >
          Tell us a little about yourself and your household.
        </Text>

        {/* Full Name */}
        <Text style={styles.label}>Your name</Text>
        <TextInput
          value={fullName}
          onChangeText={setFullName}
          placeholder="Full name"
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => householdNameRef.current?.focus()}
          maxLength={100}
          accessibilityLabel="Full name"
          style={styles.input}
          placeholderTextColor={colors.light.textMuted}
        />

        {/* Household Name */}
        <Text style={styles.label}>Household name</Text>
        <TextInput
          ref={householdNameRef}
          value={householdName}
          onChangeText={setHouseholdName}
          placeholder="e.g. The Gupta Home"
          autoCapitalize="words"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => addressRef.current?.focus()}
          maxLength={100}
          accessibilityLabel="Household name"
          style={styles.input}
          placeholderTextColor={colors.light.textMuted}
        />

        {/* Address */}
        <Text style={styles.label}>Address</Text>
        <TextInput
          ref={addressRef}
          value={address}
          onChangeText={setAddress}
          placeholder="Flat, building, street"
          autoCapitalize="sentences"
          autoComplete="street-address"
          accessibilityLabel="Address"
          multiline
          numberOfLines={2}
          maxLength={300}
          style={[styles.input, { minHeight: 64, textAlignVertical: 'top' }]}
          placeholderTextColor={colors.light.textMuted}
        />

        {/* City */}
        <Text style={styles.label}>City</Text>
        <TextInput
          ref={cityRef}
          value={city}
          onChangeText={setCity}
          placeholder="City"
          autoCapitalize="words"
          autoComplete="postal-address-locality"
          returnKeyType="done"
          maxLength={50}
          accessibilityLabel="City"
          style={styles.input}
          placeholderTextColor={colors.light.textMuted}
        />

        {/* Submit */}
        <Pressable
          onPress={handleSetup}
          disabled={loading || !canSubmit}
          accessibilityRole="button"
          accessibilityLabel="Create household"
          style={({ pressed }) => ({
            backgroundColor:
              loading || !canSubmit
                ? colors.light.textMuted
                : colors.light.cobalt,
            borderRadius: radii.md,
            paddingVertical: spacing.lg,
            alignItems: 'center',
            marginTop: spacing.xl,
            opacity: pressed && canSubmit && !loading ? 0.85 : 1,
          })}
        >
          {loading ? (
            <ActivityIndicator color={colors.light.raised} />
          ) : (
            <Text
              style={{
                fontFamily: fontFamily.semibold,
                fontSize: fontSize.body,
                color: colors.light.raised,
              }}
            >
              Create Household
            </Text>
          )}
        </Pressable>

        {/* Change number / sign out */}
        <Pressable
          onPress={() => {
            Alert.alert(
              'Change number?',
              'This will sign you out so you can log in with a different number.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: signOut },
              ]
            );
          }}
          accessibilityRole="button"
          accessibilityLabel="Use a different number"
          style={({ pressed }) => ({
            marginTop: spacing.xl,
            alignItems: 'center',
            paddingVertical: spacing.sm,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text
            style={{
              fontFamily: fontFamily.medium,
              fontSize: fontSize.bodySecondary,
              color: colors.light.cobalt,
            }}
          >
            Use a different number
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = {
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.xs,
    marginTop: spacing.lg,
  },
  input: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
} as const;
