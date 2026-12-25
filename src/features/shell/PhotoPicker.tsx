import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { View } from 'react-native';
import Animated, { LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';

import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { radii, space, useTheme } from '@/theme';
import { Icon, Pressable, Text } from '@/ui';

const SIZE = 76;

/** Add a few photos from the phone's library, see them, and take one out again. */
export function PhotoPicker({ label, value, onChange, max = 3 }: { label: string; value: string[]; onChange: (uris: string[]) => void; max?: number }) {
  const t = useTheme();
  const tr = useT();
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: max - value.length, quality: 0.7 });
    if (r.canceled) return;
    haptic.light();
    onChange([...value, ...r.assets.map((a) => a.uri)].slice(0, max));
  };
  const layout = t.reduceMotion ? undefined : LinearTransition.springify().damping(24).stiffness(220);
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="subheadline" weight="600">{label}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {value.map((uri, i) => (
          <Animated.View key={uri} entering={ZoomIn.springify().damping(15).stiffness(200)} exiting={ZoomOut.duration(140)} layout={layout}>
            <Image source={{ uri }} style={{ width: SIZE, height: SIZE, borderRadius: radii.thumb }} contentFit="cover" accessibilityLabel={tr('photos.n', 'Photo {{n}}', { n: i + 1 })} />
            <Pressable feedback="scale" hitSlop={10} onPress={() => { haptic.selection(); onChange(value.filter((x) => x !== uri)); }} accessibilityRole="button" accessibilityLabel={tr('photos.remove', 'Remove photo {{n}}', { n: i + 1 })}
              style={{ position: 'absolute', top: -7, end: -7, width: 26, height: 26, borderRadius: 13, backgroundColor: t.colors.buttonPrimaryBg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="xmark" size={12} weight="bold" color={{ raw: t.colors.buttonPrimaryFg }} />
            </Pressable>
          </Animated.View>
        ))}
        {value.length < max ? (
          <Animated.View layout={layout}>
            <Pressable feedback="scale" onPress={pick} accessibilityRole="button" accessibilityLabel={tr('review.addPhoto', 'Add a photo')}
              style={{ width: SIZE, height: SIZE, borderRadius: radii.thumb, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.colors.separator, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="camera" size={22} color="tint" />
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}
