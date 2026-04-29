import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, Clock, X } from 'lucide-react-native';
import { PillButton } from '~/components/ui';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatLocalDateString } from '~/utils/date';
import { lightImpact } from '~/utils/haptics';
import { parseTaskInput } from '~/features/tasks/utils/nlpParser';
import type { TaskPriority, EnergyLevel, Subtask } from '~/types/models';

const MAX_DESC = 500;

const PRIORITIES: Array<{ key: TaskPriority; label: string; color: string; bg: string }> = [
  { key: 'normal', label: 'Normal', color: colors.light.textMuted, bg: 'rgba(100,90,70,0.06)' },
  { key: 'important', label: 'Important', color: colors.light.warning, bg: colors.light.warningWash },
  { key: 'urgent', label: 'Urgent', color: colors.light.danger, bg: colors.light.dangerWash },
];

const ENERGIES: Array<{ key: EnergyLevel; label: string; color: string; bg: string }> = [
  { key: 'high', label: 'High', color: colors.light.danger, bg: colors.light.dangerWash },
  { key: 'medium', label: 'Medium', color: colors.light.warning, bg: colors.light.warningWash },
  { key: 'low', label: 'Low', color: colors.light.success, bg: colors.light.successWash },
];

const TYPES: Array<{ key: string; label: string }> = [
  { key: 'personal', label: 'Personal' },
  { key: 'staff', label: 'Staff' },
  { key: 'circle', label: 'Circle' },
];

const COMMON_TAGS = ['#deep-work', '#errand', '#waiting', '#household'];

type Props = {
  initialValues?: {
    description?: string;
    priority?: TaskPriority;
    energy_level?: EnergyLevel;
    task_type?: string;
    tags?: string[];
    subtasks?: Subtask[];
    due_date?: string | null;
    due_time?: string | null;
  };
  onSave: (values: {
    description: string;
    priority: TaskPriority;
    energy_level: EnergyLevel;
    task_type: string;
    tags: string[];
    subtasks: Subtask[];
    due_date: string;
    due_time: string | null;
  }) => void;
  onDelete?: () => void;
  isSaving: boolean;
  isEditMode: boolean;
};

