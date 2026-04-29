import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, TextInput, Pressable, Alert, Platform, StyleSheet, ScrollView, KeyboardAvoidingView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Calendar, Clock, Trash2 } from 'lucide-react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { PillButton } from '~/components/ui/PillButton';
import { useAuth } from '~/hooks/useAuth';
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from '~/hooks/useTasks';
import { formatDateLabel, formatLocalDateString } from '~/utils/date';
import { lightImpact } from '~/utils/haptics';
import { showSuccess, showError } from '~/utils/toast';
import type { TaskPriority } from '~/types/models';

const MAX_DESCRIPTION_LENGTH = 500;

const PRIORITIES: { key: TaskPriority; label: string; color: string; bg: string }[] = [
  { key: 'normal', label: 'Normal', color: colors.light.textMuted, bg: colors.light.canvas },
  { key: 'important', label: 'Important', color: colors.light.warning, bg: colors.light.warningWash },
  { key: 'urgent', label: 'Urgent', color: colors.light.danger, bg: colors.light.dangerWash },
];

const TYPES = [
  { key: 'personal', label: 'Personal' },
  { key: 'staff', label: 'Staff' },
  { key: 'circle', label: 'Circle' },
] as const;

function formatTimeButton(date: Date): string {
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function AddTaskScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ taskId?: string }>();
  const { user, activeHousehold } = useAuth();
  const { data: tasks } = useTasks(user?.id);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const isEditMode = !!params.taskId;
  const existingTask = useMemo(
    () => (isEditMode && tasks ? tasks.find((t) => t.id === params.taskId) : null),
    [isEditMode, tasks, params.taskId]
  );

  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [taskType, setTaskType] = useState<'personal' | 'staff' | 'circle'>('personal');
  const [dueDate, setDueDate] = useState(new Date());
  const [dueTime, setDueTime] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Pre-fill for edit mode — only ONCE. Without the hasInit guard, every
  // background refetch of useTasks gives `existingTask` a new object
  // reference and re-runs the effect, silently overwriting whatever the
  // user just typed in the form. Same pattern as add-expense.tsx.
  // Closes TS H10 in the audit doc.
  const hasInit = useRef(false);
  useEffect(() => {
    if (hasInit.current) return;
    if (existingTask) {
      hasInit.current = true;
      setDescription(existingTask.description);
      setPriority(existingTask.priority);
      setTaskType(existingTask.task_type);
      if (existingTask.due_date) {
        setDueDate(new Date(existingTask.due_date + 'T00:00:00'));
      }
      if (existingTask.due_time) {
        const [h, m] = existingTask.due_time.split(':').map(Number);
        const t = new Date();
        t.setHours(h, m, 0, 0);
        setDueTime(t);
      }
    }
  }, [existingTask]);


  const submittingRef = useRef(false);

  const handleSave = useCallback(() => {
    if (submittingRef.current) return;
    const trimmed = description.trim();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter a task description.');
      return;
    }
    if (!user?.id || !activeHousehold?.id) {
      Alert.alert('Error', 'Session expired. Please sign in again.');
      return;
    }

    submittingRef.current = true;

    // Use the local-calendar formatter. `dueDate.toISOString().split('T')[0]`
    // would silently shift the date back by one day for any user in a
    // timezone ahead of UTC (IST, UTC+5:30 → picked Fri midnight reads as
    // Thursday in UTC). See formatLocalDateString in src/utils/date.ts.
    const dueDateStr = formatLocalDateString(dueDate);
    const dueTimeStr = dueTime
      ? `${String(dueTime.getHours()).padStart(2, '0')}:${String(dueTime.getMinutes()).padStart(2, '0')}:00`
      : null;

    const callbacks = {
      onSuccess: () => {
        showSuccess(isEditMode ? 'Task updated' : 'Task created');
        router.back();
      },
      onError: () => {
        showError('Something went wrong. Please try again.');
      },
      onSettled: () => { submittingRef.current = false; },
    };

    if (isEditMode && params.taskId) {
      updateTask.mutate(
        {
          taskId: params.taskId,
          userId: user.id,
          updates: {
            description: trimmed,
            priority,
            task_type: taskType,
            due_date: dueDateStr,
            due_time: dueTimeStr,
          },
        },
        callbacks,
      );
    } else {
      createTask.mutate(
        {
          description: trimmed,
          priority,
          task_type: taskType,
          energy_level: 'medium',
          tags: [],
          subtasks: [],
          due_date: dueDateStr,
          due_time: dueTimeStr,
          household_id: activeHousehold.id,
          created_by: user.id,
          status: 'due',
          assigned_to: null,
        },
        callbacks,
      );
    }
  }, [
    description, priority, taskType, dueDate, dueTime,
    user, activeHousehold, isEditMode, params.taskId,
    createTask, updateTask, router,
  ]);

  const handleDelete = useCallback(() => {
    if (!params.taskId || !user?.id) return;
    Alert.alert('Delete Task', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTaskMutation.mutate(
            { taskId: params.taskId!, userId: user!.id },
            {
              onSuccess: () => {
                showSuccess('Task deleted');
                router.back();
              },
              onError: () => {
                showError('Failed to delete task');
              },
            },
          );
        },
      },
    ]);
  }, [params.taskId, user, deleteTaskMutation, router]);

  const isSaving = createTask.isPending || updateTask.isPending;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {isEditMode ? 'Edit Task' : 'New Task'}
          </Text>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityLabel="Close"
            accessibilityRole="button"
          >
            <X size={24} color={colors.light.textPrimary} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Description */}
          <Text style={styles.label}>What needs to be done?</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Enter task description..."
            placeholderTextColor={colors.light.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            autoFocus={!isEditMode}
            maxLength={MAX_DESCRIPTION_LENGTH}
            accessibilityLabel="Task description"
          />
          <Text style={styles.charCount}>
            {description.length}/{MAX_DESCRIPTION_LENGTH}
          </Text>

          {/* Priority */}
          <Text style={styles.label}>Priority</Text>
          <View style={styles.pillRow}>
            {PRIORITIES.map((p) => (
              <Pressable
                key={p.key}
                style={[
                  styles.pill,
                  priority === p.key && { backgroundColor: p.bg, borderColor: p.color },
                ]}
                onPress={() => {
                  lightImpact();
                  setPriority(p.key);
                }}
                accessibilityLabel={`${p.label} priority`}
                accessibilityRole="radio"
                accessibilityState={{ selected: priority === p.key }}
              >
                <Text
                  style={[
                    styles.pillText,
                    priority === p.key && { color: p.color },
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Type */}
          <Text style={styles.label}>Type</Text>
          <View style={styles.pillRow}>
            {TYPES.map((t) => (
              <Pressable
                key={t.key}
                style={[
                  styles.pill,
                  taskType === t.key && styles.pillActive,
                ]}
                onPress={() => {
                  lightImpact();
                  setTaskType(t.key);
                }}
                accessibilityLabel={`${t.label} type`}
                accessibilityRole="radio"
                accessibilityState={{ selected: taskType === t.key }}
              >
                <Text
                  style={[
                    styles.pillText,
                    taskType === t.key && styles.pillTextActive,
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Due Date */}
          <View>
            <Text style={styles.label}>Due Date</Text>
            {Platform.OS === 'ios' ? (
              <DateTimePicker
                value={dueDate}
                mode="date"
                display="compact"
                minimumDate={new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())}
                maximumDate={new Date(new Date().getFullYear() + 2, 11, 31)}
                onChange={(_: DateTimePickerEvent, date?: Date) => {
                  if (date) setDueDate(date);
                }}
                style={styles.datePicker}
              />
            ) : (
              <>
                <Pressable
                  style={styles.dateButton}
                  onPress={() => setShowDatePicker(true)}
                  accessibilityLabel={`Due date: ${formatDateLabel(dueDate)}`}
                  accessibilityRole="button"
                >
                  <Calendar size={18} color={colors.light.cobalt} />
                  <Text style={styles.dateButtonText}>{formatDateLabel(dueDate)}</Text>
                </Pressable>
                {showDatePicker && (
                  <DateTimePicker
                    value={dueDate}
                    mode="date"
                    display="default"
                    onChange={(_: DateTimePickerEvent, date?: Date) => {
                      setShowDatePicker(false);
                      if (date) setDueDate(date);
                    }}
                  />
                )}
              </>
            )}
          </View>

          {/* Due Time */}
          <Text style={styles.label}>Time (optional)</Text>
          {dueTime ? (
            <View style={styles.timeRow}>
              {Platform.OS === 'ios' ? (
                <DateTimePicker
                  value={dueTime}
                  mode="time"
                  display="compact"
                  onChange={(_: DateTimePickerEvent, date?: Date) => {
                    if (date) setDueTime(date);
                  }}
                  style={styles.datePicker}
                />
              ) : (
                <Pressable
                  style={styles.dateButton}
                  onPress={() => setShowTimePicker(true)}
                  accessibilityLabel={`Due time: ${formatTimeButton(dueTime)}`}
                  accessibilityRole="button"
                >
                  <Clock size={18} color={colors.light.cobalt} />
                  <Text style={styles.dateButtonText}>{formatTimeButton(dueTime)}</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => setDueTime(null)}
                hitSlop={12}
                style={styles.removeTime}
                accessibilityLabel="Remove time"
                accessibilityRole="button"
              >
                <X size={16} color={colors.light.textMuted} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => {
                const now = new Date();
                now.setHours(now.getHours() + 1, 0, 0, 0);
                setDueTime(now);
                if (Platform.OS === 'android') setShowTimePicker(true);
              }}
              style={styles.addTimeButton}
              accessibilityLabel="Add a due time"
              accessibilityRole="button"
            >
              <Text style={styles.addTimeLink}>+ Add time</Text>
            </Pressable>
          )}
          {Platform.OS === 'android' && showTimePicker && dueTime && (
            <DateTimePicker
              value={dueTime}
              mode="time"
              display="default"
              onChange={(_: DateTimePickerEvent, date?: Date) => {
                setShowTimePicker(false);
                if (date) setDueTime(date);
              }}
            />
          )}

          {/* Save */}
          <PillButton
            title={isEditMode ? 'Save Changes' : 'Add Task'}
            variant="primary"
            size="lg"
            onPress={handleSave}
            loading={isSaving}
            disabled={isSaving || !description.trim()}
            style={styles.saveButton}
          />

          {/* Delete (edit mode only) */}
          {isEditMode && (
            <PillButton
              title="Delete Task"
              variant="ghost"
              size="md"
              icon={Trash2}
              onPress={handleDelete}
              loading={deleteTaskMutation.isPending}
              style={styles.deleteButton}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.canvas,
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
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.sm,
    marginTop: spacing.xl,
  },
  descriptionInput: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    padding: spacing.lg,
    minHeight: spacing['5xl'] + spacing['3xl'],
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  charCount: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    textAlign: 'right',
    marginTop: spacing.xs,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.light.border,
    backgroundColor: colors.light.raised,
  },
  pillActive: {
    backgroundColor: colors.light.cobaltWash,
    borderColor: colors.light.cobalt,
  },
  pillText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  pillTextActive: {
    color: colors.light.cobalt,
  },
  datePicker: {
    alignSelf: 'flex-start',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.border,
    alignSelf: 'flex-start',
  },
  dateButtonText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  removeTime: {
    padding: spacing.md,
  },
  addTimeButton: {
    paddingVertical: spacing.md,
    alignSelf: 'flex-start',
  },
  addTimeLink: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  saveButton: {
    marginTop: spacing['3xl'],
  },
  deleteButton: {
    marginTop: spacing.lg,
    alignSelf: 'center',
  },
});
