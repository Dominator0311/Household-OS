import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Platform } from 'react-native';
import { ChevronDown, ChevronUp, Plus, Check } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { HabitDotGrid } from './HabitDotGrid';
import type { HabitWithStats } from '~/features/tasks/types';

type Props = {
  habits: HabitWithStats[];
  todayDoneCount: number;
  weekPercent: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  onToggleHabit: (habitId: string, date: string) => void;
  onCreateHabit: (name: string) => void;
  isLoading: boolean;
};

function getWeekDateForIndex(index: number): string {
  const d = new Date();
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + mondayOffset + index);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function HabitsSection({
  habits,
  todayDoneCount,
  weekPercent,
  expanded,
  onToggleExpanded,
  onToggleHabit,
  onCreateHabit,
  isLoading,
}: Props) {
  const [showAddInput, setShowAddInput] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');

  if (isLoading && habits.length === 0) return null;
  if (habits.length === 0 && !expanded) return null;

  const handleAddHabit = () => {
    setShowAddInput(true);
    setNewHabitName('');
  };

  const handleSubmitHabit = () => {
    const trimmed = newHabitName.trim();
    if (trimmed) {
      onCreateHabit(trimmed);
      setShowAddInput(false);
      setNewHabitName('');
    }
  };

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.headerRow}
        onPress={onToggleExpanded}
        accessibilityRole="button"
        accessibilityLabel={`Habits: ${todayDoneCount} of ${habits.length} done today. ${expanded ? 'Collapse' : 'Expand'}`}
      >
        <Text style={styles.headerText}>
          Habits: {todayDoneCount}/{habits.length} done &middot; {weekPercent}% this week
        </Text>
        {expanded ? (
          <ChevronUp size={16} color={colors.light.textMuted} />
        ) : (
          <ChevronDown size={16} color={colors.light.textMuted} />
        )}
      </Pressable>

      {expanded ? (
        <View style={styles.expandedContent}>
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripContent}
          >
            {habits.map((habit) => (
              <View key={habit.id} style={styles.habitCard}>
                <HabitDotGrid
                  name={habit.name}
                  streak={habit.currentStreak}
                  weekDots={habit.weekDots}
                  onToggle={(dayIdx) => onToggleHabit(habit.id, getWeekDateForIndex(dayIdx))}
                  compact
                />
              </View>
            ))}
          </ScrollView>
          {showAddInput ? (
            <View style={styles.addInputRow}>
              <TextInput
                style={styles.addInput}
                value={newHabitName}
                onChangeText={setNewHabitName}
                placeholder="Habit name..."
                placeholderTextColor={colors.light.textMuted}
                autoFocus
                onSubmitEditing={handleSubmitHabit}
                returnKeyType="done"
              />
              <Pressable onPress={handleSubmitHabit} style={styles.addConfirm}>
                <Check size={16} color={colors.light.cobalt} />
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.addBtn} onPress={handleAddHabit}>
              <Plus size={14} color={colors.light.cobalt} />
              <Text style={styles.addText}>Add Habit</Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    ...shadows.sm,
  },
  headerText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    flex: 1,
  },
  expandedContent: {
    marginTop: spacing.sm,
  },
  stripContent: {
    gap: spacing.sm,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  habitCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...shadows.md,
    minWidth: 140,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  addText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  addInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  addInput: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.cobalt,
    paddingVertical: spacing.xs,
  },
  addConfirm: {
    padding: spacing.xs,
  },
});
