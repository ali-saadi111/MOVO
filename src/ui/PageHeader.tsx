import { useId, type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { continuous, layout, radii, space, useTheme } from '@/theme';
import { Text } from './Text';
import { useTone } from './tone';

/** A page title in the campaign lettering. */
export function PageTitle({ children, lines = 2, style }: { children: string; lines?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const tone = useTone();
  const { width } = useWindowDimensions();
  const long = children.length > 20;
  const size = (long ? 28 : 36) * (width < 360 ? 0.88 : 1);
  return (
    <View style={style}>
      <Text display accessibilityRole="header" numberOfLines={lines} maxFontSizeMultiplier={1.4}
        style={{ fontSize: size, lineHeight: size * (t.rtl ? 1.4 : 1.16), letterSpacing: t.rtl ? 0 : -0.8, color: t.fields[tone].ink }}>{children}</Text>
    </View>
  );
}

/** The white sheet a page's content sits on, rising over its colour field or photo. */
export function PageSheet({ children, over, style }: { children?: ReactNode; /** Pull the sheet up over a photo. */ over?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ flexGrow: 1, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet, ...continuous, backgroundColor: t.colors.bgPrimary, paddingTop: space.lg, marginTop: over ? -radii.sheet : 0 }, style]}>{children}</View>
  );
}

/** Shades the top of a photo so the status bar and the round buttons stay readable on it. */
export function TopShade({ height = 110 }: { height?: number }) {
  const t = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  // Matches the status bar: white behind dark text, navy behind light text.
  const c = t.scheme === 'dark' ? t.colors.bgPrimary : '#FFFFFF';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height, bottom: undefined }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`ts${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c} stopOpacity={0.72} />
            <Stop offset="1" stopColor={c} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#ts${id})`} />
      </Svg>
    </View>
  );
}

/** Padding for content placed straight on the field, under the title. */
export const fieldInset: ViewStyle = { paddingHorizontal: layout.margin };
