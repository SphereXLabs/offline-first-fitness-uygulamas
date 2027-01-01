import { bestLang, getLang, isLang, setLang, t, type Lang } from '@/i18n';
import { registerInstructions } from '@/db/repos/exercises';
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, useFonts } from '@expo-google-fonts/barlow-condensed';
import { getLocales } from 'expo-localization';
import { DarkTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { deleteDatabaseAsync } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, FONT, setAccent } from '@/components/theme';
import { Btn, Icon, Row, T } from '@/components/ui';
import type { Database } from '@/db/database';
import { getSetting, setSetting } from '@/db/repos/settings';
import { ACCENTS, activeAccent, type Accent } from '@/domain/accents';
import { today } from '@/domain/dates';
import { AppContext, type AppState } from '@/hooks/app';
import { DbProvider, openDatabase } from '@/hooks/db';
import { adsAvailable } from '@/services/ads';
import { fillDemo } from '@/services/demo';
import { seedLibrary, syncLibraryOnce } from '@/services/exerciseLibrary';
import { muteReminders, rescheduleSupplements, setupChannels } from '@/services/notifications';
import { stopRest } from '@/services/restTimer';
import { clearTempFiles } from '@/services/tempFiles';

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = (primary: string) => ({ ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, text: C.text, border: C.line, primary } });
const readAccent = async (db: Database) => {
  const until = await getSetting(db, 'colors_until');
  const accent = activeAccent(await getSetting(db, 'accent'), adsAvailable ? until : Infinity, Date.now());
  setAccent(ACCENTS[accent]);
  return { accent, colorsUntil: until };
};

const seed = (db: Database) => seedLibrary(db, () => require('@assets/data/exercises.json'), () => require('@assets/data/instructions.tr.json'));
registerInstructions({
  de: () => require('@assets/data/instructions.de.json'), fr: () => require('@assets/data/instructions.fr.json'), es: () => require('@assets/data/instructions.es.json'),
  it: () => require('@assets/data/instructions.it.json'), pt: () => require('@assets/data/instructions.pt.json'),
});
const DEMO = 'demo.db';
const dropDemo = () => deleteDatabaseAsync(DEMO).catch(() => {});

async function boot() {
  const db = await openDatabase();
  const chosen = await getSetting(db, 'language');
  // Seçim yapılana dek telefonun dili; desteklenmiyorsa İngilizce
  setLang(isLang(chosen) ? chosen : bestLang(getLocales().map((l) => l.languageCode)));
  const colors = await readAccent(db);
  await seed(db);
  // Bunlar açılışı bekletmez; başarısız olurlarsa uygulama yine tam çalışır.
  void syncLibraryOnce(db);
  void setupChannels().then(() => rescheduleSupplements(db)).catch(() => {});
  void dropDemo(); // örnek kipteyken kapatılmışsa kalıntısı
  try { clearTempFiles(); } catch { /* bir sonraki açılışta silinir */ }
  return { db, colors };
}

export default function RootLayout() {
  const insets = useSafeAreaInsets();
  const [db, setDb] = useState<Database>();
  const [demo, setDemo] = useState<Database | null>(null);
  const [lang, setLangState] = useState<Lang>(getLang());
  const [colors, setColors] = useState<{ accent: Accent; colorsUntil: number }>({ accent: 'yellow', colorsUntil: 0 });
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [fontsLoaded, fontError] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold });
  const ready = (!!db || !!error) && (fontsLoaded || !!fontError);

  useEffect(() => {
    boot().then((b) => { setLangState(getLang()); setColors(b.colors); setDb(b.db); }, (e) => setError(e instanceof Error ? e.message : String(e)));
  }, [attempt]);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!db) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center', gap: 14 }}>
        <T v="title">{t('Veritabanı açılamadı')}</T>
        <T color={C.dim}>{error}</T>
        <Btn label={t('Tekrar dene')} kind="primary" onPress={() => { setError(undefined); setAttempt((n) => n + 1); }} />
      </View>
    );
  }

  const app: AppState = {
    lang,
    ...colors,
    mainDb: db,
    applyAccent: async () => setColors(await readAccent(db)),
    demo: !!demo,
    changeLanguage: async (l) => {
      await setSetting(db, 'language', l);
      setLang(l);
      setLangState(l);
      // Bildirim metinleri de yeni dile geçsin
      void setupChannels().then(() => rescheduleSupplements(db)).catch(() => {});
    },
    startDemo: async () => {
      stopRest();
      await dropDemo();
      const d = await openDatabase(DEMO);
      await seed(d);
      await fillDemo(d, today());
      muteReminders(true);
      setDemo(d);
      router.dismissTo('/');
    },
    stopDemo: async () => {
      stopRest();
      muteReminders(false);
      setDemo(null);
      router.dismissTo('/');
      // Kapanan ekranların son sorguları bitsin, sonra dosyayı sil
      setTimeout(() => void demo?.close().then(dropDemo, () => {}), 1500);
    },
  };
  return (
    <AppContext.Provider value={app}>
      <DbProvider db={demo ?? db}>
        <ThemeProvider value={theme(C.accent)}>
          <StatusBar style="light" />
          <View style={{ flex: 1, backgroundColor: C.bg }}>
          <SafeAreaInsetsContext.Provider value={demo ? { ...insets, bottom: 0 } : insets}>
          <Stack key={`${lang}:${demo ? 'demo' : 'main'}:${colors.accent}`} screenOptions={{ headerShadowVisible: false, headerTitleStyle: { fontFamily: FONT.bold, fontSize: 22 }, contentStyle: { backgroundColor: C.bg } }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
            <Stack.Screen name="program/[id]" options={{ title: t('Program') }} />
            <Stack.Screen name="exercises" options={{ title: t('Hareketler') }} />
            <Stack.Screen name="exercise/[id]" options={{ title: '' }} />
            <Stack.Screen name="workout/[id]" options={{ title: t('Antrenman') }} />
            <Stack.Screen name="lab/[id]" options={{ title: t('Kan testi') }} />
            <Stack.Screen name="lab/compare" options={{ title: t('Karşılaştır') }} />
            <Stack.Screen name="colors" options={{ title: t('Uygulama rengi') }} />
            <Stack.Screen name="settings" options={{ title: t('Ayarlar') }} />
          </Stack>
          </SafeAreaInsetsContext.Provider>
          {!!demo && <DemoBar bottom={insets.bottom} onExit={app.stopDemo} />}
          </View>
        </ThemeProvider>
      </DbProvider>
    </AppContext.Provider>
  );
}

/** Örnek kipte en altta durur; ekranların alt boşluğunu bu şerit üstlenir. */
function DemoBar({ bottom, onExit }: { bottom: number; onExit: () => void }) {
  return (
    <Row style={{ backgroundColor: C.surface, borderTopWidth: 1, borderColor: C.accent, paddingHorizontal: 14, paddingTop: 6, paddingBottom: bottom + 6 }}>
      <Icon name="flask-outline" size={18} color={C.accent} />
      <T v="small" color={C.text} style={{ flex: 1 }}>{t('Örnek veriler')}</T>
      <Btn label={t('Örnekten çık')} onPress={onExit} />
    </Row>
  );
}
