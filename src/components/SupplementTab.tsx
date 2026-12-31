import { t } from '@/i18n';
import { useState } from 'react';
import { View } from 'react-native';
import { getSetting, setSetting, type ReminderSlots } from '@/db/repos/settings';
import {
  deleteSupplement, findOverlaps, listOverlapNotes, listSupplements, saveOverlapNote, saveSupplement, type Overlap, type Supplement, type SupplementInput,
} from '@/db/repos/supplements';
import { parseTime } from '@/domain/dates';
import { INTAKES, TIMINGS, type Timing } from '@/domain/labels';
import { useDb, useLive } from '@/hooks/db';
import { ensurePermission, rescheduleSupplements } from '@/services/notifications';
import { Sheet } from './Sheet';
import { SupplementChecklist } from './SupplementChecklist';
import { C } from './theme';
import { Btn, Card, Chip, confirm, Empty, Field, Icon, ListRow, notify, Row, Section, T, Wrap } from './ui';

/** Yalnızca yazmayı hızlandırır; içerik etiketleri üründen ürüne değişebilir ve düzenlenebilir. */
const presets = (): { name: string; ingredients: string[] }[] => [
  { name: t('Kreatin'), ingredients: [t('Kreatin')] },
  { name: t('Whey protein'), ingredients: [t('Protein')] },
  { name: t('Magnezyum'), ingredients: [t('Magnezyum')] },
  { name: t('ZMA'), ingredients: [t('Çinko'), t('Magnezyum'), 'B6'] },
  { name: t('Çinko'), ingredients: [t('Çinko')] },
  { name: t('D Vitamini'), ingredients: [t('D Vitamini')] },
  { name: t('Omega-3'), ingredients: ['Omega-3'] },
  { name: t('Pre-workout'), ingredients: [t('Kafein')] },
  { name: t('Multivitamin'), ingredients: [] },
];

type Open = { type: 'edit'; item: Supplement | null } | { type: 'overlap'; overlap: Overlap } | { type: 'reminders' } | null;

export function SupplementTab({ day }: { day: string }) {
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const data = useLive(async (d) => {
    const [supplements, notes, reminders] = await Promise.all([listSupplements(d), listOverlapNotes(d), getSetting(d, 'reminders')]);
    return { supplements, overlaps: findOverlaps(supplements, notes), reminders };
  }, []);
  if (!data) return null;
  const { supplements, overlaps, reminders } = data;
  const hidden = overlaps.filter((o) => o.isHidden);
  const enabled = TIMINGS.filter((t) => reminders[t.value].enabled);
  return (
    <>
      {overlaps.filter((o) => !o.isHidden).map((o) => (
        <Card key={o.ingredient} style={{ flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: C.accent }}>
          <Icon name="information-outline" color={C.accent} />
          <View style={{ flex: 1, gap: 4 }}>
            <T v="strong">{t('Hatırlatma: {0}', o.label)}</T>
            <T v="small" color={C.text}>{o.text}</T>
            <Btn icon="pencil-outline" label={t('Notu düzenle')} style={{ alignSelf: 'flex-start', marginTop: 6 }} onPress={() => setOpen({ type: 'overlap', overlap: o })} />
          </View>
        </Card>
      ))}
      {supplements.length > 0 && <Card><SupplementChecklist day={day} /></Card>}
      <Section title={t('Takviyelerim')}>
        {supplements.length === 0 ? <Empty text={t('Kullandığın takviyeleri ekle, ne zaman alacağını seç; günlük listen burada oluşsun.')} /> : (
          <Card style={{ gap: 4 }}>
            {supplements.map((x) => (
              <ListRow key={x.id} title={x.name} sub={x.is_active ? x.timings.map((t) => TIMINGS.find((y) => y.value === t)!.short).join(' · ') : t('Ara verildi')} onPress={() => setOpen({ type: 'edit', item: x })} />
            ))}
          </Card>
        )}
        <Btn kind="primary" icon="plus" label={t('Takviye ekle')} onPress={() => setOpen({ type: 'edit', item: null })} />
      </Section>
      <Card>
        <ListRow icon="bell-outline" title={t('Hatırlatıcılar')} sub={enabled.length ? enabled.map((t) => `${t.short} ${reminders[t.value].time}`).join(' · ') : t('Kapalı')} onPress={() => setOpen({ type: 'reminders' })} />
        {hidden.map((o) => <ListRow key={o.ingredient} icon="eye-off-outline" title={t('Gizlenen not: {0}', o.label)} onPress={() => setOpen({ type: 'overlap', overlap: o })} />)}
      </Card>
      <T v="small">{t('Bu bölüm kişisel takip ve hatırlatma içindir; tavsiye niteliği taşımaz.')}</T>

      {open?.type === 'edit' && <EditSheet item={open.item} onClose={close} />}
      {open?.type === 'overlap' && <OverlapSheet overlap={open.overlap} onClose={close} />}
      {open?.type === 'reminders' && <ReminderSheet initial={reminders} onClose={close} />}
    </>
  );
}

