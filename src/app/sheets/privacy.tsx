import { View } from 'react-native';

import { useT } from '@/i18n';
import { layout, space } from '@/theme';
import { ListRow, Section, Sheet, Text } from '@/ui';

/** What Movo promises, in plain words. The full legal text goes behind this before release. */
export default function Privacy() {
  const tr = useT();
  const none = { type: 'none' as const };
  return (
    <Sheet title={tr('settings.privacyTerms', 'Privacy and terms')} dismissLabel="done" detent={0.6}>
      <Section>
        <ListRow icon="figure.roll" title={tr('privacy.move', 'How you move stays yours')} subtitle={tr('privacy.moveSub', 'We use it to show places and products that fit you, and never for ads.')} subtitleLines={3} trailing={none} />
        <ListRow icon="heart.fill" title={tr('privacy.gifts', 'Donations go to the partner')} subtitle={tr('donate.keepsNothing', 'Movo keeps nothing from donations.')} subtitleLines={3} trailing={none} />
        <ListRow icon="person" title={tr('privacy.leave', 'You can leave any time')} subtitle={tr('privacy.leaveSub', 'Deleting your account removes your saved places, reviews and the people you care for.')} subtitleLines={3} trailing={none} />
      </Section>
      <View style={{ marginHorizontal: layout.margin, marginBottom: space.md }}>
        <Text variant="footnote" color="textSecondary">{tr('privacy.draft', 'This is a draft of the app. The full terms will be here before it opens to everyone.')}</Text>
      </View>
    </Sheet>
  );
}
