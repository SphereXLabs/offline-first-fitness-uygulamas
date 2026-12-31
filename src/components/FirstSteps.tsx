import { router, type Href } from 'expo-router';
import { setSetting } from '@/db/repos/settings';
import { useDb, useLive } from '@/hooks/db';
import { t } from '@/i18n';
import { C } from './theme';
import { Btn, Card, ListRow, Section } from './ui';

/** Yeni kullanıcıya sıradaki işi gösterir; hepsi bitince veya gizlenince kaybolur. */
export function FirstSteps() {
  const db = useDb();
  const s = useLive((d) => d.get<{ hidden: string | null; program: number; workout: number; target: number; meal: number }>(
    `SELECT (SELECT value FROM setting WHERE key = 'steps_hidden') AS hidden, EXISTS(SELECT 1 FROM program_block) AS program,
       EXISTS(SELECT 1 FROM workout WHERE finished_at IS NOT NULL) AS workout, EXISTS(SELECT 1 FROM nutrition_target) AS target, EXISTS(SELECT 1 FROM meal_log) AS meal`,
  ), []);
  if (!s || s.hidden === 'true') return null;
  const steps: { done: number; title: string; sub: string; href: Href }[] = [
    { done: s.program, title: t('Antrenman programını ekle'), sub: t('Listeni içe aktar ya da kendin kur'), href: '/programs' },
    { done: s.workout, title: t('İlk antrenmanını kaydet'), sub: t('Setleri yaz, onay kutusuna dokun'), href: '/workout' },
    { done: s.target, title: t('Beslenme hedefini belirle'), sub: t('Günlük kalori ve protein'), href: '/nutrition?tab=meals' },
    { done: s.meal, title: t('Bir öğün ekle'), sub: t('"250 gr tavuk göğsü" yazman yeter'), href: '/nutrition?tab=meals' },
  ];
  const done = steps.filter((x) => x.done).length;
  if (done === steps.length) return null;
  return (
    <Section title={t('İlk adımlar · {0}/{1}', done, steps.length)} action={{ label: t('Gizle'), onPress: () => setSetting(db, 'steps_hidden', true) }}>
      <Card style={{ gap: 4 }}>
        {steps.map((x) => <ListRow key={x.title} title={x.title} sub={x.sub} icon={x.done ? 'check-circle' : 'circle-outline'} iconColor={x.done ? C.green : C.dim} onPress={() => router.navigate(x.href)} />)}
        <Btn icon="book-open-variant" label={t('Kullanım kılavuzu')} onPress={() => router.push('/guide')} />
      </Card>
    </Section>
  );
}
