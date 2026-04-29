import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react-native';
import { BottomSheetModal } from '~/components/ui';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { FocusTimerApi } from '~/features/tasks/hooks/useFocusTimer';
import type { FocusTimerMode } from '~/features/tasks/types';
import type { Task } from '~/types/models';

type Props = {
  timer: FocusTimerApi;
  boundTask: Task | undefined;
};

const MODES: Array<{ key: FocusTimerMode; label: string }> = [
  { key: 'focus', label: 'Focus' },
  { key: 'short', label: 'Short' },
  { key: 'long', label: 'Long' },
];

const AMBIENTS = ['Rain', 'Fire', 'Waves', 'Lo-fi', 'Silence'];

export function FocusTimerSheet({ timer, boundTask }: Props) {
  if (timer.isIdle) return null;

  const min = Math.floor(timer.displaySeconds / 60).toString().padStart(2, '0');
  const sec = (timer.displaySeconds % 60).toString().padStart(2, '0');
  const isBreak = timer.currentMode !== 'focus';

  return (
    <BottomSheetModal
      isOpen={!timer.isIdle}
      onClose={timer.close}
      snapPoints={['55%']}
    >
      <View style={styles.container}>
        {/* Mode tabs */}
        <View style={styles.modes}>
          {MODES.map((m) => (
            <Pressable
              key={m.key}
              style={[styles.modeBtn, timer.currentMode === m.key && styles.modeBtnActive]}
              onPress={() => timer.setMode(m.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: timer.currentMode === m.key }}
              accessibilityLabel={`${m.label} mode`}
            >
              <Text style={[styles.modeLbl, timer.currentMode === m.key && styles.modeLblActive]}>
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Timer display */}
        <View style={styles.timerDisplay}>
          <Text style={[styles.timerTime, isBreak && styles.timerBreak]}>
            {min}:{sec}
          </Text>
          <Text style={styles.timerLabel}>
            {timer.currentMode === 'focus' ? 'Focus Session' : timer.currentMode === 'short' ? 'Short Break' : 'Long Break'}
          </Text>
        </View>

        {/* Bound task */}
        {boundTask ? (
          <View style={styles.taskBadge}>
            <Text style={styles.taskText} numberOfLines={1}>
              {boundTask.description}
            </Text>
          </View>
        ) : null}

        {/* Ambient selector */}
        <View style={styles.ambientRow}>
          {AMBIENTS.map((a) => (
            <Pressable
              key={a}
              style={[styles.ambientChip, timer.ambient === a && styles.ambientActive]}
              onPress={() => timer.setAmbient(a)}
              accessibilityRole="radio"
              accessibilityState={{ selected: timer.ambient === a }}
              accessibilityLabel={`${a} ambient sound`}
            >
              <Text style={[styles.ambientText, timer.ambient === a && styles.ambientTextActive]}>
                {a}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <Pressable style={styles.ctrlBtn} onPress={timer.reset} accessibilityRole="button" accessibilityLabel="Reset timer">
            <RotateCcw size={18} color={colors.light.textSecondary} />
          </Pressable>

          <Pressable
            style={styles.playBtn}
            onPress={timer.isRunning ? timer.pause : timer.resume}
            accessibilityRole="button"
            accessibilityLabel={timer.isRunning ? 'Pause timer' : 'Resume timer'}
          >
            {timer.isRunning ? (
              <Pause size={22} color={colors.light.raised} />
            ) : (
              <Play size={22} color={colors.light.raised} />
            )}
          </Pressable>

          <Pressable style={styles.ctrlBtn} onPress={timer.skip} accessibilityRole="button" accessibilityLabel="Skip to next phase">
            <SkipForward size={18} color={colors.light.textSecondary} />
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['2xl'],
  },
  modes: {
    flexDirection: 'row',
    gap: spacing.xs,
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  modeBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(100,90,70,0.06)',
  },
  modeBtnActive: {
    backgroundColor: colors.light.cobalt,
  },
  modeLbl: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  modeLblActive: {
    color: colors.light.raised,
  },
  timerDisplay: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  timerTime: {
    fontFamily: fontFamily.bold,
    fontSize: 48,
    color: colors.light.cobalt,
    letterSpacing: -2,
  },
  timerBreak: {
    color: colors.light.warning,
  },
  timerLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
    marginTop: 2,
  },
  taskBadge: {
    alignSelf: 'center',
    backgroundColor: colors.light.cobaltWash,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.md,
    maxWidth: '80%',
  },
  taskText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
    textAlign: 'center',
  },
  ambientRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginBottom: spacing.xl,
  },
  ambientChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  ambientActive: {
    backgroundColor: colors.light.cobaltWash,
    borderColor: colors.light.cobalt,
  },
  ambientText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  ambientTextActive: {
    color: colors.light.cobalt,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.lg,
  },
  ctrlBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(100,90,70,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.light.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
