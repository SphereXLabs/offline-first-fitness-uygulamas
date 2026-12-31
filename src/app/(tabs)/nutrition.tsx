import { t } from '@/i18n';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Header } from '@/components/Help';
import { DayPicker } from '@/components/DayPicker';
import { MealSheet } from '@/components/MealSheet';
import { NutritionSummary } from '@/components/NutritionSummary';
import { PlanToday } from '@/components/PlanToday';
import { Sheet } from '@/components/Sheet';
import { SupplementTab } from '@/components/SupplementTab';
import { C } from '@/components/theme';
import { Btn, Card, Chip, Empty, Field, HScroll, Icon, ListRow, NumField, Row, Screen, Section, Segmented, T, Wrap } from '@/components/ui';
import {
  getTarget, listMeals, listTemplates, logTemplate, saveTarget, sumMeals, type MealLog, type MealTemplate, type NutritionTarget,
} from '@/db/repos/nutrition';
import { nowTime, parseTime } from '@/domain/dates';
import { PATTERNS, type Pattern } from '@/domain/labels';
import { editNum, fmtNum, parseNum } from '@/domain/text';
import { useDb, useLive, useToday } from '@/hooks/db';

type TabKey = 'meals' | 'supplement';

export default function Nutrition() {
  const params = useLocalSearchParams<{ tab?: TabKey; at?: string }>();
  const [tab, setTab] = useState<TabKey>('meals');
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null); // null = bugünü izle
  const day = picked ?? today;
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab, params.at]); // `at`: aynı bağlantıya ikinci kez dokunulunca da sekme açılsın
  return (
    <Screen top>
      <Header title={t('Beslenme')} topic="nutrition" />
      <Segmented options={[{ value: 'meals', label: t('Beslenme') }, { value: 'supplement', label: t('Supplement') }]} value={tab} onChange={setTab} />
      <DayPicker day={day} today={today} onChange={(d) => setPicked(d === today ? null : d)} />
      {tab === 'meals' ? <Meals day={day} today={today} /> : <SupplementTab day={day} />}
    </Screen>
  );
}

type Open = { type: 'meal'; meal: MealLog | null; photo?: 'camera' } | { type: 'template'; template: MealTemplate } | { type: 'target' | 'templates' } | null;

function Meals({ day, today }: { day: string; today: string }) {
  const db = useDb();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const data = useLive(async (d) => {
    const [target, meals, templates] = await Promise.all([getTarget(d, day), listMeals(d, day), listTemplates(d)]);
    return { target, meals, templates };
  }, [day]);
  if (!data) return null;
  const { target, meals, templates } = data;
  return (
    <>
      <Card style={{ gap: 14 }}>
        <NutritionSummary total={sumMeals(meals)} target={target} />
        <Btn icon="target" label={target ? t('Düzen ve hedefler') : t('Düzenini ve hedeflerini belirle')} onPress={() => setOpen({ type: 'target' })} />
      </Card>
      <PlanToday day={day} meals={meals} />
      {templates.length > 0 && (
        <Section title={t('Tek dokunuşla ekle')} action={{ label: t('Şablonlar'), onPress: () => setOpen({ type: 'templates' }) }}>
          <HScroll>{templates.map((t) => <Chip key={t.id} icon="plus" label={`${t.name} · ${fmtNum(t.kcal, 0)}`} onPress={() => logTemplate(db, t.id, day, nowTime())} />)}</HScroll>
        </Section>
      )}
      <Section title={t('Öğünler')}>
        {meals.length === 0 ? <Empty text={t('Bu gün için öğün yok.')} /> : (
          <Card style={{ gap: 4 }}>
            {meals.map((m) => <ListRow key={m.id} title={m.name} sub={t('{0} · {1} g protein', m.time, fmtNum(m.protein, 0))} right={<T v="number">{fmtNum(m.kcal, 0)}</T>} onPress={() => setOpen({ type: 'meal', meal: m })} />)}
          </Card>
        )}
        <Row>
          <Btn kind="primary" icon="plus" label={t('Öğün ekle')} style={{ flex: 2 }} onPress={() => setOpen({ type: 'meal', meal: null })} />
          <Btn icon="camera-outline" label={t('Fotoğraf')} style={{ flex: 1.4 }} onPress={() => setOpen({ type: 'meal', meal: null, photo: 'camera' })} />
        </Row>
      </Section>

      {open?.type === 'target' && <TargetSheet target={target} today={today} onClose={close} />}
      {open?.type === 'templates' && (
        <Sheet title={t('Öğün şablonları')} onClose={close}>
          <View>{templates.map((o) => <ListRow key={o.id} title={o.name} sub={t('{0} kcal · {1} g protein', fmtNum(o.kcal, 0), fmtNum(o.protein, 0))} right={<Icon name="pencil-outline" color={C.dim} />} onPress={() => setOpen({ type: 'template', template: o })} />)}</View>
          {templates.length === 0 && <T color={C.dim}>{t('Şablon kalmadı. Öğün eklerken "Şablon olarak da kaydet" seçeneğini aç.')}</T>}
        </Sheet>
      )}
      {open?.type === 'meal' && <MealSheet key={open.meal?.id ?? 'new'} meal={open.meal} day={day} photo={open.photo} onClose={close} />}
      {open?.type === 'template' && <MealSheet key={`t${open.template.id}`} template={open.template} meal={null} day={day} onClose={close} />}
    </>
  );
}

