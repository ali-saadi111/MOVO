import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { layout, space, useTheme } from '@/theme';
import { Button } from './Button';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { go } from './nav';
import { Text } from './Text';

export type SheetProps = {
  title: string;
  /** Close (default) or Done; always visible (prompt §2.6). */
  dismissLabel?: 'close' | 'done' | 'cancel';
  onDismiss?: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Detent this sheet is presented at; used by the web preview frame. */
  detent?: number;
  scroll?: boolean;
};

/** Content of a native form sheet (the route sets presentation: 'formSheet'). */
export function Sheet({ title, dismissLabel = 'close', onDismiss, children, footer, scroll = true }: SheetProps) {
  const t = useTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const label = { close: tr('common.close', 'Close'), done: tr('common.done', 'Done'), cancel: tr('common.cancel', 'Cancel') }[dismissLabel];
  const Body = scroll ? ScrollView : View;
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bgElevated }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingStart: layout.margin, paddingEnd: layout.margin, paddingTop: space.lg, paddingBottom: space.xs, gap: space.sm }}>
        <Text display accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ flex: 1, fontSize: 24, lineHeight: t.rtl ? 36 : 29, letterSpacing: t.rtl ? 0 : -0.5 }}>{title}</Text>
        {dismissLabel === 'done' ? <Button label={label} variant="secondary" size="medium" fullWidth={false} onPress={onDismiss ?? go.back} /> : (
          <Pressable feedback="scale" onPress={onDismiss ?? go.back} accessibilityRole="button" accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.fill, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="xmark" size={16} weight="bold" color="textPrimary" />
          </Pressable>
        )}
      </View>
      <Body style={{ flex: 1 }} contentContainerStyle={scroll ? { paddingBottom: footer ? 140 : 32 } : undefined} keyboardShouldPersistTaps="handled">
        {children}
      </Body>
      {footer ? <View style={{ paddingHorizontal: layout.margin, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.md), gap: space.xs, backgroundColor: t.colors.bgElevated }}>{footer}</View> : null}
    </View>
  );
}
