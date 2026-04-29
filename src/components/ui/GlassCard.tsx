import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle, Platform } from 'react-native';
import { colors, radii } from '~/theme/tokens';

let BlurView: React.ComponentType<any> | null = null;
try {
  // expo-blur is a native module — falls back to flat surface in Expo Go
  BlurView = require('expo-blur').BlurView;
} catch {
  BlurView = null;
}

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
};

export function GlassCard({ children, style, intensity = 40 }: Props) {
  if (BlurView && Platform.OS !== 'web') {
    return (
      <View style={[styles.outer, style]}>
        <BlurView intensity={intensity} tint="light" style={StyleSheet.absoluteFill} />
        <View style={styles.overlay} />
        <View style={styles.content}>{children}</View>
      </View>
    );
  }

  // Fallback: semi-transparent white (works in Expo Go + web)
  return (
    <View style={[styles.outer, styles.fallback, style]}>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  fallback: {
    backgroundColor: colors.light.glass,
  },
  content: {
    position: 'relative',
  },
});