function EditSheet({ item, onClose }: { item: Supplement | null; onClose: () => void }) {
  const db = useDb();
  const [s, setS] = useState<Omit<SupplementInput, 'ingredients'>>(() => ({ name: item?.name ?? '', dose: item?.dose ?? '', intake: item?.intake ?? 'any', note: item?.note ?? '', is_active: item?.is_active ?? 1, timings: item?.timings ?? [] }));
  const [ingredients, setIngredients] = useState(item?.ingredients.join(', ') ?? '');
  const patch = (p: Partial<typeof s>) => setS({ ...s, ...p });
  const toggle = (t: Timing) => patch({ timings: s.timings.includes(t) ? s.timings.filter((x) => x !== t) : [...s.timings, t] });
  const save = async () => {
    onClose();
    await saveSupplement(db, item?.id ?? null, { ...s, name: s.name.trim(), dose: s.dose?.trim() || null, note: s.note?.trim() || null, ingredients: ingredients.split(',').map((x) => x.trim()).filter(Boolean) });
    await rescheduleSupplements(db);
  };
  const remove = async () => {
    onClose();
    await deleteSupplement(db, item!.id);
    await rescheduleSupplements(db);
  };
  return (
    <Sheet title={item ? t('Takviyeyi düzenle') : t('Takviye ekle')} onClose={onClose} footer={
      <>
        <Btn kind="primary" label={s.timings.length ? t('Kaydet') : t('Önce zaman seç')} disabled={!s.name.trim() || !s.timings.length} onPress={save} />
        {item && <Btn kind="danger" label={t('Sil')} onPress={() => confirm(t('{0} silinsin mi?', item.name), t('Geçmiş işaretlemeleri de silinir. Yalnızca ara vermek istersen "Kullanıyorum" seçeneğini kapat.'), t('Sil'), remove)} />}
      </>
    }>
      {!item && <Wrap>{presets().map((p) => <Chip key={p.name} label={p.name} on={s.name === p.name} onPress={() => { patch({ name: p.name }); setIngredients(p.ingredients.join(', ')); }} />)}</Wrap>}
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label={t('Ad')} value={s.name} onChangeText={(v) => patch({ name: v })} style={{ flex: 2 }} />
        <Field label={t('Miktar')} value={s.dose ?? ''} onChangeText={(v) => patch({ dose: v })} placeholder={t('1 kapsül')} style={{ flex: 1 }} />
      </Row>
      <T v="small">{t('Ne zaman?')}</T>
      <Wrap>{TIMINGS.map((t) => <Chip key={t.value} icon={t.icon} label={t.label} on={s.timings.includes(t.value)} onPress={() => toggle(t.value)} />)}</Wrap>
      <T v="small">{t('Nasıl?')}</T>
      <Wrap>{INTAKES.map((i) => <Chip key={i.value} label={i.label} on={s.intake === i.value} onPress={() => patch({ intake: i.value })} />)}</Wrap>
      <Field label={t('İçindekiler')} value={ingredients} onChangeText={setIngredients} placeholder={t('Çinko, Magnezyum')} hint={t('Virgülle ayır. Aynı içerik iki üründe varsa hatırlatma notu gösterilir.')} />
      <Field label={t('Hatırlatma notun')} value={s.note ?? ''} onChangeText={(v) => patch({ note: v })} placeholder={t('Listede adının altında görünür')} />
      {item && <Wrap><Chip icon={s.is_active ? 'check' : 'pause'} label={t('Kullanıyorum')} on={!!s.is_active} onPress={() => patch({ is_active: s.is_active ? 0 : 1 })} /></Wrap>}
    </Sheet>
  );
}

