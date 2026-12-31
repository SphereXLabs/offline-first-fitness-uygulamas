import { t } from '@/i18n';
import { router } from 'expo-router';
import { useState } from 'react';
import { Header } from '@/components/Help';
import { Sheet } from '@/components/Sheet';
import { C } from '@/components/theme';
import { Btn, Card, Chip, Empty, Field, Icon, ListRow, Screen, T, Wrap } from '@/components/ui';
import { createProgram, listPrograms } from '@/db/repos/programs';
import { PROGRAM_TYPES, type ProgramType } from '@/domain/labels';
import { useDb, useLive } from '@/hooks/db';

const hint = (type: ProgramType) => ({
  full_body: t('A ve B olmak üzere iki günle başlar.'),
  split: t('İtiş, Çekiş ve Bacak günleriyle başlar.'),
  custom: t('Tek boş günle başlar.'),
})[type];

export default function Programs() {
  const programs = useLive(listPrograms, []);
  const [creating, setCreating] = useState(false);
  return (
    <Screen top>
      <Header title={t('Programlar')} topic="programs" />
      {programs?.length === 0 && <Empty text={t('Elinde antrenörünün verdiği bir liste varsa içe aktar; yoksa programını günleri, hareketleri ve setleriyle sıfırdan kur.')} />}
      {programs?.map((p) => (
        <Card key={p.id}>
          <ListRow
            title={p.name}
            sub={t('{0} · {1} gün{2}', PROGRAM_TYPES.find((t) => t.value === p.type)?.label, p.day_count, p.is_active ? ` · ${t('Aktif')}` : '')}
            icon={p.is_active ? 'check-circle' : 'clipboard-text-outline'}
            iconColor={p.is_active ? C.green : C.dim}
            onPress={() => router.push(`/program/${p.id}`)}
          />
        </Card>
      ))}
      <Btn kind="primary" icon="file-import-outline" label={t('Listemi içe aktar')} onPress={() => router.push('/import?kind=workout')} />
      <Btn icon="plus" label={t('Yeni program')} onPress={() => setCreating(true)} />
      <Btn icon="format-list-bulleted" label={t('Hareket kütüphanesi')} onPress={() => router.push('/exercises')} />
      {creating && <CreateSheet onClose={() => setCreating(false)} />}
    </Screen>
  );
}

function CreateSheet({ onClose }: { onClose: () => void }) {
  const db = useDb();
  const [name, setName] = useState('');
  const [type, setType] = useState<ProgramType>('full_body');
  const create = async () => {
    const id = await createProgram(db, name.trim() || PROGRAM_TYPES.find((t) => t.value === type)!.label, type);
    onClose();
    router.push(`/program/${id}`);
  };
  return (
    <Sheet title={t('Yeni program')} onClose={onClose} footer={<Btn kind="primary" label={t('Oluştur')} onPress={create} />}>
      <Field label={t('Program adı')} value={name} onChangeText={setName} placeholder={t('Örn. Kış programım')} />
      <Wrap>{PROGRAM_TYPES.map((t) => <Chip key={t.value} label={t.label} on={type === t.value} onPress={() => setType(t.value)} />)}</Wrap>
      <T v="small"><Icon name="information-outline" size={14} color={C.dim} /> {hint(type)}{' '}{t('Hepsini sonradan değiştirebilirsin.')}</T>
    </Sheet>
  );
}
