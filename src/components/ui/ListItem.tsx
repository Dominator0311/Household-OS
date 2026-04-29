import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { colors, spacing, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type Props = {
  title: string;
  subtitle?: string;
  leftIcon?: React.ComponentType<{ size: number; color: string }>;
  rightAccessory?: React.ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
};

export function ListItem({
  title,
  subtitle,
  leftIcon: LeftIcon,
  rightAccessory,
  onPress,
  showChevron = true,
}: Props) {
  if (onPress) {
    return (
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      >
        <ListItemContent
          title={title}
          subtitle={subtitle}
          leftIcon={LeftIcon}
          rightAccessory={rightAccessory}
          showChevron={showChevron}
          hasPress
        />
      </Pressable>
    );
  }

  return (
    <View style={styles.row}>
      <ListItemContent
        title={title}
        subtitle={subtitle}
        leftIcon={LeftIcon}
        rightAccessory={rightAccessory}
        showChevron={false}
        hasPress={false}
      />
    </View>
  );
}

function ListItemContent({
  title,
  subtitle,
  leftIcon: LeftIcon,
  rightAccessory,
  showChevron,
  hasPress,
}: {
  title: string;
  subtitle?: string;
  leftIcon?: React.ComponentType<{ size: number; color: string }>;
  rightAccessory?: React.ReactNode;
  showChevron: boolean;
  hasPress: boolean;
}) {
  return (
    <>
      {LeftIcon && (
        <View style={styles.iconCircle}>
          <LeftIcon size={20} color={colors.light.cobalt} />
        </View>
      )}
      <View style={styles.textContainer}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>
      {rightAccessory}
      {showChevron && hasPress && (
        <ChevronRight size={18} color={colors.light.textMuted} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  pressed: {
    opacity: 0.7,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  subtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginTop: 2,
  },
});