function OverlapSheet({ overlap: o, onClose }: { overlap: Overlap; onClose: () => void }) {
  const db = useDb();
  const [text, setText] = useState(o.text);
  // Metin değişmediyse otomatik kalsın ki ürün adları güncellendikçe not da güncellensin.
  const custom = text.trim() && text.trim() !== o.text ? text.trim() : o.isCustom && text.trim() ? o.text : null;
  const save = (hiddenState: boolean) => { onClose(); void saveOverlapNote(db, o.ingredient, custom, hiddenState); };
  return (
    <Sheet title={t('{0} notu', o.label)} onClose={onClose} footer={
      <>
        <Btn kind="primary" label={t('Kaydet')} onPress={() => save(o.isHidden)} />
        <Btn icon={o.isHidden ? 'eye-outline' : 'eye-off-outline'} label={o.isHidden ? t('Tekrar göster') : t('Bu notu gizle')} onPress={() => save(!o.isHidden)} />
      </>
    }>
      <T color={C.dim}>{o.supplements.join(', ')}</T>
      <Field label={t('Not')} value={text} onChangeText={setText} multiline hint={t('Boş bırakırsan otomatik metne döner.')} />
    </Sheet>
  );
}

function ReminderSheet({ initial, onClose }: { initial: ReminderSlots; onClose: () => void }) {
  const db = useDb();
  const [slots, setSlots] = useState(initial);
  const patch = (t: Timing, p: Partial<ReminderSlots[Timing]>) => setSlots({ ...slots, [t]: { ...slots[t], ...p } });
  const invalid = TIMINGS.some((t) => !parseTime(slots[t.value].time));
  const save = async () => {
    onClose();
    const next = Object.fromEntries(TIMINGS.map((t) => [t.value, { ...slots[t.value], time: parseTime(slots[t.value].time)! }])) as ReminderSlots;
    await setSetting(db, 'reminders', next);
    if (TIMINGS.some((t) => next[t.value].enabled) && !(await ensurePermission())) {
      notify(t('Bildirim izni kapalı'), t('Saatler kaydedildi ama hatırlatma gelmesi için telefon ayarlarından bildirimlere izin vermelisin.'));
    }
    await rescheduleSupplements(db);
  };
  return (
    <Sheet title={t('Hatırlatıcılar')} onClose={onClose} footer={<Btn kind="primary" label={t('Kaydet')} disabled={invalid} onPress={save} />}>
      {TIMINGS.map((o) => (
        <Row key={o.value} style={{ alignItems: 'flex-end' }}>
          <Field label={o.short} value={slots[o.value].time} onChangeText={(v) => patch(o.value, { time: v })} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} error={parseTime(slots[o.value].time) ? null : t('SS:DD')} />
          <View style={{ paddingBottom: 3 }}><Chip icon={slots[o.value].enabled ? 'bell-ring-outline' : 'bell-off-outline'} label={slots[o.value].enabled ? t('Açık') : t('Kapalı')} on={slots[o.value].enabled} onPress={() => patch(o.value, { enabled: !slots[o.value].enabled })} /></View>
        </Row>
      ))}
      <T v="small">{t('Her zaman dilimi için günde bir bildirim gelir ve o dilimdeki takviyeleri listeler.')}</T>
    </Sheet>
  );
}
