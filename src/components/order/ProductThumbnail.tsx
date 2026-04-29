import React from 'react';
import { Text, StyleProp, TextStyle } from 'react-native';
import { Image, ImageStyle } from 'expo-image';
import { getImageUrl } from '~/utils/imageUrl';

type Props = {
  imageUrl: string | null | undefined;
  fallbackIcon?: string | null;
  imageStyle?: StyleProp<ImageStyle>;
  placeholderStyle?: StyleProp<TextStyle>;
};

/** Renders a product image or emoji fallback. Routes through getImageUrl for transforms. */
export function ProductThumbnail({ imageUrl, fallbackIcon, imageStyle, placeholderStyle }: Props) {
  const url = getImageUrl(imageUrl, 'thumb');
  if (url) {
    return <Image source={{ uri: url }} style={imageStyle} contentFit="cover" />;
  }
  return <Text style={placeholderStyle}>{fallbackIcon ?? '📦'}</Text>;
}