const WINDOWS: Record<Pattern, [string, string]> = { regular: ['', ''], if: ['12:00', '20:00'], omad: ['18:00', '19:00'], custom: ['', ''] };

function TargetSheet({ target, today, onClose }: { target: NutritionTarget | null; today: string; onClose: () => void }) {
  const db = useDb();
  const [pattern, setPattern] = useState<Pattern>(target?.pattern ?? 'regular');
  const [f, setF] = useState({ kcal: editNum(target?.kcal), protein: editNum(target?.protein), carbs: editNum(target?.carbs), fat: editNum(target?.fat), start: target?.window_start ?? '', end: target?.window_end ?? '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const badTime = (v: string) => !!v.trim() && !parseTime(v);
  const invalid = [f.kcal, f.protein, f.carbs, f.fat].some((v) => v.trim() && parseNum(v) == null) || badTime(f.start) || badTime(f.end) || !f.start.trim() !== !f.end.trim();
  const save = () => {
    onClose();
    void saveTarget(db, { valid_from: today, pattern, kcal: parseNum(f.kcal), protein: parseNum(f.protein), carbs: parseNum(f.carbs), fat: parseNum(f.fat), window_start: parseTime(f.start), window_end: parseTime(f.end) });
  };
  return (
    <Sheet title={t('Düzen ve hedefler')} onClose={onClose} footer={<Btn kind="primary" label={t('Kaydet')} disabled={invalid} onPress={save} />}>
      <Wrap>{PATTERNS.map((p) => <Chip key={p.value} label={p.label} on={pattern === p.value} onPress={() => { setPattern(p.value); setF({ ...f, start: WINDOWS[p.value][0], end: WINDOWS[p.value][1] }); }} />)}</Wrap>
      <Row><Field label={t('Yeme aralığı: baş')} value={f.start} onChangeText={set('start')} placeholder="12:00" keyboardType="numbers-and-punctuation" style={{ flex: 1 }} /><Field label={t('Son')} value={f.end} onChangeText={set('end')} placeholder="20:00" keyboardType="numbers-and-punctuation" style={{ flex: 1 }} /></Row>
      <Row><NumField label={t('Kalori (kcal)')} value={f.kcal} onChangeText={set('kcal')} /><NumField label={t('Protein (g)')} value={f.protein} onChangeText={set('protein')} /></Row>
      <Row><NumField label={t('Karbonhidrat (g)')} value={f.carbs} onChangeText={set('carbs')} /><NumField label={t('Yağ (g)')} value={f.fat} onChangeText={set('fat')} /></Row>
      <T v="small">{t('Hedefleri sen belirlersin; uygulama öneri yapmaz. Değişiklik bugünden itibaren geçerli olur, önceki günler eski hedefiyle kalır.')}</T>
    </Sheet>
  );
}
