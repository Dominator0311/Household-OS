import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type CategoryItem = {
  key: string;
  label: string;
  emoji: string;
  count: number;
};

type Props = {
  categories: CategoryItem[];
  activeKey: string;
  onSelect: (key: string) => void;
};

/** 17% of screen width — adapts across iPhone SE to Pro Max */
export const SIDEBAR_WIDTH = '17%' as const;
const ICON_SIZE = 34;

export function CategorySidebar({ categories, activeKey, onSelect }: Props) {
  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {categories.map((cat) => {
        const isActive = cat.key === activeKey;
        return (
          <Pressable
            key={cat.key}
            onPress={() => onSelect(cat.key)}
            style={[styles.item, isActive && styles.itemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${cat.label}, ${cat.count} items`}
          >
            {isActive && <View style={styles.activeIndicator} />}
            <View style={[styles.iconCircle, isActive && styles.iconCircleActive]}>
              <Text style={styles.emoji}>{cat.emoji}</Text>
            </View>
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={2}
            >
              {cat.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexBasis: SIDEBAR_WIDTH,
    flexGrow: 1,
    flexShrink: 0,
    backgroundColor: colors.light.raised,
    minWidth: 60,
    maxWidth: 85,
  },
  content: {
    flexGrow: 1,
    paddingTop: spacing.xs,
    paddingBottom: 120,
  },
  item: {
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: 2,
    gap: 3,
    position: 'relative',
  },
  itemActive: {
    backgroundColor: colors.light.cobaltWash,
  },
  activeIndicator: {
    position: 'absolute',
    right: 0,
    top: spacing.xs,
    bottom: spacing.xs,
    width: 2.5,
    backgroundColor: colors.light.cobalt,
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
  },
  iconCircle: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: {
    backgroundColor: colors.light.cobaltWash,
    borderWidth: 1,
    borderColor: colors.light.cobalt,
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 13,
  },
  labelActive: {
    fontFamily: fontFamily.semibold,
    color: colors.light.cobalt,
  },
});
