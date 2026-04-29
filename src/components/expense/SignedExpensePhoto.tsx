import React, { useEffect, useState } from 'react';
import { View, type StyleProp, type ImageStyle, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '~/theme/tokens';
import { getExpensePhotoSignedUrl } from '~/services/expenses';

type Props = {
  /** Storage path within the `expense-photos` bucket. */
  path: string;
  style?: StyleProp<ImageStyle>;
  /** Content fit for expo-image. Defaults to 'cover'. */
  contentFit?: 'cover' | 'contain' | 'fill' | 'scale-down' | 'none';
  accessibilityLabel?: string;
};

/**
 * Renders a receipt photo from the private `expense-photos` bucket.
 *
 * Fetches a short-lived signed URL on mount via getExpensePhotoSignedUrl,
 * shows a neutral placeholder while the URL is in flight, and renders the
 * image once available. Re-fetches when `path` changes; cancels safely on
 * unmount via a `cancelled` flag (no AbortController needed because the
 * signed-URL request is fast and the cost of letting it complete is zero).
 *
 * Note on performance: each instance triggers its own signed-URL request.
 * For an expense list with N visible photos this is N round-trips. The
 * Supabase storage `createSignedUrl` endpoint is fast (signs a JWT, no DB
 * read), so this is acceptable for typical expense lists. If a household
 * grows to dozens of visible photos at once, the right optimization is a
 * batch `createSignedUrls(paths[])` call in the service layer at fetch
 * time — note this in the audit doc as Tier 4 if/when it becomes a problem.
 */
export function SignedExpensePhoto({
  path,
  style,
  contentFit = 'cover',
  accessibilityLabel,
}: Props) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setUrl(null);
    getExpensePhotoSignedUrl(path).then((signedUrl) => {
      if (!cancelled) setUrl(signedUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (!url) {
    return <View style={[style as StyleProp<ViewStyle>, placeholderStyle]} />;
  }

  return (
    <Image
      source={{ uri: url }}
      style={style}
      contentFit={contentFit}
      accessibilityLabel={accessibilityLabel ?? 'Receipt photo'}
    />
  );
}

const placeholderStyle: ViewStyle = {
  backgroundColor: colors.light.canvas,
};
