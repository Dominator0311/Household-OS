import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { BottomSheetModal } from '~/components/ui';
import type { SortOption } from '~/hooks/useStoreFilters';

let Haptics: typeof import('expo-haptics') | null = null;
try {
  Haptics = require('expo-haptics');
} catch {
  Haptics = null;
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  activeSort: SortOption;
  onSelect: (sort: SortOption) => void;
};

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'relevance', label: 'Relevance (default)' },
  { key: 'price_low_high', label: 'Price (low to high)' },
  { key: 'price_high_low', label: 'Price (high to low)' },
];

export function SortBottomSheet({ isOpen, onClose, activeSort, onSelect }: Props) {
  const handleSelect = (key: SortOption) => {
    onSelect(key);
    if (Haptics) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onClose();
  };

  return (
    <BottomSheetModal isOpen={isOpen} onClose={onClose} snapPoints={['35%']} title="Sort by">
      <View style={styles.list}>
        {SORT_OPTIONS.map((option) => {
          const isActive = activeSort === option.key;
          return (
            <Pressable
              key={option.key}
              style={styles.row}
              onPress={() => handleSelect(option.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={option.label}
            >
              <View style={[styles.radio, isActive && styles.radioActive]}>
                {isActive && <View style={styles.radioInner} />}
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </BottomSheetModal>
  );
}

const RADIO_SIZE = 20;
const RADIO_INNER = 10;

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  radio: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: RADIO_SIZE / 2,
    borderWidth: 1.5,
    borderColor: colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.light.cobalt,
  },
  radioInner: {
    width: RADIO_INNER,
    height: RADIO_INNER,
    borderRadius: RADIO_INNER / 2,
    backgroundColor: colors.light.cobalt,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  labelActive: {
    fontFamily: fontFamily.semibold,
    color: colors.light.cobalt,
  },
});
