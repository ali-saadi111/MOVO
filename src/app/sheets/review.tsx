import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { sync } from '@/data';
import { PhotoPicker } from '@/features/shell/PhotoPicker';
import { FormSent } from '@/features/shell/FormSent';
import { useLocalized, useT } from '@/i18n';
import { EMPTY_DRAFT, useDrafts } from '@/stores/drafts';
import { layout, space } from '@/theme';
import { Button, Sheet, StarRating, Text, TextField } from '@/ui';

export default function Review() {
  const { place, product } = useLocalSearchParams<{ place?: string; product?: string }>();
  const tr = useT();
  const loc = useLocalized();
  const key = `review:${place ?? product}`;
  const draft = useDrafts((s) => s.drafts[key] ?? EMPTY_DRAFT) as { stars?: number; text?: string };
  const save = useDrafts((s) => s.save);
  const clear = useDrafts((s) => s.clear);
  const [photos, setPhotos] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const stars = draft.stars ?? 0;
  const text = draft.text ?? '';
  const name = place ? loc(sync.place(place)?.name ?? { en: '', ar: null }) : loc(sync.product(product ?? '')?.name ?? { en: '', ar: null });
  if (sent) return <Sheet title={tr('review.title', 'Write a review')} detent={0.7}><FormSent title={tr('review.sentTitle', 'Waiting for the team')} body={tr('review.sentBody', 'Reviews appear once the team has read them, usually within a day.')} done={tr('common.done', 'Done')} /></Sheet>;
  return (
    <Sheet title={tr('review.title', 'Write a review')} detent={0.92} footer={<Button label={tr('review.send', 'Send review')} disabledReason={stars ? null : tr('review.needStars', 'Choose a star rating')} onPress={() => { clear(key); setSent(true); }} />}>
      <View style={{ paddingHorizontal: layout.margin, gap: space.xl, paddingTop: space.xs }}>
        <Text variant="headline">{name}</Text>
        <View style={{ gap: space.xs }}>
          <Text variant="subheadline" weight="600">{tr('review.stars', 'Your rating')}</Text>
          <StarRating value={stars} onChange={(n) => save(key, { ...draft, stars: n })} size={30} label={tr('review.stars', 'Your rating')} />
        </View>
        <TextField label={tr('review.text', 'What should others know? (optional)')} value={text} onChangeText={(v) => save(key, { ...draft, text: v })} multiline maxLength={500} />
        <PhotoPicker label={tr('review.photos', 'Photos (up to 3)')} value={photos} onChange={setPhotos} />
      </View>
    </Sheet>
  );
}
