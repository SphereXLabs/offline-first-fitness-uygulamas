import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { Btn, Card, confirm, Divider, Empty, ListRow, Screen, T } from '@/components/ui';
import { deleteDoc, listDocs, type ImportDoc } from '@/db/repos/imports';
import { fmtDay, toDay } from '@/domain/dates';
import { useDb, useLive } from '@/hooks/db';
import { t } from '@/i18n';

const icons = { workout: 'dumbbell', nutrition: 'food-apple-outline', lab: 'test-tube' } as const;

export default function Imports() {
  const db = useDb();
  const docs = useLive(listDocs, []);
  const [open, setOpen] = useState<ImportDoc | null>(null);
  return (
    <Screen>
      <Stack.Screen options={{ title: t('İçe aktarılan belgeler') }} />
      <T v="small">{t('Yalnızca okunan metin saklanır; fotoğraf ve PDF\'in kendisi kopyalanmaz.')}</T>
      {docs?.length === 0 && <Empty text={t('Henüz içe aktardığın belge yok.')} />}
      {!!docs?.length && (
        <Card style={{ gap: 4 }}>
          {docs.map((d, i) => (
            <View key={d.id}>{i > 0 && <Divider />}<ListRow icon={icons[d.kind]} title={d.title} sub={fmtDay(toDay(new Date(d.created_at)))} onPress={() => setOpen(d)} /></View>
          ))}
        </Card>
      )}
      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)} footer={
          <>
            <Btn icon="file-import-outline" label={t('Yeniden içe aktar')} onPress={() => { setOpen(null); router.push(`/import?doc=${open.id}`); }} />
            <Btn kind="danger" label={t('Metni sil')} onPress={() => confirm(t('{0} silinsin mi?', open.title), t('Bu metinden oluşturulan kayıtlar kalır.'), t('Sil'), () => { setOpen(null); void deleteDoc(db, open.id); })} />
          </>
        }>
          <T selectable>{open.text}</T>
        </Sheet>
      )}
    </Screen>
  );
}
