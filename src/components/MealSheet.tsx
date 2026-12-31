import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import { deleteMeal, deleteTemplate, readItems, saveMeal, updateTemplate, type MealLog, type MealTemplate } from '@/db/repos/nutrition';
import { nowTime, parseTime } from '@/domain/dates';
import { classifyFood, loadLabels, type LabelFile, type PhotoResult } from '@/domain/foodPhoto';
import { foodById, foodName, gramsFor, itemMacros, makeItem, parseFoods, sumItems, type FoodItem } from '@/domain/foods';
import { editNum, fmtNum, parseNum } from '@/domain/text';
import { useDb } from '@/hooks/db';
import { t } from '@/i18n';
import { pickImages } from '@/services/pickDocument';
import { embedFood } from '@/services/reader';
import { FoodItems, FoodPicker, useFoodIndex } from './FoodItems';
import { Sheet } from './Sheet';
import { C, R } from './theme';
import { Btn, Card, Chip, confirm, Field, NumField, notify, Row, T, Wrap } from './ui';

let labels: ReturnType<typeof loadLabels> | undefined;
const foodLabels = () => (labels ??= loadLabels(require('@assets/data/food-labels.json') as LabelFile));

export function Totals({ items }: { items: FoodItem[] }) {
  const s = sumItems(items);
  return (
    <Row style={{ justifyContent: 'space-between' }} >
      {[[t('Kalori'), s.kcal, 'kcal'], [t('Protein'), s.protein, 'g'], [t('Karb.'), s.carbs, 'g'], [t('Yağ'), s.fat, 'g']].map(([label, v, unit]) => (
        <View key={label as string} accessible accessibilityLabel={`${label} ${fmtNum(v as number, 0)} ${unit}`}>
          <T v="small">{label}</T>
          <T v="number">{fmtNum(v as number, 0)}<T v="small"> {unit}</T></T>
        </View>
      ))}
    </Row>
  );
}

