import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar,
  Camera,
  ChevronDown,
  Fuel,
  ReceiptText,
  Zap,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { GlassCard, PillButton, PhotoCapture, ValidatedField } from '~/components/ui';
import { getExpenseCategoryIcon, EXPENSE_CATEGORIES } from '~/utils/categoryIcons';
import { useExpenseForm } from '~/features/expenses/useExpenseForm';

const QUICK_AMOUNTS = ['100', '250', '500', '1000'];

function formatDateLabel(date: Date) {
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: React.ComponentType<{ size: number; color: string }>;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Icon size={16} color={colors.light.cobalt} />
      </View>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

function OptionChip({
  label,
  active,
  onPress,
  icon: Icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: React.ComponentType<{ size: number; color: string }>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.optionChip, active && styles.optionChipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
    >
      {Icon ? <Icon size={14} color={active ? colors.light.raised : colors.light.textSecondary} /> : null}
      <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function AddExpenseModal() {
  const f = useExpenseForm();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable onPress={f.goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
            <X size={24} color={colors.light.textPrimary} />
          </Pressable>

          <View style={styles.headerCopy}>
            <Text style={styles.headerEyebrow}>Expenses</Text>
            <Text style={styles.headerTitle}>
              {f.isEdit ? 'Edit expense' : 'Add expense'}
            </Text>
            <Text style={styles.headerSubtitle}>
              {f.isEdit ? 'Refine the entry before it goes back into the ledger.' : 'Capture spend in a few fast taps.'}
            </Text>
          </View>

          {f.isEdit ? (
            <Pressable onPress={f.handleDelete} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete expense">
              <Trash2 size={20} color={colors.light.danger} />
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <ScrollView
          contentContainerStyle={styles.form}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero — amount entry (glass) */}
          <View style={styles.heroWrap}>
            <GlassCard style={styles.heroCard}>
              <View style={styles.heroCardInner}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroBadge}>
                    <Zap size={14} color={colors.light.cobalt} />
                    <Text style={styles.heroBadgeText}>Quick add</Text>
                  </View>
                  <Text style={styles.heroHint}>{f.isEdit ? 'Update the amount or details' : 'Start with the amount'}</Text>
                </View>

                <Text style={styles.amountLabel}>
                  Amount <Text style={styles.required}>*</Text>
                </Text>
                <ValidatedField hasError={f.amountError} errorMessage="Please enter an amount" shakeKey={f.shakeKey}>
                  <View style={styles.amountShell}>
                    <Text style={styles.currencyPrefix}>₹</Text>
                    <TextInput
                      style={styles.amountInput}
                      value={f.amount}
                      onChangeText={f.setAmount}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={colors.light.textMuted}
                      autoFocus={!f.isEdit}
                      returnKeyType="done"
                    />
                  </View>
                </ValidatedField>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickAmountsRow}>
                  {QUICK_AMOUNTS.map((value) => (
                    <OptionChip
                      key={value}
                      label={`₹${value}`}
                      active={f.amount === value}
                      onPress={() => f.setAmount(value)}
                    />
                  ))}
                </ScrollView>

                <View style={styles.heroSummary}>
                  <Text style={styles.heroSummaryLabel}>Draft</Text>
                  <Text style={styles.heroSummaryValue} numberOfLines={1}>{f.summaryText}</Text>
                </View>
              </View>
            </GlassCard>
          </View>

          {/* Category */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionContent}>
              <SectionHeader icon={Tag} title="Category" subtitle="Choose the lane this expense belongs to" />
              <ValidatedField hasError={f.categoryError} errorMessage="Please select a category" shakeKey={f.shakeKey}>
                <View style={styles.chipGrid}>
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const Icon = getExpenseCategoryIcon(cat);
                    return (
                      <OptionChip key={cat} label={cat} icon={Icon} active={f.category === cat} onPress={() => f.setCategory(cat)} />
                    );
                  })}
                </View>
              </ValidatedField>
            </View>
          </View>

          {/* Spent by */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionContent}>
              <SectionHeader icon={Users} title="Spent by" subtitle="Pick who paid for it" />
              <ValidatedField hasError={f.spentByError} errorMessage="Please select who spent this" shakeKey={f.shakeKey}>
                <View style={styles.chipGrid}>
                  {f.spentByOptions.map((opt) => (
                    <OptionChip key={opt.key} label={opt.label} active={f.spentBy === opt.key} onPress={() => f.setSpentBy(opt.key)} />
                  ))}
                </View>
              </ValidatedField>

              {f.spentBy === '__other__' ? (
                <View style={styles.inlineField}>
                  <Text style={styles.inlineLabel}>Name <Text style={styles.required}>*</Text></Text>
                  <ValidatedField hasError={f.customSpentByError} errorMessage="Please enter a name" shakeKey={f.shakeKey}>
                    <View style={styles.inputShell}>
                      <TextInput
                        style={styles.textInput}
                        value={f.customSpentBy}
                        onChangeText={f.setCustomSpentBy}
                        placeholder="Enter name"
                        placeholderTextColor={colors.light.textMuted}
                        maxLength={200}
                      />
                    </View>
                  </ValidatedField>
                </View>
              ) : null}
            </View>
          </View>

          {/* Date */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionContent}>
              <SectionHeader icon={Calendar} title="Date" subtitle="When did this expense happen?" />
              {Platform.OS === 'ios' ? (
                <View style={styles.dateIOSWrap}>
                  <DateTimePicker
                    value={f.expenseDate}
                    mode="date"
                    display="compact"
                    maximumDate={new Date()}
                    onChange={(_: DateTimePickerEvent, date?: Date) => { if (date) f.setExpenseDate(date); }}
                    style={styles.iosDatePicker}
                  />
                </View>
              ) : (
                <>
                  <Pressable style={styles.inputShell} onPress={() => f.setShowDatePicker(true)} accessibilityRole="button" accessibilityLabel="Select date">
                    <Calendar size={16} color={colors.light.textMuted} />
                    <Text style={styles.dateText}>{formatDateLabel(f.expenseDate)}</Text>
                    <ChevronDown size={16} color={colors.light.textMuted} />
                  </Pressable>
                  {f.showDatePicker ? (
                    <DateTimePicker
                      value={f.expenseDate}
                      mode="date"
                      display="default"
                      maximumDate={new Date()}
                      onChange={(_: DateTimePickerEvent, date?: Date) => {
                        f.setShowDatePicker(false);
                        if (date) f.setExpenseDate(date);
                      }}
                    />
                  ) : null}
                </>
              )}
            </View>
          </View>

          {/* Description */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionContent}>
              <SectionHeader icon={ReceiptText} title="Details" subtitle="Optional context makes the ledger easier to scan" />
              <View style={styles.inlineField}>
                <Text style={styles.inlineLabel}>Description</Text>
                <View style={[styles.inputShell, styles.textAreaShell]}>
                  <TextInput
                    style={[styles.textInput, styles.textAreaInput]}
                    value={f.description}
                    onChangeText={f.setDescription}
                    placeholder="What was this for?"
                    placeholderTextColor={colors.light.textMuted}
                    multiline
                    textAlignVertical="top"
                    maxLength={500}
                  />
                </View>
              </View>
            </View>
          </View>

          {/* Fuel details */}
          {f.isFuel ? (
            <View style={styles.sectionCard}>
              <View style={styles.sectionContent}>
                <SectionHeader icon={Fuel} title="Fuel details" subtitle="Shown only for fuel entries" />

                <View style={styles.inlineField}>
                  <Text style={styles.inlineLabel}>Vehicle <Text style={styles.required}>*</Text></Text>
                  {f.vehicles.length === 0 ? (
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyStateText}>Add a vehicle to connect fuel entries.</Text>
                      <PillButton title="+ Add vehicle first" variant="secondary" size="sm" onPress={f.goToAddVehicle} />
                    </View>
                  ) : (
                    <ValidatedField hasError={f.vehicleError} errorMessage="Please select a vehicle" shakeKey={f.shakeKey}>
                      <View style={styles.chipGrid}>
                        {f.vehicles.map((v) => (
                          <OptionChip key={v.id} label={v.name} active={f.vehicleId === v.id} onPress={() => f.setVehicleId(v.id)} />
                        ))}
                      </View>
                    </ValidatedField>
                  )}
                </View>

                <View style={styles.inlineField}>
                  <Text style={styles.inlineLabel}>Litres <Text style={styles.required}>*</Text></Text>
                  <ValidatedField hasError={f.litresError} errorMessage="Please enter litres" shakeKey={f.shakeKey}>
                    <View style={styles.inputShell}>
                      <TextInput style={styles.textInput} value={f.litres} onChangeText={f.setLitres} keyboardType="decimal-pad" placeholder="e.g. 35.5" placeholderTextColor={colors.light.textMuted} />
                    </View>
                  </ValidatedField>
                </View>

                <View style={styles.inlineField}>
                  <Text style={styles.inlineLabel}>Pump name</Text>
                  <View style={styles.inputShell}>
                    <TextInput style={styles.textInput} value={f.pumpName} onChangeText={f.setPumpName} placeholder="e.g. HP Sector 62" placeholderTextColor={colors.light.textMuted} maxLength={100} />
                  </View>
                </View>
              </View>
            </View>
          ) : null}

          {/* Photos */}
          {!f.isEdit ? (
            <View style={styles.sectionCard}>
              <View style={styles.sectionContent}>
                <SectionHeader icon={Camera} title="Receipt photos" subtitle="Add up to 3 photos for proof and recall" />
                <PhotoCapture photos={f.photos} maxPhotos={3} onPhotosChange={f.setPhotos} />
              </View>
            </View>
          ) : null}

          {/* Save */}
          <View style={styles.footer}>
            <PillButton
              title={f.saving ? 'Saving...' : f.isEdit ? 'Update expense' : 'Save expense'}
              variant="primary"
              size="lg"
              onPress={f.handleSave}
              loading={f.saving}
              style={styles.saveButton}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  flex1: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
    backgroundColor: colors.light.canvas,
  },
  headerCopy: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  headerEyebrow: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.light.cobalt,
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h2,
    color: colors.light.textPrimary,
    lineHeight: 30,
  },
  headerSubtitle: {
    marginTop: 2,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    lineHeight: 18,
  },
  headerSpacer: {
    width: 24,
  },
  form: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
    gap: spacing.md,
  },
  heroWrap: {
    position: 'relative',
  },
  heroCard: {
    borderRadius: radii.xxl,
    ...shadows.md,
  },
  heroCardInner: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
  },
  heroBadgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },
  heroHint: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    textAlign: 'right',
  },
  amountLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  required: {
    color: colors.light.danger,
  },
  amountShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light.raised,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.light.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 68,
  },
  currencyPrefix: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h1,
    color: colors.light.textMuted,
    marginRight: spacing.sm,
  },
  amountInput: {
    flex: 1,
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h1,
    lineHeight: 36,
    color: colors.light.textPrimary,
    paddingVertical: 0,
  },
  quickAmountsRow: {
    gap: spacing.sm,
    paddingTop: 2,
    paddingBottom: 2,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.light.canvas,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  optionChipActive: {
    backgroundColor: colors.light.cobalt,
    borderColor: colors.light.cobalt,
  },
  optionChipText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  optionChipTextActive: {
    color: colors.light.raised,
  },
  heroSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.light.successWash,
  },
  heroSummaryLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.light.success,
  },
  heroSummaryValue: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
  },
  sectionCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.xl,
    ...shadows.md,
  },
  sectionContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.cobaltWash,
  },
  sectionHeaderText: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  sectionSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    lineHeight: 18,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  inlineField: {
    gap: spacing.sm,
  },
  inlineLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.light.raised,
    borderWidth: 1,
    borderColor: colors.light.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  dateText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  iosDatePicker: {
    alignSelf: 'flex-start',
  },
  dateIOSWrap: {
    backgroundColor: colors.light.raised,
    borderWidth: 1,
    borderColor: colors.light.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  textInput: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    paddingVertical: 0,
  },
  textAreaShell: {
    alignItems: 'stretch',
    minHeight: 108,
  },
  textAreaInput: {
    minHeight: 84,
    paddingTop: 2,
  },
  emptyState: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.light.successWash,
  },
  emptyStateText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    lineHeight: 18,
  },
  footer: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  saveButton: {
    width: '100%',
  },
});
