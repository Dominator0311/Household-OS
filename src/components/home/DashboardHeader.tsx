import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type DashboardHeaderProps = {
  firstName: string;
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

function getFormattedDate(): string {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function DashboardHeader({ firstName }: DashboardHeaderProps) {
  const greeting = firstName
    ? `${getGreeting()}, ${firstName}`
    : getGreeting();
  const dateStr = getFormattedDate();

  return (
    <View style={styles.container}>
      <Text
        style={styles.greeting}
        accessibilityRole="header"
      >
        {greeting}
      </Text>
      <Text style={styles.date}>{dateStr}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing['3xl'],
    paddingTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  greeting: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginBottom: spacing.xs,
  },
  date: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
});
