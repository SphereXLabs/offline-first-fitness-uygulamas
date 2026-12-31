import { router, Stack, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseMedia, ExerciseThumb } from '@/components/ExerciseMedia';
import { useFoodIndex } from '@/components/FoodItems';
import { C } from '@/components/theme';
import { Btn, Card, Field, Icon, notify, Row, T, type IconName } from '@/components/ui';
import { setSetting } from '@/db/repos/settings';
import { itemMacros, parseFoods } from '@/domain/foods';
import { fmtNum } from '@/domain/text';
import { useApp } from '@/hooks/app';
import { useDb } from '@/hooks/db';
import { LanguagePicker } from '@/components/LanguagePicker';
import { t } from '@/i18n';

/** İlk açılış turu. Resim yerine uygulamanın gerçek parçalarını gösterir; yemek hesabı burada denenebilir. */
export default function Welcome() {
  const db = useDb();
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const finish = async (href: Href) => {
    await setSetting(db, 'welcomed', true);
    router.replace('/');
    if (href !== '/') router.push(href);
  };
  const demo = async () => {
    setBusy(true);
    try {
      await setSetting(db, 'welcomed', true);
      await app.startDemo();
    } catch (e) {
      setBusy(false);
      notify(t('Örnek veriler açılamadı'), e instanceof Error ? e.message : String(e));
    }
  };

  const pages: { title: string; body: string; demo: ReactNode }[] = [
    {
      title: t('Antrenman, beslenme ve ölçümlerin tek defterde'),
      body: t('Hesap açman gerekmez. İnternetsiz çalışır, yazdığın her şey bu telefonda kalır.'),
      demo: (
        <View style={{ gap: 10 }}>
          <T v="small">Dil · Language</T>
          <LanguagePicker />
        </View>
      ),
    },
    {
      title: t('Elindeki listeyi göster, programa çevirsin'),
      body: t('Antrenman listesi, diyet listesi veya tahlil raporu: yapıştır, fotoğrafını çek ya da PDF seç. Okunanı görür, onaylarsın.'),
      demo: (
        <View style={{ gap: 10 }}>
          <Card style={{ backgroundColor: C.raised }}><T color={C.dim}>{t('Pazartesi göğüs')}{'\n'}bench press 4x8 80kg{'\n'}{t('şınav 3x15')}</T></Card>
          <View style={{ alignItems: 'center' }}><Icon name="arrow-down" color={C.accent} /></View>
          <Card style={{ gap: 8 }}>
            <T v="small">{t('Pazartesi')}</T>
            {[['Barbell_Bench_Press_-_Medium_Grip', 'Bench Press', '4 × 8 · 80 kg'], ['Pushups', t('Şınav'), '3 × 15']].map(([id, name, sub]) => (
              <Row key={id}><ExerciseThumb id={id} title={name} /><View><T v="strong">{name}</T><T v="small">{sub}</T></View></Row>
            ))}
          </Card>
        </View>
      ),
    },
    {
      title: t('Hareketi izle, setini işaretle'),
      body: t('Hareketin gösterimi telefonunda hazır. Seti onaylayınca dinlenme sayacı başlar, geçen seferki kilon karşında durur.'),
      demo: <ExerciseMedia id="Barbell_Squat" />,
    },
    {
      title: t('Yediğini yaz, kalorisi hesaplansın'),
      body: t('Tabağının fotoğrafından da tahmin eder; gramı sen düzeltirsin. Aşağıya yazıp dene.'),
      demo: <TryFood />,
    },
    {
      title: t('Nasıl başlamak istersin?'),
      body: t('Takıldığın yerde ekranların üstündeki soru işaretine dokun; o ekran adım adım anlatılır.'),
      demo: busy ? (
        <Card style={{ alignItems: 'center', gap: 10 }}><ActivityIndicator color={C.accent} /><T color={C.dim}>{t('Örnek kayıtlar hazırlanıyor…')}</T></Card>
      ) : (
        <View style={{ gap: 10 }}>
          <Choice primary icon="file-import-outline" title={t('Listemi içe aktar')} sub={t('Antrenman, beslenme veya kan testi')} onPress={() => finish('/import')} />
          <Choice icon="plus" title={t('Programımı kendim kur')} sub={t('Hareketleri kütüphaneden seç')} onPress={() => finish('/programs')} />
          {!app.demo && <Choice icon="flask-outline" title={t('Önce örnek verilerle gez')} sub={t('Dolu bir defteri incele; istediğin an çık')} onPress={demo} />}
          <Choice icon="home-variant" title={t('Ana ekrana geç')} sub={t('Kendim keşfederim')} onPress={() => finish('/')} />
        </View>
      ),
    },
  ];
  const page = pages[step];
  const last = step === pages.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Row style={{ paddingHorizontal: 20, gap: 6 }}>
        {pages.map((_, i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.accent : C.raised }} />)}
      </Row>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 20 }}>
        <View style={{ gap: 8 }}>
          <T v="hero" accessibilityRole="header">{page.title}</T>
          <T color={C.dim}>{page.body}</T>
        </View>
        {page.demo}
      </ScrollView>
      <Row style={{ paddingHorizontal: 20 }}>
        {step > 0 && <Btn label={t('Geri')} style={{ flex: 1 }} onPress={() => setStep(step - 1)} disabled={busy} />}
        {!last && step === 0 && <Btn label={t('Atla')} style={{ flex: 1 }} onPress={() => finish('/')} />}
        {!last && <Btn kind="primary" label={t('Devam')} style={{ flex: 2 }} onPress={() => setStep(step + 1)} />}
      </Row>
    </View>
  );
}

const Choice = ({ icon, title, sub, primary, onPress }: { icon: IconName; title: string; sub: string; primary?: boolean; onPress: () => void }) => (
  <Card style={{ gap: 6 }}>
    <T v="small">{sub}</T>
    <Btn kind={primary ? 'primary' : 'plain'} icon={icon} label={title} onPress={onPress} />
  </Card>
);

function TryFood() {
  const index = useFoodIndex();
  const [text, setText] = useState(t('250 gr tavuk göğsü'));
  const items = index ? parseFoods(index, text) : [];
  return (
    <View style={{ gap: 12 }}>
      <Field label={t('Ne yedin?')} value={text} onChangeText={setText} autoCorrect={false} selectTextOnFocus />
      {items.map((x, i) => {
        const m = itemMacros(x);
        return (
          <Card key={i} style={{ gap: 4 }}>
            <T v="strong">{x.id ? `${x.approx ? '≈ ' : ''}${fmtNum(x.g, 0)} g ${x.name}` : t('"{0}" tanınmadı', x.name)}</T>
            {!!x.id && <T v="number">{fmtNum(m.kcal, 0)} kcal<T v="small">{`  ${t('{0} g protein', fmtNum(m.protein, 0))} · ${t('{0} g karb.', fmtNum(m.carbs, 0))} · ${t('{0} g yağ', fmtNum(m.fat, 0))}`}</T></T>}
          </Card>
        );
      })}
    </View>
  );
}
