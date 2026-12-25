import LiquidGlass from 'liquid-glass-react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

/**
 * Web preview of Liquid Glass, built on rdev/liquid-glass-react: the full effect,
 * an SVG displacement map that bends the content behind the glass at its rim,
 * chromatic aberration, backdrop blur, rim light and specular shine. Nothing else is
 * layered on it: the library draws its own rim, shine and shadow. Chromium shows the refraction;
 * Safari and Firefox get the blur and rim only. The phone build uses Apple's own
 * Liquid Glass through expo-glass-effect instead (LiquidGlass.tsx).
 */
export function LiquidGlassFill({ width, height, radius, displacement = 64, elasticity = 0, frost }: { width: number; height: number; radius: number; tint?: number; displacement?: number; elasticity?: number; frost?: boolean }) {
  const t = useTheme();
  const dark = t.scheme === 'dark';
  if (!width || !height) return null;
  return (
    <View pointerEvents={elasticity ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
      {/* The library draws a heavy black drop shadow that its own rim then bends back into the glass as grey smudges. */}
      <style>{'.glass{box-shadow:none!important}'}</style>
      {frost ? (
        // Frosted backing: blurs whatever scrolls behind the glass and evens out its colour so labels stay readable.
        <View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: dark ? 'rgba(6,58,78,0.55)' : 'rgba(255,255,255,0.6)', backdropFilter: 'blur(22px) saturate(160%)', WebkitBackdropFilter: 'blur(22px) saturate(160%)', boxShadow: dark ? '0 10px 30px rgba(0,18,28,0.35)' : '0 8px 28px rgba(1,52,71,0.10)' } as never]} />
      ) : null}
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius }]}>
        <LiquidGlass
          displacementScale={displacement}
          blurAmount={0.08}
          saturation={180}
          aberrationIntensity={2}
          elasticity={elasticity}
          cornerRadius={radius}
          padding="0"
          // The library's overLight mode darkens the glass and adds a heavy black drop shadow; the frost already keeps it light.
          overLight={false}
          mode="standard"
          style={{ position: 'absolute', top: '50%', left: '50%' }}
        >
          <div style={{ width, height }} />
        </LiquidGlass>
      </View>
    </View>
  );
}
