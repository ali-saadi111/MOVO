import { forwardRef, type ComponentRef } from 'react';
import { Platform, StyleSheet, Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { textStyle, useTheme, type ColorTokens, type TypeVariant } from '@/theme';
import { displayFont, fontFor } from '@/theme/fonts';

export type TextColor = keyof Pick<ColorTokens, 'textPrimary' | 'textSecondary' | 'textTertiary' | 'textOnBrand' | 'tint' | 'accentText' | 'danger' | 'buttonPrimaryFg' | 'buttonSecondaryFg' | 'ratingPartly' | 'ratingNot' | 'accent'>;

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  color?: TextColor;
  weight?: TextStyle['fontWeight'];
  tabular?: boolean;
  align?: 'auto' | 'center';
  /** Campaign lettering (heavy, slanted) for page titles. */
  display?: boolean;
};


export const Text = forwardRef<ComponentRef<typeof RNText>, TextProps>(function Text(
  { variant = 'body', color = 'textPrimary', weight, tabular, align, display, style, ...rest },
  ref,
) {
  const t = useTheme();
  const base = textStyle(variant, { rtl: t.rtl, extraScale: t.textScale });
  const w = StyleSheet.flatten([base, weight ? { fontWeight: weight } : null, style])?.fontWeight;
  const family = display ? displayFont(t.rtl) : fontFor(w, t.rtl);
  return (
    <RNText
      ref={ref}
      allowFontScaling
      {...rest}
      style={[
        base,
        { color: t.colors[color] },
        weight ? { fontWeight: weight } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        align === 'center' ? { textAlign: 'center' } : { textAlign: Platform.OS === 'web' && t.rtl ? 'right' : 'auto' },
        style,
        // The family carries the weight; a separate fontWeight would make iOS fake-bold it.
        { fontFamily: family, fontWeight: 'normal' as TextStyle['fontWeight'] },
      ]}
    />
  );
});
