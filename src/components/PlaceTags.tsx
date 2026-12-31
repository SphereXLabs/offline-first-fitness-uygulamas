import { t } from '@/i18n';
import { View } from 'react-native';
import { C } from './theme';
import { T } from './ui';

export const PlaceTags = ({ home, gym }: { home: boolean; gym: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 4 }}>
    {[home && t('Ev'), gym && t('Salon')].filter(Boolean).map((label) => (
      <View key={String(label)} style={{ borderRadius: 6, backgroundColor: C.raised, paddingHorizontal: 7, paddingVertical: 2 }}>
        <T v="small" color={C.dim} style={{ fontSize: 12 }}>{label}</T>
      </View>
    ))}
  </View>
);