export function TaskForm({ initialValues, onSave, onDelete, isSaving, isEditMode }: Props) {
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(initialValues?.priority ?? 'normal');
  const [energy, setEnergy] = useState<EnergyLevel>(initialValues?.energy_level ?? 'medium');
  const [taskType, setTaskType] = useState(initialValues?.task_type ?? 'personal');
  const [tags, setTags] = useState<string[]>(initialValues?.tags ?? []);
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialValues?.subtasks ?? []);
  const [dueDate, setDueDate] = useState(() => {
    if (initialValues?.due_date) return new Date(initialValues.due_date + 'T00:00:00');
    return new Date();
  });
  const [dueTime, setDueTime] = useState<Date | null>(() => {
    if (initialValues?.due_time) {
      const [h, m] = initialValues.due_time.split(':');
      const d = new Date();
      d.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);
      return d;
    }
    return null;
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

  // NLP parsing
  const parsed = useMemo(() => parseTaskInput(description), [description]);

  const handleDescriptionChange = useCallback((text: string) => {
    setDescription(text);
    const result = parseTaskInput(text);
    if (result.priority) setPriority(result.priority);
    if (result.energy) setEnergy(result.energy);
    if (result.tags.length > 0) {
      setTags((prev) => {
        const merged = new Set([...prev, ...result.tags]);
        return Array.from(merged);
      });
    }
  }, []);

  const toggleTag = useCallback((tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }, []);

  const addSubtask = useCallback(() => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { text: trimmed, done: false }]);
    setNewSubtask('');
  }, [newSubtask]);

  const toggleSubtask = useCallback((idx: number) => {
    setSubtasks((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, done: !s.done } : s)),
    );
  }, []);

  const removeSubtask = useCallback((idx: number) => {
    setSubtasks((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleSave = useCallback(() => {
    const trimmed = description.trim();
    if (!trimmed) return;
    const dueDateStr = formatLocalDateString(dueDate);
    const dueTimeStr = dueTime
      ? `${String(dueTime.getHours()).padStart(2, '0')}:${String(dueTime.getMinutes()).padStart(2, '0')}:00`
      : null;
    onSave({
      description: trimmed,
      priority,
      energy_level: energy,
      task_type: taskType,
      tags,
      subtasks,
      due_date: dueDateStr,
      due_time: dueTimeStr,
    });
  }, [description, priority, energy, taskType, tags, subtasks, dueDate, dueTime, onSave]);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Description with NLP */}
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={handleDescriptionChange}
        placeholder="e.g. Ship dashboard Friday p1 #deep-work"
        placeholderTextColor={colors.light.textMuted}
        multiline
        maxLength={MAX_DESC}
        autoFocus={!isEditMode}
      />
      <Text style={styles.charCount}>{description.length}/{MAX_DESC}</Text>

      {/* Parsed chips */}
      {parsed.tags.length > 0 || parsed.dateLabel || parsed.priority ? (
        <View style={styles.parsedRow}>
          <Text style={styles.parsedLabel}>Auto-parsed:</Text>
          {parsed.dateLabel ? <Text style={styles.parsedChip}>{parsed.dateLabel}</Text> : null}
          {parsed.priority ? <Text style={styles.parsedChip}>{parsed.priority.toUpperCase()}</Text> : null}
          {parsed.tags.map((t) => <Text key={t} style={styles.parsedChip}>{t}</Text>)}
        </View>
      ) : null}

      {/* Priority */}
      <Text style={styles.label}>Priority</Text>
      <View style={styles.pillRow}>
        {PRIORITIES.map((p) => (
          <Pressable
            key={p.key}
            style={[styles.optionPill, { backgroundColor: priority === p.key ? p.bg : 'rgba(100,90,70,0.04)' }]}
            onPress={() => { setPriority(p.key); lightImpact(); }}
          >
            <Text style={[styles.optionText, { color: priority === p.key ? p.color : colors.light.textMuted }]}>
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Energy */}
      <Text style={styles.label}>Energy</Text>
      <View style={styles.pillRow}>
        {ENERGIES.map((e) => (
          <Pressable
            key={e.key}
            style={[styles.optionPill, { backgroundColor: energy === e.key ? e.bg : 'rgba(100,90,70,0.04)' }]}
            onPress={() => { setEnergy(e.key); lightImpact(); }}
          >
            <Text style={[styles.optionText, { color: energy === e.key ? e.color : colors.light.textMuted }]}>
              {e.label}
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
            style={[styles.optionPill, taskType === t.key && styles.optionActive]}
            onPress={() => setTaskType(t.key)}
          >
            <Text style={[styles.optionText, taskType === t.key && styles.optionActiveText]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Tags */}
      <Text style={styles.label}>Labels</Text>
      <View style={styles.pillRow}>
        {COMMON_TAGS.map((tag) => (
          <Pressable
            key={tag}
            style={[styles.optionPill, tags.includes(tag) && styles.tagActive]}
            onPress={() => toggleTag(tag)}
          >
            <Text style={[styles.optionText, tags.includes(tag) && styles.tagActiveText]}>
              {tag}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Date */}
      <Text style={styles.label}>Due Date</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={dueDate}
          mode="date"
          display="compact"
          minimumDate={new Date()}
          onChange={(_, d) => d && setDueDate(d)}
        />
      ) : (
        <>
          <Pressable style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
            <Calendar size={16} color={colors.light.cobalt} />
            <Text style={styles.dateBtnText}>{formatLocalDateString(dueDate)}</Text>
          </Pressable>
          {showDatePicker ? (
            <DateTimePicker
              value={dueDate}
              mode="date"
              display="default"
              minimumDate={new Date()}
              onChange={(_, d) => { setShowDatePicker(false); if (d) setDueDate(d); }}
            />
          ) : null}
        </>
      )}

      {/* Time (optional) */}
      {dueTime ? (
        <View style={styles.timeRow}>
          <Text style={styles.label}>Due Time</Text>
          <Pressable onPress={() => setDueTime(null)} hitSlop={8}>
            <X size={14} color={colors.light.textMuted} />
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => { const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); setDueTime(d); }}>
          <Text style={styles.addTimeText}>+ Add time</Text>
        </Pressable>
      )}
      {dueTime && Platform.OS === 'ios' ? (
        <DateTimePicker
          value={dueTime}
          mode="time"
          display="compact"
          onChange={(_, d) => d && setDueTime(d)}
        />
      ) : null}
      {dueTime && Platform.OS === 'android' ? (
        <>
          <Pressable style={styles.dateBtn} onPress={() => setShowTimePicker(true)}>
            <Clock size={16} color={colors.light.cobalt} />
            <Text style={styles.dateBtnText}>
              {`${String(dueTime.getHours()).padStart(2, '0')}:${String(dueTime.getMinutes()).padStart(2, '0')}`}
            </Text>
          </Pressable>
          {showTimePicker ? (
            <DateTimePicker
              value={dueTime}
              mode="time"
              display="default"
              onChange={(_, d) => { setShowTimePicker(false); if (d) setDueTime(d); }}
            />
          ) : null}
        </>
      ) : null}

      {/* Subtasks */}
      <Text style={styles.label}>Subtasks</Text>
      {subtasks.map((s, i) => (
        <View key={i} style={styles.subtaskRow}>
          <Pressable onPress={() => toggleSubtask(i)} style={styles.subtaskCheck}>
            <View style={[styles.subtaskDot, s.done && styles.subtaskDotDone]} />
          </Pressable>
          <Text style={[styles.subtaskText, s.done && styles.subtaskDone]}>{s.text}</Text>
          <Pressable onPress={() => removeSubtask(i)} hitSlop={8}>
            <X size={14} color={colors.light.textMuted} />
          </Pressable>
        </View>
      ))}
      <View style={styles.subtaskInputRow}>
        <TextInput
          style={styles.subtaskInput}
          value={newSubtask}
          onChangeText={setNewSubtask}
          placeholder="Add subtask..."
          placeholderTextColor={colors.light.textMuted}
          onSubmitEditing={addSubtask}
          returnKeyType="done"
        />
        {newSubtask.trim() ? (
          <Pressable onPress={addSubtask}>
            <Text style={styles.addSubBtn}>Add</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Save */}
      <PillButton
        title={isEditMode ? 'Save Changes' : 'Add Task'}
        variant="primary"
        onPress={handleSave}
        loading={isSaving}
        disabled={!description.trim()}
        style={styles.saveBtn}
      />

      {/* Delete (edit mode) */}
      {isEditMode && onDelete ? (
        <PillButton
          title="Delete Task"
          variant="ghost"
          onPress={onDelete}
          style={styles.deleteBtn}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  input: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body + 1,
    color: colors.light.textPrimary,
    borderBottomWidth: 2,
    borderBottomColor: colors.light.cobalt,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
    minHeight: 44,
  },
  charCount: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    textAlign: 'right',
    marginBottom: spacing.md,
  },
  parsedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
    backgroundColor: colors.light.cobaltWash,
    borderRadius: radii.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  parsedLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },
  parsedChip: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobaltDeep,
    backgroundColor: colors.light.raised,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  label: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  optionPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(100,90,70,0.04)',
  },
  optionActive: {
    backgroundColor: colors.light.cobalt,
  },
  optionActiveText: {
    color: colors.light.raised,
  },
  optionText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  tagActive: {
    backgroundColor: colors.light.cobalt,
  },
  tagActiveText: {
    color: colors.light.raised,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  dateBtnText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addTimeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
    marginTop: spacing.sm,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  subtaskCheck: { padding: 2 },
  subtaskDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.light.border,
  },
  subtaskDotDone: {
    backgroundColor: colors.light.cobalt,
    borderColor: colors.light.cobalt,
  },
  subtaskText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    flex: 1,
  },
  subtaskDone: {
    textDecorationLine: 'line-through',
    color: colors.light.textMuted,
  },
  subtaskInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  subtaskInput: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  addSubBtn: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  saveBtn: {
    marginTop: spacing.xl,
  },
  deleteBtn: {
    marginTop: spacing.sm,
  },
});