export function MealSheet({ meal, template, day, photo, onClose }: { meal: MealLog | null; template?: MealTemplate; day: string; photo?: 'camera' | 'gallery'; onClose: () => void }) {
  const db = useDb();
  const index = useFoodIndex();
  const source = template ?? meal;
  const [name, setName] = useState(source?.name ?? '');
  const [time, setTime] = useState(meal?.time ?? nowTime());
  const [text, setText] = useState('');
  const [items, setItems] = useState<FoodItem[]>(() => readItems(source?.items));
  const [manual, setManual] = useState(!!source && !source.items);
  const [m, setM] = useState({ kcal: editNum(source?.kcal), protein: editNum(source?.protein), carbs: editNum(source?.carbs), fat: editNum(source?.fat) });
  const [asTemplate, setAsTemplate] = useState(false);
  const [picking, setPicking] = useState(false);
  const [shot, setShot] = useState<{ uri: string; result: PhotoResult | null } | null>(null);
  const started = useRef(false);

  const parsedTime = parseTime(time);
  const preview = index && text.trim() ? parseFoods(index, text) : [];
  const all = [...items, ...preview];
  const invalid = manual && Object.values(m).some((v) => v.trim() && parseNum(v) == null);
  const autoName = all.slice(0, 3).map((x) => x.name.replace(/\s*\(.*\)/, '')).join(', ');
  const empty = manual ? !name.trim() : !all.length;

  const analyse = async (from: 'camera' | 'gallery') => {
    try {
      const [uri] = await pickImages(from);
      if (!uri) return;
      setManual(false);
      setShot({ uri, result: null });
      const result = classifyFood(foodLabels(), await embedFood(uri));
      setShot({ uri, result });
      // Fark belirginse ilk tahmin eklenir; değilse seçimi kullanıcı yapar
      const first = result.food && result.clear ? foodById(result.guesses[0].id) : undefined;
      if (first) setItems((x) => [...x, makeItem(first, gramsFor(first, null).g, t('Fotoğraf'), true)]);
    } catch (e) {
      setShot(null);
      notify(t('Fotoğraf okunamadı'), e instanceof Error ? e.message : String(e));
    }
  };
  useEffect(() => {
    if (photo && !started.current) {
      started.current = true;
      void analyse(photo);
    }
    // yalnızca ilk açılışta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = () => {
    const values = manual
      ? { name: name.trim(), items: [], kcal: parseNum(m.kcal) ?? 0, protein: parseNum(m.protein) ?? 0, carbs: parseNum(m.carbs) ?? 0, fat: parseNum(m.fat) ?? 0 }
      : { name: name.trim() || autoName, items: all, ...sumItems(all) };
    onClose();
    if (template) void updateTemplate(db, template.id, values);
    else void saveMeal(db, meal?.id ?? null, { ...values, date: day, time: parsedTime! }, asTemplate);
  };
  const remove = () => {
    onClose();
    void (template ? deleteTemplate(db, template.id) : deleteMeal(db, meal!.id));
  };
  const unknown = !manual && all.some((x) => !x.id && !x.n[0]);

  return (
    <Sheet title={template ? t('Şablonu düzenle') : meal ? t('Öğünü düzenle') : t('Öğün ekle')} onClose={onClose} footer={
      <>
        <Btn kind="primary" label={t('Kaydet')} disabled={empty || !parsedTime || invalid} onPress={save} />
        {source && <Btn kind="danger" label={template ? t('Şablonu sil') : t('Öğünü sil')} onPress={() => confirm(t('{0} silinsin mi?', source.name), template ? t('Günlük kayıtların etkilenmez.') : '', t('Sil'), remove)} />}
      </>
    }>
      {!manual && (
        <>
          <Field label={t('Ne yedin?')} value={text} onChangeText={setText} autoFocus={!source && !photo} autoCorrect={false} placeholder={t('Örn. 250 gr tavuk göğsü, 1 tabak pilav')} returnKeyType="done" submitBehavior="submit"
            onSubmitEditing={() => { setItems(all); setText(''); }} />
          {preview.length > 0 && (
            <Card style={{ backgroundColor: C.bg, gap: 6 }}>
              {preview.map((x, i) => {
                const v = itemMacros(x);
                return <T key={i} color={x.id ? C.text : C.dim}>{x.id ? `${x.approx ? '≈ ' : ''}${fmtNum(x.g, 0)} g ${x.name}: ${fmtNum(v.kcal, 0)} kcal · ${t('{0} g protein', fmtNum(v.protein, 1))}` : t('"{0}" tanınmadı', x.name)}</T>;
              })}
              <Btn icon="plus" label={t('Listeye ekle')} onPress={() => { setItems(all); setText(''); }} />
            </Card>
          )}
          <Row>
            <Btn icon="camera-outline" label={t('Kamera')} style={{ flex: 1 }} onPress={() => analyse('camera')} />
            <Btn icon="image-outline" label={t('Galeri')} style={{ flex: 1 }} onPress={() => analyse('gallery')} />
          </Row>
          {shot && (
            <View style={{ gap: 10 }}>
              <Image source={{ uri: shot.uri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: R.control, backgroundColor: C.raised }} />
              {!shot.result ? <Row><ActivityIndicator color={C.accent} /><T color={C.dim}>{t('Fotoğraf telefonunda inceleniyor…')}</T></Row> : (
                <>
                  <T v="strong">{shot.result.food ? t('Fotoğrafta bunlar olabilir') : t('Yemek seçilemedi; bunlardan biri mi?')}</T>
                  <Wrap>
                    {shot.result.guesses.map((g) => {
                      const food = foodById(g.id)!;
                      const on = items.some((x) => x.id === g.id);
                      return <Chip key={g.id} label={foodName(food)} on={on} icon={on ? 'check' : 'plus'} onPress={() => setItems(on ? items.filter((x) => x.id !== g.id) : [...items, makeItem(food, gramsFor(food, null).g, t('Fotoğraf'), true)])} />;
                    })}
                  </Wrap>
                  <T v="small">{t('Tahmindir; tabaktakileri işaretle ve gramları düzelt. Fotoğraf porsiyonu ölçemez.')}</T>
                </>
              )}
            </View>
          )}
          {items.length > 0 && index && <FoodItems items={items} onChange={setItems} index={index} />}
          {all.length > 0 && <Totals items={all} />}
          {unknown && <T v="small" color={C.red}>{t('Tanınmayan besinler 0 kalori sayılır. Dokunup karşılığını seç.')}</T>}
          <Wrap>
            <Chip icon="magnify" label={t('Listeden seç')} onPress={() => setPicking(true)} />
            <Chip icon="pencil-outline" label={t('Değerleri elle gir')} onPress={() => { const s = sumItems(all); if (all.length) setM({ kcal: editNum(s.kcal), protein: editNum(s.protein), carbs: editNum(s.carbs), fat: editNum(s.fat) }); if (!name.trim()) setName(autoName); setManual(true); }} />
          </Wrap>
        </>
      )}
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label={manual ? t('Öğün') : t('Öğün adı (isteğe bağlı)')} value={name} onChangeText={setName} placeholder={autoName || t('Örn. Tavuk pilav')} style={{ flex: 2 }} />
        {!template && <Field label={t('Saat')} value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" error={parsedTime ? null : t('SS:DD')} style={{ flex: 1 }} />}
      </Row>
      {manual && (
        <>
          <Row><NumField label={t('Kalori (kcal)')} value={m.kcal} onChangeText={(v) => setM({ ...m, kcal: v })} /><NumField label={t('Protein (g)')} value={m.protein} onChangeText={(v) => setM({ ...m, protein: v })} /></Row>
          <Row><NumField label={t('Karbonhidrat (g)')} value={m.carbs} onChangeText={(v) => setM({ ...m, carbs: v })} /><NumField label={t('Yağ (g)')} value={m.fat} onChangeText={(v) => setM({ ...m, fat: v })} /></Row>
          {invalid && <T v="small" color={C.red}>{t('Değerler sayı olmalı.')}</T>}
          <Wrap><Chip icon="auto-fix" label={t('Besin yazarak hesapla')} onPress={() => setManual(false)} /></Wrap>
        </>
      )}
      {!template && <Wrap><Chip icon={asTemplate ? 'check' : 'bookmark-outline'} label={t('Şablon olarak da kaydet')} on={asTemplate} onPress={() => setAsTemplate(!asTemplate)} /></Wrap>}
      {picking && index && <FoodPicker index={index} onClose={() => setPicking(false)} onPick={(f) => { const q = gramsFor(f, null); setItems([...items, makeItem(f, q.g, foodName(f), true)]); }} />}
    </Sheet>
  );
}
