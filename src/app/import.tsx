import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { HelpBtn } from '@/components/Help';
import { LabReview } from '@/components/import/LabReview';
import { NutritionReview } from '@/components/import/NutritionReview';
import { WorkoutReview } from '@/components/import/WorkoutReview';
import { C } from '@/components/theme';
import { Btn, Card, Field, notify, Row, Screen, Segmented, T } from '@/components/ui';
import { listDocs, saveDoc, type ImportKind } from '@/db/repos/imports';
import { useDb, useLive } from '@/hooks/db';
import { t } from '@/i18n';
import { guessKind } from '@/import/lab';
import { sampleText } from '@/import/samples';
import { tooLong } from '@/import/common';
import { readDocument, type Source } from '@/services/pickDocument';

const kinds = () => [{ value: 'workout', label: t('Antrenman') }, { value: 'nutrition', label: t('Beslenme') }, { value: 'lab', label: t('Kan testi') }] as const;
const Review = { workout: WorkoutReview, nutrition: NutritionReview, lab: LabReview };

/** Yapıştırılan, fotoğraflanan veya PDF'ten okunan liste → kontrol → kayıt. Onaysız hiçbir şey yazılmaz. */
export default function Import() {
  const params = useLocalSearchParams<{ kind?: ImportKind; doc?: string }>();
  const doc = useLive((d) => (params.doc ? listDocs(d).then((l) => l.find((x) => x.id === Number(params.doc)) ?? null) : Promise.resolve(null)), [params.doc]);
  if (doc === undefined) return <Screen>{null}</Screen>;
  return <Form key={doc?.id ?? 'new'} kind={doc?.kind ?? (Object.hasOwn(Review, params.kind ?? '') ? params.kind! : 'workout')} text={doc?.text ?? ''} />;
}

function Form({ kind: firstKind, text: firstText }: { kind: ImportKind; text: string }) {
  const db = useDb();
  const [kind, setKind] = useState<ImportKind>(firstKind);
  const [text, setText] = useState(firstText);
  const [read, setRead] = useState<string | null>(firstText || null);
  const [switched, setSwitched] = useState(false);
  const [busy, setBusy] = useState(false);

  const accept = (value: string) => {
    const clean = value.trim();
    if (!clean) return notify(t('Yazı bulunamadı'), t('Belge net ve düz çekilmiş mi? Işığı artırıp yeniden dene veya metni yapıştır.'));
    if (tooLong(clean)) return notify(t('Metin çok uzun'), t('Bu kadar uzun bir belge tek seferde okunamaz. Listeyi bölerek ekle.'));
    // Yanlış türle gelen belge (ör. antrenman ekranında kan testi) kendi türünde okunur; seçim yukarıdan değiştirilebilir
    const guess = guessKind(clean);
    setSwitched(!!guess && guess !== kind);
    if (guess) setKind(guess);
    setText(clean);
    setRead(clean);
  };
  const open = (source: Source) => async () => {
    try {
      const value = await readDocument(source, () => setBusy(true));
      if (value != null) accept(value);
    } catch (e) {
      notify(t('Belge okunamadı'), e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const saved = async (title: string, href: string) => {
    await saveDoc(db, kind, title, read!);
    if (href.startsWith('/nutrition')) router.dismissTo(href as Href);
    else router.replace(href as Href);
    notify(t('Kaydedildi'), kind === 'workout' ? t('Programın hazır. Günlük antrenmanın ana ekranda.') : kind === 'nutrition' ? t('Öğünlerin Beslenme ekranında; yedikçe işaretle.') : t('Sonuçların arşive eklendi.'));
  };
  const Body = Review[kind];
  return (
    <Screen>
      <Stack.Screen options={{ title: t('Liste içe aktar'), headerRight: () => <HelpBtn topic="import" /> }} />
      <Segmented options={kinds()} value={kind} onChange={(k) => { setKind(k); setSwitched(false); }} />
      {busy ? (
        <Card style={{ alignItems: 'center', gap: 12 }}><ActivityIndicator color={C.accent} size="large" /><T>{t('Belge telefonunda okunuyor…')}</T></Card>
      ) : read == null ? (
        <>
          <T color={C.dim}>{{
            workout: t('Antrenörünün verdiği listeyi ekle: hareketleri, set ve tekrarları okuyup programına çevireyim.'),
            nutrition: t('Diyetisyeninin verdiği listeyi ekle: öğünleri ve besinleri okuyup kalorisini hesaplayayım.'),
            lab: t('Tahlil raporunu ekle: değerleri, birimleri ve tarihi okuyup arşivine yazayım.'),
          }[kind]}</T>
          <Row>
            <Btn icon="camera-outline" label={t('Fotoğraf çek')} style={{ flex: 1 }} onPress={open('camera')} />
            <Btn icon="image-multiple-outline" label={t('Galeriden')} style={{ flex: 1 }} onPress={open('gallery')} />
          </Row>
          <Btn icon="file-pdf-box" label={t('PDF seç')} onPress={open('pdf')} />
          <Field label={t('veya metni yapıştır')} value={text} onChangeText={setText} multiline autoCorrect={false} placeholder={sampleText(kind).split('\n').slice(0, 3).join('\n')} />
          <Btn kind="primary" icon="text-recognition" label={t('Listeyi oku')} disabled={!text.trim()} onPress={() => accept(text)} />
          <Btn icon="flask-outline" label={t('Örnek listeyle dene')} onPress={() => { const s = sampleText(kind); setText(s); setRead(s); }} />
          <T v="small">{t('Okuma telefonunda yapılır, internet gerekmez. Dosyan saklanmaz ve hiçbir yere gönderilmez; onaylamadan kayıt oluşmaz.')}</T>
        </>
      ) : (
        <>
          {switched && <T v="small" color={C.accent}>{t('Belge "{0}" gibi göründüğü için öyle okudum. Yanlışsa yukarıdan değiştir.', kinds().find((k) => k.value === kind)!.label)}</T>}
          <Body key={`${kind}:${read}`} text={read} onSaved={saved} />
          <Btn icon="text-box-edit-outline" label={t('Okunan metni düzelt')} onPress={() => setRead(null)} />
        </>
      )}
    </Screen>
  );
}
