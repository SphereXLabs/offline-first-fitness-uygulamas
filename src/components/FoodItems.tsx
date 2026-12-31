import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addFood, listFoods } from '@/db/repos/nutrition';
import { buildFoodIndex, customFood, FOODS, foodById, foodName, gramsFor, itemMacros, makeItem, matchFood, type Food, type FoodIndex, type FoodItem } from '@/domain/foods';
import { editNum, fmtNum, parseNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';
import { t } from '@/i18n';
import { Sheet } from './Sheet';
import { C } from './theme';
import { Btn, Divider, Field, Icon, IconBtn, ListRow, NumField, Row, T } from './ui';

/** Yerleşik + kullanıcının besinleri. */
export function useFoodIndex(): FoodIndex | undefined {
  const custom = useLive(listFoods, []);
  return useMemo(() => custom && buildFoodIndex(custom.map(customFood)), [custom]);
}

/** Yerleşik besin, kayıt başka dildeyken yazılmış olsa da şimdiki dilde görünür. */
const label = (x: FoodItem) => { const f = foodById(x.id); return f ? foodName(f) : x.name; };

/** Besin satırları: gramı değiştir, besini değiştir, çıkar. */
export function FoodItems({ items, onChange, index }: { items: FoodItem[]; onChange: (items: FoodItem[]) => void; index: FoodIndex }) {
  const [picking, setPicking] = useState<number | null>(null);
  const set = (i: number, item: FoodItem) => onChange(items.map((x, j) => (j === i ? item : x)));
  return (
    <View style={{ gap: 4 }}>
      {items.map((x, i) => {
        const m = itemMacros(x);
        return (
          <View key={i}>
            {i > 0 && <Divider />}
            <Row style={{ paddingVertical: 6, gap: 8 }}>
              <View style={{ flex: 1 }}>
                <ListRow
                  title={label(x)}
                  sub={x.id || x.n[0] ? `${fmtNum(m.kcal, 0)} kcal · P ${fmtNum(m.protein, 0)} · ${t('K')} ${fmtNum(m.carbs, 0)} · ${t('Y')} ${fmtNum(m.fat, 0)}` : t('Tanınmadı; dokunup seç')}
                  icon={x.unsure ? 'help-circle-outline' : undefined}
                  iconColor={C.accent}
                  right={null}
                  onPress={() => setPicking(i)}
                />
              </View>
              <Grams item={x} onChange={(g) => set(i, { ...x, g, approx: false })} />
              <IconBtn icon="close" label={t('{0} çıkar', x.name)} onPress={() => onChange(items.filter((_, j) => j !== i))} />
            </Row>
          </View>
        );
      })}
      {picking != null && items[picking] && (
        <FoodPicker index={index} initial={items[picking].id ? '' : items[picking].name} onClose={() => setPicking(null)} onPick={(food) => {
          const old = items[picking];
          set(picking, makeItem(food, old.approx && !old.id ? gramsFor(food, null).g : old.g, old.raw, old.approx));
        }} />
      )}
    </View>
  );
}

function Grams({ item, onChange }: { item: FoodItem; onChange: (g: number) => void }) {
  const [text, setText] = useState(editNum(item.g));
  const [last, setLast] = useState(item.g);
  if (item.g !== last) {
    setLast(item.g);
    if (parseNum(text) !== item.g) setText(editNum(item.g));
  }
  return (
    <Field label={item.approx ? t('≈ gram') : t('gram')} accessibilityLabel={t('{0} gram', item.name)} value={text} keyboardType="decimal-pad" selectTextOnFocus style={{ width: 78 }}
      onChangeText={(v) => { setText(v); const g = parseNum(v); if (g != null) { setLast(g); onChange(g); } }} />
  );
}

export function FoodPicker({ index, initial = '', onPick, onClose }: { index: FoodIndex; initial?: string; onPick: (f: Food) => void; onClose: () => void }) {
  const [query, setQuery] = useState(initial);
  const [creating, setCreating] = useState(false);
  const custom = useMemo(() => [...new Set(index.aliases.map((a) => a.food).filter((f) => f.id.startsWith('custom:')))], [index]);
  const list = query.trim() ? matchFood(index, query, 12).map((m) => m.food) : [...custom, ...FOODS.slice(0, 12)];
  if (creating) return <CustomFoodSheet name={query} onClose={() => setCreating(false)} onCreated={(f) => { onPick(f); onClose(); }} />;
  return (
    <Sheet title={t('Besin seç')} onClose={onClose}>
      <Field label={t('Ara')} value={query} onChangeText={setQuery} autoFocus placeholder={t('Örn. tavuk göğsü')} autoCorrect={false} />
      <View>
        {list.map((f) => <ListRow key={f.id} title={foodName(f)} sub={t('100 g: {0} kcal · {1} g protein', fmtNum(f.n[0], 0), fmtNum(f.n[1], 1)) + (f.est ? ` · ${t('tarif ortalaması')}` : '')} onPress={() => { onPick(f); onClose(); }} right={<Icon name="plus" color={C.accent} />} />)}
        {list.length === 0 && <T color={C.dim}>{t('Bu adla besin yok. Etiketindeki değerlerle kendin ekleyebilirsin.')}</T>}
      </View>
      <Btn icon="plus" label={t('Kendi besinini ekle')} onPress={() => setCreating(true)} />
    </Sheet>
  );
}

function CustomFoodSheet({ name: initial, onClose, onCreated }: { name: string; onClose: () => void; onCreated: (f: Food) => void }) {
  const db = useDb();
  const [f, setF] = useState({ name: initial, kcal: '', protein: '', carbs: '', fat: '', piece: '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const kcal = parseNum(f.kcal);
  const save = async () => {
    const row = { name: f.name.trim(), kcal: kcal!, protein: parseNum(f.protein) ?? 0, carbs: parseNum(f.carbs) ?? 0, fat: parseNum(f.fat) ?? 0, piece_g: parseNum(f.piece) };
    const { lastInsertRowId } = await addFood(db, row);
    onCreated(customFood({ ...row, id: lastInsertRowId }));
  };
  return (
    <Sheet title={t('Kendi besinin')} onClose={onClose} footer={<Btn kind="primary" label={t('Kaydet')} disabled={!f.name.trim() || kcal == null} onPress={save} />}>
      <Field label={t('Ad')} value={f.name} onChangeText={set('name')} />
      <T v="small">{t('Paketin üzerindeki "100 g" sütununu yaz.')}</T>
      <Row><NumField label={t('Kalori (kcal)')} value={f.kcal} onChangeText={set('kcal')} /><NumField label={t('Protein (g)')} value={f.protein} onChangeText={set('protein')} /></Row>
      <Row><NumField label={t('Karbonhidrat (g)')} value={f.carbs} onChangeText={set('carbs')} /><NumField label={t('Yağ (g)')} value={f.fat} onChangeText={set('fat')} /></Row>
      <NumField label={t('1 adet kaç gram? (isteğe bağlı)')} value={f.piece} onChangeText={set('piece')} />
    </Sheet>
  );
}
