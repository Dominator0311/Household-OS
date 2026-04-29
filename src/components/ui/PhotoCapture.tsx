import React from 'react';
import {
  View,
  Pressable,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  ActionSheetIOS,
  Platform,
} from 'react-native';
// Use expo-image (matches the rest of the codebase). Bare RN Image has no
// memory cache or disk cache and leaks memory in scrolling lists. Closes
// production-readiness audit H-09.
import { Image } from 'expo-image';
import { X, Plus } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

let ImagePicker: typeof import('expo-image-picker') | null = null;
try {
  ImagePicker = require('expo-image-picker');
} catch {
  ImagePicker = null;
}

type Props = {
  photos: string[];
  maxPhotos: number;
  onPhotosChange: (photos: string[]) => void;
};

const PICKER_OPTIONS = {
  quality: 0.7 as const,
  allowsEditing: false,
  mediaTypes: 'images' as const,
  exif: false,
  maxWidth: 1200,
  maxHeight: 1200,
};

export function PhotoCapture({ photos, maxPhotos, onPhotosChange }: Props) {
  const canAdd = photos.length < maxPhotos;

  const launchCamera = async () => {
    if (!ImagePicker) {
      Alert.alert('Unavailable', 'Camera requires a dev build.');
      return;
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Camera access is required to take photos.');
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
      if (!result.canceled && result.assets[0]) {
        onPhotosChange([...photos, result.assets[0].uri]);
      }
    } catch {
      Alert.alert('Error', 'Failed to open camera.');
    }
  };

  const launchLibrary = async () => {
    if (!ImagePicker) {
      Alert.alert('Unavailable', 'Photo library requires a dev build.');
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Photo library access is required.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
      if (!result.canceled && result.assets[0]) {
        onPhotosChange([...photos, result.assets[0].uri]);
      }
    } catch {
      Alert.alert('Error', 'Failed to open photo library.');
    }
  };

  const handleAdd = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Take Photo', 'Choose from Library'],
          cancelButtonIndex: 0,
        },
        (index) => {
          if (index === 1) launchCamera();
          if (index === 2) launchLibrary();
        },
      );
    } else {
      Alert.alert('Add Photo', '', [
        { text: 'Take Photo', onPress: launchCamera },
        { text: 'Choose from Library', onPress: launchLibrary },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const handleRemove = (index: number) => {
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {photos.map((uri, index) => (
        <View key={`${index}-${uri}`} style={styles.thumbWrapper}>
          <Image source={{ uri }} style={styles.thumb} />
          <Pressable
            style={styles.removeBtn}
            onPress={() => handleRemove(index)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Remove photo ${index + 1}`}
          >
            <X size={12} color={colors.light.raised} />
          </Pressable>
        </View>
      ))}
      {canAdd && (
        <Pressable style={styles.addBtn} onPress={handleAdd} accessibilityRole="button" accessibilityLabel="Add photo">
          <Plus size={22} color={colors.light.cobalt} />
          <Text style={styles.addLabel}>Add</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const THUMB_SIZE = 80;

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  thumbWrapper: {
    position: 'relative',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radii.sm,
  },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.light.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.light.cobalt,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },
});
