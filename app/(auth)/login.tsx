import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Modal,
  FlatList,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { signInWithOtp } from '~/services/auth';
import { getErrorMessage } from '~/lib/getErrorMessage';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

const COUNTRY_CODES = [
  { code: '+91', country: 'India', flag: '\u{1F1EE}\u{1F1F3}', minLen: 10, maxLen: 10 },
  { code: '+44', country: 'United Kingdom', flag: '\u{1F1EC}\u{1F1E7}', minLen: 10, maxLen: 10 },
  { code: '+1', country: 'United States', flag: '\u{1F1FA}\u{1F1F8}', minLen: 10, maxLen: 10 },
  { code: '+971', country: 'UAE', flag: '\u{1F1E6}\u{1F1EA}', minLen: 7, maxLen: 9 },
  { code: '+65', country: 'Singapore', flag: '\u{1F1F8}\u{1F1EC}', minLen: 8, maxLen: 8 },
  { code: '+61', country: 'Australia', flag: '\u{1F1E6}\u{1F1FA}', minLen: 9, maxLen: 9 },
  { code: '+49', country: 'Germany', flag: '\u{1F1E9}\u{1F1EA}', minLen: 10, maxLen: 11 },
  { code: '+977', country: 'Nepal', flag: '\u{1F1F3}\u{1F1F5}', minLen: 10, maxLen: 10 },
  { code: '+880', country: 'Bangladesh', flag: '\u{1F1E7}\u{1F1E9}', minLen: 10, maxLen: 10 },
  { code: '+94', country: 'Sri Lanka', flag: '\u{1F1F1}\u{1F1F0}', minLen: 9, maxLen: 9 },
] as const;

type CountryCode = (typeof COUNTRY_CODES)[number];

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(COUNTRY_CODES[0]);
  const [showPicker, setShowPicker] = useState(false);

  const handlePhoneChange = (text: string) => {
    setPhone(text.replace(/\D/g, ''));
  };

  const handleSendOTP = async () => {
    const cleaned = phone.replace(/[\s\-()]/g, '');
    if (
      cleaned.length < selectedCountry.minLen ||
      cleaned.length > selectedCountry.maxLen ||
      !/^\d+$/.test(cleaned)
    ) {
      Alert.alert(
        'Invalid number',
        `Please enter a valid ${selectedCountry.minLen}-digit phone number for ${selectedCountry.country}.`
      );
      return;
    }

    const fullPhone = `${selectedCountry.code}${cleaned}`;
    setLoading(true);
    try {
      await signInWithOtp(fullPhone);
      router.push({ pathname: '/(auth)/verify', params: { phone: fullPhone } });
    } catch (error: unknown) {
      Alert.alert('Error', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCountry = (country: CountryCode) => {
    setSelectedCountry(country);
    setPhone('');
    setShowPicker(false);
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
            justifyContent: 'center',
            paddingHorizontal: spacing['3xl'],
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          }}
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
            Welcome
          </Text>
          <Text
            style={{
              fontFamily: fontFamily.medium,
              fontSize: fontSize.body,
              color: colors.light.textSecondary,
              marginBottom: spacing['4xl'],
            }}
          >
            Enter your phone number to continue
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.light.raised,
              borderRadius: radii.md,
              borderWidth: 1,
              borderColor: colors.light.border,
              paddingHorizontal: spacing.lg,
              marginBottom: spacing.xl,
            }}
          >
            {/* Country code selector */}
            <Pressable
              onPress={() => setShowPicker(true)}
              accessibilityRole="button"
              accessibilityLabel={`Select country code, currently ${selectedCountry.country} ${selectedCountry.code}`}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: spacing.lg,
                paddingRight: spacing.sm,
                borderRightWidth: 1,
                borderRightColor: colors.light.border,
                marginRight: spacing.sm,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ fontSize: fontSize.body, marginRight: spacing.xs }}>
                {selectedCountry.flag}
              </Text>
              <Text
                style={{
                  fontFamily: fontFamily.semibold,
                  fontSize: fontSize.body,
                  color: colors.light.textPrimary,
                }}
              >
                {selectedCountry.code}
              </Text>
              <ChevronDown
                size={14}
                color={colors.light.textMuted}
                style={{ marginLeft: spacing.xs }}
              />
            </Pressable>

            <TextInput
              value={phone}
              onChangeText={handlePhoneChange}
              placeholder="Phone number"
              keyboardType="phone-pad"
              maxLength={selectedCountry.maxLen}
              accessibilityLabel="Phone number"
              accessibilityHint={`Enter your ${selectedCountry.minLen}-digit phone number`}
              style={{
                flex: 1,
                fontFamily: fontFamily.medium,
                fontSize: fontSize.body,
                color: colors.light.textPrimary,
                paddingVertical: spacing.lg,
              }}
              placeholderTextColor={colors.light.textMuted}
            />
          </View>

          <Pressable
            onPress={handleSendOTP}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Send OTP"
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
              {loading ? 'Sending...' : 'Send OTP'}
            </Text>
          </Pressable>
        </View>

        {/* Country code picker modal */}
        <Modal
          visible={showPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPicker(false)}
          accessibilityViewIsModal
        >
          <Pressable
            onPress={() => setShowPicker(false)}
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
          >
            <Pressable
              onPress={() => {}}
              style={{
                backgroundColor: colors.light.raised,
                borderTopLeftRadius: radii.xl,
                borderTopRightRadius: radii.xl,
                paddingTop: spacing.xl,
                paddingBottom: insets.bottom + spacing.xl,
                maxHeight: 420,
              }}
            >
              {/* Drag handle */}
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: colors.light.border,
                  alignSelf: 'center',
                  marginBottom: spacing.lg,
                }}
              />
              <Text
                accessibilityRole="header"
                style={{
                  fontFamily: fontFamily.semibold,
                  fontSize: fontSize.h3,
                  color: colors.light.textPrimary,
                  paddingHorizontal: spacing['3xl'],
                  marginBottom: spacing.lg,
                }}
              >
                Select country
              </Text>
              <FlatList
                data={COUNTRY_CODES}
                keyExtractor={(item) => `${item.code}-${item.country}`}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => handleSelectCountry(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.code === selectedCountry.code }}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: spacing.lg,
                      paddingHorizontal: spacing['3xl'],
                      backgroundColor:
                        item.code === selectedCountry.code && item.country === selectedCountry.country
                          ? colors.light.cobaltWash
                          : pressed
                            ? colors.light.canvas
                            : 'transparent',
                    })}
                  >
                    <Text
                      style={{
                        fontFamily: fontFamily.medium,
                        fontSize: fontSize.body,
                        color: colors.light.textPrimary,
                      }}
                    >
                      {item.flag}  {item.country}
                    </Text>
                    <Text
                      style={{
                        fontFamily: fontFamily.semibold,
                        fontSize: fontSize.body,
                        color: colors.light.textSecondary,
                      }}
                    >
                      {item.code}
                    </Text>
                  </Pressable>
                )}
              />
            </Pressable>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}
