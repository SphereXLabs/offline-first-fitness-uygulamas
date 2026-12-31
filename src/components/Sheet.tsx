import { t } from '@/i18n';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from './theme';
import { IconBtn, Row, T } from './ui';

/** Alttan açılan form. İçerik yalnızca açıkken bağlanır; her açılışta taze state ile başlar. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  // Örnek kipte kök boşluk 0 verir; pencere ise ekranın en altına iner
  const bottom = Math.max(useSafeAreaInsets().bottom, initialWindowMetrics?.insets.bottom ?? 0);
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable onPress={onClose} accessibilityLabel={t('Kapat')} style={{ position: 'absolute', inset: 0, backgroundColor: '#000000B0' }} />
        <View style={{ maxHeight: '88%', backgroundColor: C.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: bottom }}>
          <Row style={{ paddingLeft: 20, paddingRight: 6, paddingTop: 8 }}>
            <T v="title" style={{ flex: 1 }}>{title}</T>
            <IconBtn icon="close" label={t('Kapat')} onPress={onClose} />
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 20, paddingTop: 6, gap: 16 }}>
            {children}
          </ScrollView>
          {footer && <View style={{ paddingHorizontal: 20, paddingVertical: 12, gap: 8 }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
