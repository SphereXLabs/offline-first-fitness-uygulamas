import { t } from '@/i18n';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { weekdayName, weekdayShort } from '@/domain/dates';
import { C, FONT, R, TOUCH } from './theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = ({ name, size = 22, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <MaterialCommunityIcons name={name} size={size} color={color} />
);

const variants = StyleSheet.create({
  hero: { fontFamily: FONT.bold, fontSize: 34, lineHeight: 38 },
  title: { fontFamily: FONT.bold, fontSize: 23, lineHeight: 28 },
  number: { fontFamily: FONT.semi, fontSize: 26, lineHeight: 30, fontVariant: ['tabular-nums'] },
  body: { fontSize: 16, lineHeight: 22 },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 19, color: C.dim },
});
export function T({ v = 'body', color, style, ...rest }: TextProps & { v?: keyof typeof variants; color?: string }) {
  return <Text {...rest} style={[{ color: C.text }, variants[v], color ? { color } : null, style]} />;
}

export function Screen({ children, top = false, footer }: { children: ReactNode; top?: boolean; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    // Başlıklı ekranlarda KeyboardAvoidingView kendi konumunu başlık yüksekliği kadar eksik ölçer.
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top ? 0 : insets.top + 56} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingTop: top ? insets.top + 16 : 16, paddingBottom: (top || footer ? 0 : insets.bottom) + 32, gap: 14 }}
      >
        {children}
      </ScrollView>
      {footer && <View style={{ padding: 12, paddingBottom: insets.bottom + 12, backgroundColor: C.surface }}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>;
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.row, style]}>{children}</View>;

export function Section({ title, action, children }: { title: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between', minHeight: 32 }}>
        <T v="title" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
        {action && (
          <Pressable onPress={action.onPress} hitSlop={10} accessibilityRole="button">
            <T v="strong" color={C.accent}>{action.label}</T>
          </Pressable>
        )}
      </Row>
      {children}
    </View>
  );
}

type BtnKind = 'primary' | 'plain' | 'danger';
export function Btn({ label, onPress, icon, kind = 'plain', disabled, style }: { label: string; onPress: () => void; icon?: IconName; kind?: BtnKind; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const color = kind === 'primary' ? C.onAccent : kind === 'danger' ? C.red : C.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [s.btn, { backgroundColor: kind === 'primary' ? C.accent : C.raised, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }, style]}
    >
      {icon && <Icon name={icon} size={20} color={color} />}
      <T v="strong" color={color} numberOfLines={2} style={{ flexShrink: 1, textAlign: 'center' }}>{label}</T>
    </Pressable>
  );
}

export const IconBtn = ({ icon, label, onPress, color = C.dim, disabled }: { icon: IconName; label: string; onPress: () => void; color?: string; disabled?: boolean }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [s.iconBtn, { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}>
    <Icon name={icon} color={color} />
  </Pressable>
);

export const Chip = ({ label, on, onPress, icon }: { label: string; on?: boolean; onPress: () => void; icon?: IconName }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} style={({ pressed }) => [s.chip, on && { backgroundColor: C.accent }, pressed && { opacity: 0.7 }]}>
    {icon && <Icon name={icon} size={17} color={on ? C.onAccent : C.dim} />}
    <T v="small" color={on ? C.onAccent : C.text} style={{ fontWeight: '600' }}>{label}</T>
  </Pressable>
);
export const Wrap = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
export const HScroll = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
    {children}
  </ScrollView>
);

export function Segmented<V extends string>({ options, value, onChange }: { options: readonly { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={s.segmented}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: o.value === value }} style={[s.segment, o.value === value && { backgroundColor: C.line }]}>
          <T v="small" color={o.value === value ? C.text : C.dim} style={{ fontWeight: '600' }} numberOfLines={1}>{o.label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Field({ label, hint, error, style, ...rest }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <T v="small">{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={C.faint}
        selectionColor={C.accent}
        {...rest}
        style={[s.input, rest.multiline && { minHeight: 84, textAlignVertical: 'top' }, !!error && { borderColor: C.red }]}
      />
      {(error || hint) && <T v="small" color={error ? C.red : C.faint}>{error || hint}</T>}
    </View>
  );
}
export const NumField = (p: ComponentProps<typeof Field>) => <Field keyboardType="decimal-pad" selectTextOnFocus style={{ flex: 1 }} {...p} />;

export const Bar = ({ ratio, color = C.accent }: { ratio: number; color?: string }) => (
  <View style={{ height: 8, borderRadius: 4, backgroundColor: C.raised, overflow: 'hidden' }}>
    <View style={{ height: 8, borderRadius: 4, width: `${Math.min(1, Math.max(0, ratio)) * 100}%`, backgroundColor: color }} />
  </View>
);

export const Empty = ({ text, children }: { text: string; children?: ReactNode }) => (
  <Card style={{ gap: 12 }}>
    <T color={C.dim}>{text}</T>
    {children}
  </Card>
);

/** Satır: sol metin, isteğe bağlı alt metin ve sağ içerik. */
export function ListRow({ title, sub, right, onPress, icon, iconColor }: { title: string; sub?: string; right?: ReactNode; onPress?: () => void; icon?: IconName; iconColor?: string }) {
  const content = (
    <>
      {icon && <Icon name={icon} color={iconColor ?? C.dim} />}
      <View style={{ flex: 1 }}>
        <T v="strong">{title}</T>
        {!!sub && <T v="small">{sub}</T>}
      </View>
      {right ?? (onPress && <Icon name="chevron-right" color={C.faint} />)}
    </>
  );
  if (!onPress) return <View style={s.listRow}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.listRow, pressed && { opacity: 0.6 }]}>
      {content}
    </Pressable>
  );
}
/** Çoktan seçmeli, sarmalayan seçenekler için kısa etiketli gün seçici: 0 = Pzt */
export function WeekdayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[0, 1, 2, 3, 4, 5, 6].map((d) => {
        const on = value.includes(d);
        return (
          <Pressable key={d} onPress={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={weekdayName(d)}
            style={{ flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.accent : C.raised }}>
            <T v="small" color={on ? C.onAccent : C.dim} style={{ fontWeight: '600' }}>{weekdayShort(d)}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
export const Divider = () => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line }} />;

export function confirm(title: string, message: string, action: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [{ text: t('Vazgeç'), style: 'cancel' }, { text: action, style: 'destructive', onPress: onYes }]);
}
export function notify(title: string, message = '') {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.card, padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  btn: { minHeight: TOUCH + 4, borderRadius: R.control, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconBtn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 42, borderRadius: 21, paddingHorizontal: 15, backgroundColor: C.raised, flexDirection: 'row', alignItems: 'center', gap: 6 },
  segmented: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.control, padding: 4 },
  segment: { flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  input: { minHeight: TOUCH, borderRadius: R.control, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, color: C.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TOUCH, paddingVertical: 6 },
});
