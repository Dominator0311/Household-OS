let Haptics: typeof import('expo-haptics') | null = null;
try {
  Haptics = require('expo-haptics');
} catch {
  Haptics = null;
}

export function lightImpact() {
  Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle.Light);
}

export function mediumImpact() {
  Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle.Medium);
}
