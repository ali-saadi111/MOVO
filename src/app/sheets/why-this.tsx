import { View } from 'react-native';

import { mobilityLabel } from '@/features/labels';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { useFilters } from '@/stores/filters';
import { layout, space } from '@/theme';
import { Button, ListRow, Section, Sheet, Text, go, showBanner, useMobilityFor } from '@/ui';

export default function WhyThis() {
  const tr = useT();
  const mob = useMobilityFor();
  const skip = useFilters((s) => s.picksSkip);
  const setPicks = useFilters((s) => s.setPicks);
  const tell = (title: string, body?: string, onPress?: () => void) => { haptic.success(); go.back(() => showBanner({ icon: 'sparkles', tone: 'mint', title, body, onPress })); };
  return (
    <Sheet title={tr('why.title', 'Why you’re seeing this')} detent={0.62}>
      <Section header={tr('why.reasons', 'Because')}>
        <ListRow icon="figure.roll" title={tr('why.r1', 'You told us you use a {{m}}', { m: mobilityLabel(tr, mob ?? 'manual').toLowerCase() })} trailing={{ type: 'none' }} />
        <ListRow icon="star" title={tr('why.r2', 'People who move like you rated these highly')} trailing={{ type: 'none' }} />
      </Section>
      <Section>
        <ListRow icon="hand.thumbsup" title={tr('why.more', 'More like this')} onPress={() => tell(tr('why.moreDone', 'We’ll look for more like these'))} />
        <ListRow icon="hand.thumbsdown" title={tr('why.fewer', 'Fewer like this')} onPress={() => { setPicks({ picksSkip: skip + 8 }); tell(tr('why.fewerDone', 'Here are some different picks')); }} />
        <ListRow icon="eye.slash" title={tr('why.hide', 'Hide “For you”')} onPress={() => { setPicks({ picksHidden: true }); tell(tr('why.hideDone', '“Picked for you” is hidden'), tr('why.hideUndo', 'Tap here to bring it back, or turn it on in Settings.'), () => setPicks({ picksHidden: false })); }} />
      </Section>
      <View style={{ paddingHorizontal: layout.margin, gap: space.xs }}>
        <Text variant="footnote" color="textSecondary">{tr('why.note', 'We never use your health details for ads.')}</Text>
        <Button label={tr('why.change', 'Change what matters to me')} variant="secondary" onPress={() => { go.back(() => go.push('/(onboarding)/how-you-move')); }} />
      </View>
    </Sheet>
  );
}
