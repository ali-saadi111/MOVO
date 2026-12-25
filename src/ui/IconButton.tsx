import { View, type StyleProp, type ViewStyle } from 'react-native';

import { layout, radii, useTheme } from '@/theme';
import { GlassSurface } from './GlassSurface';
import { Icon } from './Icon';
import { Pop } from './motion';
import { Pressable } from './Pressable';
import type { IconName } from './symbols';
import { Text } from './Text';

type Props = {
  icon: IconName;
  label: string;
  onPress?: () => void;
  glass?: boolean;
  /** A solid round button for floating over the map or a photo. */
  floating?: boolean;
  size?: number;
  badge?: number | boolean;
  effectKey?: number;
  mirrorInRTL?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 48 pt hit area. The glass variant floats over the map or a photo. */
export function IconButton({ icon, label, onPress, glass, floating, size = layout.target, badge, effectKey, mirrorInRTL, style }: Props) {
  const t = useTheme();
  const inner = (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Pop trigger={icon} scale={1.25}><Icon name={icon} size={20} weight="medium" color="textPrimary" effect="bounce" effectKey={effectKey} mirrorInRTL={mirrorInRTL} /></Pop>
      {badge ? (
        <Pop trigger={badge} style={{ position: 'absolute', top: 7, end: 6, minWidth: typeof badge === 'number' ? 18 : 9, height: typeof badge === 'number' ? 18 : 9, borderRadius: 9, paddingHorizontal: typeof badge === 'number' ? 4 : 0, backgroundColor: typeof badge === 'number' ? t.colors.accent : '#E5484D', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t.colors.bgPrimary }}>
          {typeof badge === 'number' ? <Text variant="caption2" weight="700" tabular style={{ color: '#013447' }} maxFontSizeMultiplier={1.2}>{badge}</Text> : null}
        </Pop>
      ) : null}
    </View>
  );
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={style}>
      {glass ? <GlassSurface radius={radii.capsule} interactive>{inner}</GlassSurface>
        : floating ? <View style={{ borderRadius: size / 2, backgroundColor: t.colors.bgElevated, boxShadow: '0 4px 14px rgba(1,52,71,0.18)' }}>{inner}</View> : inner}
    </Pressable>
  );
}
