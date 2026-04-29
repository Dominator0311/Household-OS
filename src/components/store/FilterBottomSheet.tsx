import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Check, X, Search } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { BottomSheetModal } from '~/components/ui';
import type { FilterSection, PriceRange } from '~/hooks/useStoreFilters';

type FilterOption = {
  key: string;
  label: string;
  count: number;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  initialSection: FilterSection;
  typeCounts: FilterOption[];
  selectedTypes: string[];
  onToggleType: (key: string) => void;
  priceRangeCounts: FilterOption[];
  selectedPriceRanges: string[];
  onTogglePriceRange: (key: PriceRange) => void;
  propertyCounts: FilterOption[];
  selectedProperties: string[];
  onToggleProperty: (key: string) => void;
  onClear: () => void;
  onApply: () => void;
};

const SECTIONS: { key: FilterSection; label: string }[] = [
  { key: 'type', label: 'Type' },
  { key: 'price', label: 'Price' },
  { key: 'properties', label: 'Properties' },
];

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
      {checked && <Check size={14} color={colors.light.raised} />}
    </View>
  );
}

export function FilterBottomSheet({
  isOpen,
  onClose,
  initialSection,
  typeCounts,
  selectedTypes,
  onToggleType,
  priceRangeCounts,
  selectedPriceRanges,
  onTogglePriceRange,
  propertyCounts,
  selectedProperties,
  onToggleProperty,
  onClear,
  onApply,
}: Props) {
  const [activeSection, setActiveSection] = useState<FilterSection>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setActiveSection(initialSection);
      setSearchQuery('');
    }
  }, [isOpen, initialSection]);

  const selectedChips = useMemo(() => {
    const chips: { key: string; label: string; section: FilterSection }[] = [];
    for (const t of selectedTypes) {
      chips.push({ key: `type:${t}`, label: t, section: 'type' });
    }
    for (const p of selectedPriceRanges) {
      const match = priceRangeCounts.find((r) => r.key === p);
      if (match) chips.push({ key: `price:${p}`, label: match.label, section: 'price' });
    }
    for (const p of selectedProperties) {
      chips.push({ key: `prop:${p}`, label: p, section: 'properties' });
    }
    return chips;
  }, [selectedTypes, selectedPriceRanges, selectedProperties, priceRangeCounts]);

  const currentOptions = useMemo(() => {
    let options: FilterOption[];
    if (activeSection === 'type') options = typeCounts;
    else if (activeSection === 'price') options = priceRangeCounts;
    else options = propertyCounts;

    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [activeSection, typeCounts, priceRangeCounts, propertyCounts, searchQuery]);

  const selectedSet = useMemo(() => {
    if (activeSection === 'type') return new Set(selectedTypes);
    if (activeSection === 'price') return new Set(selectedPriceRanges);
    return new Set(selectedProperties);
  }, [activeSection, selectedTypes, selectedPriceRanges, selectedProperties]);

  const handleToggle = (key: string) => {
    if (activeSection === 'type') onToggleType(key);
    else if (activeSection === 'price') onTogglePriceRange(key as PriceRange);
    else onToggleProperty(key);
  };

  const handleRemoveChip = (chip: { key: string; label: string; section: FilterSection }) => {
    if (chip.section === 'type') onToggleType(chip.label);
    else if (chip.section === 'price') onTogglePriceRange(chip.key.replace('price:', '') as PriceRange);
    else onToggleProperty(chip.key.replace('prop:', ''));
  };

  const sectionSelectedCount = (section: FilterSection): number => {
    if (section === 'type') return selectedTypes.length;
    if (section === 'price') return selectedPriceRanges.length;
    return selectedProperties.length;
  };

  return (
    <BottomSheetModal isOpen={isOpen} onClose={onClose} snapPoints={['75%']} title="Filters">
      <View style={styles.container}>
        <View style={styles.searchBar}>
          <Search size={16} color={colors.light.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search across filters..."
            placeholderTextColor={colors.light.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
        </View>

        {selectedChips.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
            style={styles.chipsContainer}
          >
            {selectedChips.map((chip) => (
              <Pressable
                key={chip.key}
                style={styles.chip}
                onPress={() => handleRemoveChip(chip)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${chip.label} filter`}
              >
                <Text style={styles.chipText}>{chip.label}</Text>
                <X size={12} color={colors.light.cobalt} />
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={styles.splitPanel}>
          <View style={styles.sidebar}>
            {SECTIONS.map((section) => {
              const isActive = activeSection === section.key;
              const count = sectionSelectedCount(section.key);
              return (
                <Pressable
                  key={section.key}
                  style={[styles.sidebarItem, isActive && styles.sidebarItemActive]}
                  onPress={() => {
                    setActiveSection(section.key);
                    setSearchQuery('');
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                >
                  {isActive && <View style={styles.sidebarAccent} />}
                  <Text style={[styles.sidebarText, isActive && styles.sidebarTextActive]}>
                    {section.label}
                    {count > 0 ? ` (${count})` : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
            {currentOptions.map((option) => {
              const isChecked = selectedSet.has(option.key);
              return (
                <Pressable
                  key={option.key}
                  style={styles.optionRow}
                  onPress={() => handleToggle(option.key)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isChecked }}
                  accessibilityLabel={`${option.label}, ${option.count} products`}
                >
                  <Text style={styles.optionLabel}>
                    {option.label} ({option.count})
                  </Text>
                  <Checkbox checked={isChecked} />
                </Pressable>
              );
            })}
            {currentOptions.length === 0 && (
              <Text style={styles.emptyText}>No matches</Text>
            )}
          </ScrollView>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={styles.clearButton}
            onPress={onClear}
            accessibilityRole="button"
            accessibilityLabel="Clear all filters"
          >
            <Text style={styles.clearText}>Clear Filter</Text>
          </Pressable>
          <Pressable
            style={styles.applyButton}
            onPress={onApply}
            accessibilityRole="button"
            accessibilityLabel="Apply filters"
          >
            <Text style={styles.applyText}>Apply</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  );
}

const CHECKBOX_SIZE = 20;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.light.canvas,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    padding: 0,
  },
  chipsContainer: {
    maxHeight: 36,
  },
  chipsRow: {
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.light.cobaltWash,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  chipText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  splitPanel: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.border,
    overflow: 'hidden',
  },
  sidebar: {
    width: '35%',
    backgroundColor: colors.light.canvas,
    borderRightWidth: 1,
    borderRightColor: colors.light.border,
  },
  sidebarItem: {
    position: 'relative',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  sidebarItemActive: {
    backgroundColor: colors.light.cobaltWash,
  },
  sidebarAccent: {
    position: 'absolute',
    right: 0,
    top: spacing.sm,
    bottom: spacing.sm,
    width: 3,
    backgroundColor: colors.light.cobalt,
    borderRadius: 1.5,
  },
  sidebarText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textSecondary,
  },
  sidebarTextActive: {
    fontFamily: fontFamily.semibold,
    color: colors.light.cobalt,
  },
  optionsList: {
    flex: 1,
    backgroundColor: colors.light.raised,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.light.border,
  },
  optionLabel: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  emptyText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
    textAlign: 'center',
    paddingTop: spacing['3xl'],
  },
  checkbox: {
    width: CHECKBOX_SIZE,
    height: CHECKBOX_SIZE,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.light.cobalt,
    borderColor: colors.light.cobalt,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  clearButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.light.cobalt,
  },
  clearText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  applyButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.light.cobalt,
  },
  applyText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.raised,
  },
});
