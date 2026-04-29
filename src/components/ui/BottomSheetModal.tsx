import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Modal, Pressable, Platform } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type GorhomBottomSheetModalType = {
  present: () => void;
  dismiss: () => void;
};

// Dynamic require for native bottom sheet — types are unresolvable at compile time
// because the import is conditional (try/catch). Using `any` is intentional here.
// The NativeSheet component only renders when GorhomModal !== null (gated in BottomSheetModal).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let GorhomModal: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let GorhomBottomSheetView: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let GorhomBackdrop: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let GorhomBottomSheetScrollView: any = null;
try {
  const mod = require('@gorhom/bottom-sheet');
  GorhomModal = mod.BottomSheetModal;
  GorhomBottomSheetView = mod.BottomSheetView;
  GorhomBackdrop = mod.BottomSheetBackdrop;
  GorhomBottomSheetScrollView = mod.BottomSheetScrollView;
} catch {
  GorhomModal = null;
}

type Props = {
  snapPoints?: (string | number)[];
  children: React.ReactNode;
  onClose: () => void;
  title?: string;
  isOpen?: boolean;
};

function NativeSheet({ snapPoints = ['50%'], children, onClose, title, isOpen }: Props) {
  const ref = useRef<GorhomBottomSheetModalType>(null);
  const snaps = useMemo(() => snapPoints, [JSON.stringify(snapPoints)]);

  useEffect(() => {
    if (isOpen) {
      ref.current?.present();
    } else {
      ref.current?.dismiss();
    }
  }, [isOpen]);

  const renderBackdrop = useCallback(
    (props: Record<string, unknown>) => (
      <GorhomBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.4}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <GorhomModal
      ref={ref}
      snapPoints={snaps}
      enablePanDownToClose
      onDismiss={onClose}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={styles.handle}
      backgroundStyle={styles.sheetBg}
      keyboardBehavior="interactive"
    >
      <GorhomBottomSheetView style={styles.content}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {children}
      </GorhomBottomSheetView>
    </GorhomModal>
  );
}

function FallbackSheet({ children, onClose, title, isOpen }: Props) {
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View />
      </Pressable>
      <View style={styles.fallbackSheet}>
        <View style={styles.handleBar} />
        {title ? <Text style={styles.title}>{title}</Text> : null}
        <View style={styles.content}>{children}</View>
      </View>
    </Modal>
  );
}

/**
 * Use inside BottomSheetModal content when the children need to scroll.
 * Resolves the Android gesture conflict where a plain ScrollView inside
 * a gorhom bottom sheet steals pan gestures and prevents sheet dismissal.
 */
export const SheetScrollView = GorhomBottomSheetScrollView ?? ScrollView;

export function BottomSheetModal(props: Props) {
  if (GorhomModal && Platform.OS !== 'web') {
    return <NativeSheet {...props} />;
  }
  return <FallbackSheet {...props} />;
}

const styles = StyleSheet.create({
  handle: {
    backgroundColor: colors.light.textMuted,
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  sheetBg: {
    backgroundColor: colors.light.raised,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  fallbackSheet: {
    backgroundColor: colors.light.raised,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing['4xl'],
    maxHeight: '60%',
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.light.textMuted,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
});
