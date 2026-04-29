import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { X, Trash2 } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { ValidatedField } from '~/components/ui';
import { useAuth } from '~/hooks/useAuth';
import { useStaff, useCreateStaff, useUpdateStaff, useDeleteStaff } from '~/hooks/useStaff';
import { showSuccess, showError } from '~/utils/toast';
import type { StaffMember } from '~/types/models';

const STAFF_ROLES = ['Cook', 'Driver', 'Maid', 'Gardener', 'Guard', 'Nanny', 'Other'];

export default function AddStaffModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ staffId?: string }>();
  const isEdit = !!params.staffId;

  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: staffList = [] } = useStaff(householdId);
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const deleteStaff = useDeleteStaff();

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [salaryLabel, setSalaryLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [shakeKey, setShakeKey] = useState(0);
  const [touched, setTouched] = useState(false);

  const nameError = touched && !name;
  const roleError = touched && !role;

  const hasInit = React.useRef(false);
  useEffect(() => {
    if (hasInit.current) return;
    if (isEdit && params.staffId) {
      const staff = (staffList as StaffMember[]).find((s) => s.id === params.staffId);
      if (staff) {
        hasInit.current = true;
        setName(staff.name);
        setRole(staff.role);
        setPhone(staff.phone || '');
        setSalaryLabel(staff.salary_label || '');
        setNotes(staff.notes || '');
      }
    }
  }, [isEdit, params.staffId, staffList]);

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName || !role) {
      setTouched(true);
      setShakeKey((k) => k + 1);
      return;
    }
    if (!householdId) return;

    setSaving(true);
    try {
      if (isEdit && params.staffId) {
        await updateStaff.mutateAsync({
          staffId: params.staffId,
          updates: {
            name: trimmedName,
            role,
            phone: phone.trim() || null,
            salary_label: salaryLabel.trim() || null,
            notes: notes.trim() || null,
          },
        });
      } else {
        await createStaff.mutateAsync({
          household_id: householdId,
          name: trimmedName,
          role,
          phone: phone.trim() || null,
          salary_label: salaryLabel.trim() || null,
          notes: notes.trim() || null,
          icon: null,
          is_active: true,
        });
      }
      showSuccess(isEdit ? 'Staff updated' : 'Staff added');
      router.back();
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!params.staffId) return;
    Alert.alert('Remove Staff', 'This will deactivate the staff member.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          deleteStaff.mutate(params.staffId!, {
            onSuccess: () => {
              showSuccess('Staff member removed');
              router.back();
            },
            onError: () => showError('Failed to remove staff member'),
          });
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <X size={24} color={colors.light.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>
            {isEdit ? 'Edit Staff' : 'Add Staff'}
          </Text>
          {isEdit ? (
            <Pressable onPress={handleDeletePress} hitSlop={8}>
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
          <View>
            <Text style={styles.fieldLabel}>Name <Text style={styles.required}>*</Text></Text>
            <ValidatedField hasError={nameError} errorMessage="Please enter a name" shakeKey={shakeKey}>
              <TextInput
                style={styles.textInput}
                value={name}
                onChangeText={setName}
                placeholder="Full name"
                placeholderTextColor={colors.light.textMuted}
              />
            </ValidatedField>
          </View>

          <View>
            <Text style={styles.fieldLabel}>Role <Text style={styles.required}>*</Text></Text>
            <ValidatedField hasError={roleError} errorMessage="Please select a role" shakeKey={shakeKey}>
              <View style={styles.pillGrid}>
                {STAFF_ROLES.map((r) => {
                  const isActive = role === r;
                  return (
                    <Pressable
                      key={r}
                      style={[styles.optionPill, isActive && styles.optionPillActive]}
                      onPress={() => setRole(r)}
                    >
                      <Text
                        style={[
                          styles.optionPillText,
                          isActive && styles.optionPillTextActive,
                        ]}
                      >
                        {r}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ValidatedField>
          </View>

          <View>
            <Text style={styles.fieldLabel}>Phone</Text>
            <TextInput
              style={styles.textInput}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="10-digit mobile"
              placeholderTextColor={colors.light.textMuted}
            />
          </View>

          <View>
            <Text style={styles.fieldLabel}>Salary</Text>
            <TextInput
              style={styles.textInput}
              value={salaryLabel}
              onChangeText={setSalaryLabel}
              placeholder="e.g. ₹15,000/month"
              placeholderTextColor={colors.light.textMuted}
            />
          </View>

          <View>
            <Text style={styles.fieldLabel}>Notes</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any additional notes"
              placeholderTextColor={colors.light.textMuted}
              multiline
              numberOfLines={3}
            />
          </View>

          <Pressable
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Add Staff'}
            </Text>
          </Pressable>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  headerTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  headerSpacer: {
    width: 24,
  },
  form: {
    padding: spacing.lg,
    paddingBottom: 60,
    gap: spacing.lg,
  },
  fieldLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.sm,
  },
  required: {
    color: colors.light.danger,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    padding: spacing.xs,
  },
  optionPill: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.light.canvas,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  optionPillActive: {
    backgroundColor: colors.light.cobalt,
    borderColor: colors.light.cobalt,
  },
  optionPillText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  optionPillTextActive: {
    color: colors.light.raised,
  },
  textInput: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    backgroundColor: colors.light.raised,
    borderWidth: 1,
    borderColor: colors.light.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveBtn: {
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.raised,
  },
});
