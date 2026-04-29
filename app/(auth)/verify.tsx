import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { verifyOtp, signInWithOtp } from '~/services/auth';
import { getErrorMessage } from '~/lib/getErrorMessage';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

const RESEND_COOLDOWN = 30;

export default function VerifyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(RESEND_COOLDOWN);

  // Resend cooldown timer — placed before any conditional returns to satisfy Rules of Hooks
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  // Redirect if no phone param — done via effect to avoid hooks violation
  useEffect(() => {
    if (!phone) {
      router.replace('/(auth)/login');
    }
  }, [phone, router]);

  if (!phone) return null;

  const handleCodeChange = (text: string) => {
    // Filter to digits only (protects against paste with non-numeric chars)
    setCode(text.replace(/\D/g, ''));
  };

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code)) {
      Alert.alert('Invalid code', 'Please enter the 6-digit OTP.');
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(phone, code);
      // AuthProvider detects SIGNED_IN event, fetches profile/household,
      // and navigates to onboarding or app shell automatically.
    } catch (error: unknown) {
      Alert.alert('Verification failed', getErrorMessage(error));
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0 || resendLoading) return;
    setResendLoading(true);
    try {
      await signInWithOtp(phone);
      setResendCountdown(RESEND_COOLDOWN);
      Alert.alert('Code sent', 'A new OTP has been sent to your phone.');
    } catch (error: unknown) {
      Alert.alert('Error', getErrorMessage(error));
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.light.canvas }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{
            flex: 1,
            paddingHorizontal: spacing['3xl'],
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom,
          }}
        >
          {/* Back button */}
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back to change phone number"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'flex-start',
              paddingVertical: spacing.sm,
              marginBottom: spacing['3xl'],
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <ChevronLeft size={20} color={colors.light.textSecondary} />
            <Text
              style={{
                fontFamily: fontFamily.medium,
                fontSize: fontSize.body,
                color: colors.light.textSecondary,
                marginLeft: spacing.xs,
              }}
            >
              Change number
            </Text>
          </Pressable>

          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fontFamily.bold,
                fontSize: fontSize.h1,
                color: colors.light.textPrimary,
                marginBottom: spacing.sm,
              }}
            >
              Verify
            </Text>
            <Text
              style={{
                fontFamily: fontFamily.medium,
                fontSize: fontSize.body,
                color: colors.light.textSecondary,
                marginBottom: spacing['4xl'],
              }}
            >
              Enter the 6-digit code sent to {phone}
            </Text>

            <TextInput
              value={code}
              onChangeText={handleCodeChange}
              placeholder="000000"
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoFocus
              maxLength={6}
              accessibilityLabel="OTP code"
              accessibilityHint="Enter the 6-digit verification code"
              style={{
                backgroundColor: colors.light.raised,
                borderRadius: radii.md,
                borderWidth: 1,
                borderColor: colors.light.border,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.lg,
                fontFamily: fontFamily.semibold,
                fontSize: fontSize.h2,
                color: colors.light.textPrimary,
                textAlign: 'center',
                letterSpacing: 8,
                marginBottom: spacing.xl,
              }}
              placeholderTextColor={colors.light.textMuted}
            />

            <Pressable
              onPress={handleVerify}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Verify OTP"
              accessibilityState={{ disabled: loading }}
              style={({ pressed }) => ({
                backgroundColor: loading ? colors.light.textMuted : colors.light.graphite,
                borderRadius: radii.md,
                paddingVertical: spacing.lg,
                alignItems: 'center',
                opacity: pressed && !loading ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: fontFamily.semibold,
                  fontSize: fontSize.body,
                  color: colors.light.raised,
                }}
              >
                {loading ? 'Verifying...' : 'Verify'}
              </Text>
            </Pressable>

            {/* Resend OTP */}
            <Pressable
              onPress={handleResend}
              disabled={resendCountdown > 0 || resendLoading}
              accessibilityRole="button"
              accessibilityLabel={
                resendCountdown > 0
                  ? `Resend OTP available in ${resendCountdown} seconds`
                  : 'Resend OTP'
              }
              style={({ pressed }) => ({
                marginTop: spacing.xl,
                alignItems: 'center',
                paddingVertical: spacing.sm,
                opacity: pressed && resendCountdown <= 0 ? 0.6 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: fontFamily.medium,
                  fontSize: fontSize.bodySecondary,
                  color: resendCountdown > 0 || resendLoading
                    ? colors.light.textMuted
                    : colors.light.cobalt,
                }}
              >
                {resendLoading
                  ? 'Sending...'
                  : resendCountdown > 0
                    ? `Resend code in ${resendCountdown}s`
                    : 'Resend code'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}
