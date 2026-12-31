import { t } from '@/i18n';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui';
import { C } from '@/components/theme';
import { getActiveWorkout } from '@/db/repos/workouts';
import { useLive } from '@/hooks/db';

const icon = (name: IconName) => ({ color }: { color: unknown }) => <Icon name={name} size={24} color={color as string} />;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const active = useLive(getActiveWorkout, []);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.dim,
        tabBarHideOnKeyboard: true,
        tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.line, height: 62 + insets.bottom, paddingTop: 4 },
        tabBarLabelStyle: { fontSize: t('Antrenman').length > 10 ? 10 : 11, /* İtalyanca "Allenamento" sığsın */ lineHeight: 15, fontWeight: '600' },
        tabBarItemStyle: { paddingHorizontal: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Ana Sayfa'), tabBarIcon: icon('home-variant') }} />
      <Tabs.Screen name="programs" options={{ title: t('Program'), tabBarIcon: icon('clipboard-text-outline') }} />
      <Tabs.Screen name="workout" options={{ title: t('Antrenman'), tabBarIcon: icon('dumbbell'), tabBarBadge: active ? '' : undefined, tabBarBadgeStyle: { backgroundColor: C.green, minWidth: 10, maxHeight: 10, borderRadius: 5 } }} />
      <Tabs.Screen name="nutrition" options={{ title: t('Beslenme'), tabBarIcon: icon('food-apple-outline') }} />
      <Tabs.Screen name="progress" options={{ title: t('İlerleme'), tabBarIcon: icon('chart-line') }} />
    </Tabs>
  );
}
