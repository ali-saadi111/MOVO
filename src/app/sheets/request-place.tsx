import { useState } from 'react';
import { View } from 'react-native';

import type { PlaceCategory } from '@/data';
import { PinDropMap } from '@/features/map/PinDropMap';
import { FormSent } from '@/features/shell/FormSent';
import { placeTypeLabel } from '@/features/labels';
import { useT } from '@/i18n';
import { layout, space } from '@/theme';
import { Button, ChipWrap, Sheet, Text, TextField } from '@/ui';

export default function RequestPlace() {
  const tr = useT();
  const [name, setName] = useState('');
  const [type, setType] = useState<PlaceCategory | null>(null);
  const [sent, setSent] = useState(false);
  if (sent) return <Sheet title={tr('request.title', 'Request a place')} detent={0.7}><FormSent title={tr('request.sent', 'Request sent')} body={tr('request.sentBody', 'Thanks. The team will visit and let you know.')} done={tr('common.done', 'Done')} /></Sheet>;
  const cats: PlaceCategory[] = ['cafe', 'restaurant', 'pharmacy', 'clinic', 'bank', 'shop', 'supermarket', 'outdoor'];
  return (
    <Sheet title={tr('request.title', 'Request a place')} detent={0.92} footer={<Button label={tr('request.send', 'Send request')} disabledReason={!name.trim() ? tr('request.needName', 'Add the place’s name') : !type ? tr('request.needType', 'Choose a type') : null} onPress={() => setSent(true)} />}>
      <View style={{ paddingHorizontal: layout.margin, gap: space.xl, paddingTop: space.xs }}>
        <TextField label={tr('request.name', 'Place name')} value={name} onChangeText={setName} />
        <View style={{ gap: space.sm }}>
          <Text variant="subheadline" weight="600">{tr('request.type', 'Type')}</Text>
          <ChipWrap options={cats.map((c) => ({ value: c, label: placeTypeLabel(tr, c) }))} value={type} onChange={setType} />
        </View>
        <View style={{ gap: space.sm }}>
          <Text variant="subheadline" weight="600">{tr('request.pin', 'Where is it?')}</Text>
          <PinDropMap label={tr('request.pinHint', 'Drag the map to place the pin')} />
          <Text variant="footnote" color="textSecondary">{tr('request.pinHint', 'Drag the map to place the pin')}</Text>
        </View>
      </View>
    </Sheet>
  );
}
