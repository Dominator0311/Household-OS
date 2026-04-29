import { View, Text, Pressable, StyleSheet } from 'react-native';
import { AlertCircle, AlertTriangle, Clock, FileQuestionMark, ChevronRight } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type AttentionCardProps = {
  overdueTasks: number;
  pendingOrders: number;
  unverifiedExpenses: number;
  onTapTasks: () => void;
  onTapOrders: () => void;
  onTapExpenses: () => void;
};

type AlertRowProps = {
  icon: React.ComponentType<{ size: number; color: string }>;
  text: string;
  count: number;
  washColor: string;
  iconColor: string;
  onPress: () => void;
  accessibilityLabel: string;
};

function AlertRow({ icon: Icon, text, count, washColor, iconColor, onPress, accessibilityLabel }: AlertRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Navigates to view details"
    >
      <View style={[styles.iconCircle, { backgroundColor: washColor }]}>
        <Icon size={16} color={iconColor} />
      </View>
      <Text style={styles.rowText}>{text}</Text>
      <Text style={styles.countBadge}>{count}</Text>
      <ChevronRight size={16} color={colors.light.textMuted} />
    </Pressable>
  );
}

export function AttentionCard({
  overdueTasks,
  pendingOrders,
  unverifiedExpenses,
  onTapTasks,
  onTapOrders,
  onTapExpenses,
}: AttentionCardProps) {
  if (overdueTasks === 0 && pendingOrders === 0 && unverifiedExpenses === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <AlertCircle size={18} color={colors.light.textMuted} />
        <Text style={styles.title}>Needs Attention</Text>
      </View>

      {overdueTasks > 0 && (
        <AlertRow
          icon={AlertTriangle}
          text={`${overdueTasks} task${overdueTasks !== 1 ? 's' : ''} overdue`}
          count={overdueTasks}
          washColor={colors.light.dangerWash}
          iconColor={colors.light.danger}
          onPress={onTapTasks}
          accessibilityLabel={`${overdueTasks} tasks overdue, tap to view`}
        />
      )}

      {pendingOrders > 0 && (
        <AlertRow
          icon={Clock}
          text={`${pendingOrders} order${pendingOrders !== 1 ? 's' : ''} awaiting response`}
          count={pendingOrders}
          washColor={colors.light.warningWash}
          iconColor={colors.light.warning}
          onPress={onTapOrders}
          accessibilityLabel={`${pendingOrders} orders awaiting vendor response, tap to view`}
        />
      )}

      {unverifiedExpenses > 0 && (
        <AlertRow
          icon={FileQuestionMark}
          text={`${unverifiedExpenses} expense${unverifiedExpenses !== 1 ? 's' : ''} need verification`}
          count={unverifiedExpenses}
          washColor={colors.light.infoWash}
          iconColor={colors.light.info}
          onPress={onTapExpenses}
          accessibilityLabel={`${unverifiedExpenses} expenses need verification, tap to view`}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing['3xl'],
    marginBottom: spacing['2xl'],
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    minHeight: 48,
    gap: spacing.sm,
  },
  rowPressed: {
    opacity: 0.6,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  countBadge: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textSecondary,
    marginRight: spacing.xs,
  },
});
