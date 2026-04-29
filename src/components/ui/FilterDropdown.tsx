import React, { useState, useCallback, useRef } from 'react';
import { View, Text, Pressable, Animated, Modal, Dimensions, StyleSheet } from 'react-native';
import { ChevronDown, Check } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, motion } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { lightImpact } from '~/utils/haptics';

type FilterOption = {
  key: string;
  label: string;
};

type FilterDropdownProps = {
  label: string;
  options: FilterOption[];
  activeKey: string;
  onSelect: (key: string) => void;
};

const DROPDOWN_MIN_WIDTH = 160;
const DROPDOWN_OFFSET = spacing.xs;

export function FilterDropdown({ label, options, activeKey, onSelect }: FilterDropdownProps) {
  const [expanded, setExpanded] = useState(false);
  const [pillLayout, setPillLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const pillRef = useRef<View>(null);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const activeOption = options.find((o) => o.key === activeKey);
  const isFiltered = activeKey !== 'all';

  const close = useCallback(() => {
    Animated.timing(rotateAnim, {
      toValue: 0,
      duration: motion.fast,
      useNativeDriver: true,
    }).start();
    setExpanded(false);
  }, [rotateAnim]);

  const toggleExpanded = useCallback(() => {
    if (!expanded) {
      pillRef.current?.measureInWindow((x, y, width, height) => {
        if (width === 0 && height === 0) return;
        setPillLayout({ x, y, width, height });
        setExpanded(true);
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: motion.fast,
          useNativeDriver: true,
        }).start();
      });
    } else {
      close();
    }
  }, [expanded, rotateAnim, close]);

  const handleSelect = useCallback(
    (key: string) => {
      lightImpact();
      onSelect(key);
      close();
    },
    [onSelect, close]
  );

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View>
      <Pressable
        ref={pillRef}
        onPress={toggleExpanded}
        accessibilityLabel={`${label} filter: ${activeOption?.label ?? 'All'}`}
        accessibilityRole="button"
        accessibilityHint="Tap to change filter"
        style={[
          styles.pill,
          isFiltered && styles.pillActive,
          expanded && styles.pillExpanded,
        ]}
      >
        <Text style={[styles.pillLabel, isFiltered && styles.pillLabelActive]}>
          {isFiltered ? activeOption?.label : `${label}: All`}
        </Text>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <ChevronDown
            size={14}
            color={isFiltered ? colors.light.cobalt : colors.light.textMuted}
            strokeWidth={2.5}
          />
        </Animated.View>
      </Pressable>

      <Modal
        visible={expanded}
        transparent
        animationType="none"
        onRequestClose={close}
      >
        <Pressable style={styles.backdrop} onPress={close}>
          <View
            style={[
              styles.menu,
              {
                top: pillLayout.y + pillLayout.height + DROPDOWN_OFFSET,
                left: Math.min(pillLayout.x, Dimensions.get('window').width - DROPDOWN_MIN_WIDTH - spacing.lg),
                minWidth: DROPDOWN_MIN_WIDTH,
              },
            ]}
          >
            {options.map((option) => (
              <Pressable
                key={option.key}
                onPress={() => handleSelect(option.key)}
                accessibilityLabel={option.label}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: option.key === activeKey }}
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Text
                  style={[
                    styles.menuItemText,
                    option.key === activeKey && styles.menuItemTextActive,
                  ]}
                >
                  {option.label}
                </Text>
                {option.key === activeKey && (
                  <Check size={14} color={colors.light.cobalt} strokeWidth={2.5} />
                )}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.light.raised,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  pillActive: {
    backgroundColor: colors.light.cobaltWash,
    borderColor: colors.light.cobalt,
  },
  pillExpanded: {
    borderColor: colors.light.cobalt,
  },
  pillLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  pillLabelActive: {
    color: colors.light.cobalt,
  },
  backdrop: {
    flex: 1,
  },
  menu: {
    position: 'absolute',
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    paddingVertical: spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: spacing.xs },
    shadowOpacity: 0.12,
    shadowRadius: spacing.md,
    elevation: 8,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  menuItemPressed: {
    backgroundColor: colors.light.cobaltWash,
  },
  menuItemText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  menuItemTextActive: {
    fontFamily: fontFamily.semibold,
    color: colors.light.cobalt,
  },
});
