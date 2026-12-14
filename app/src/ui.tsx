import * as Haptics from 'expo-haptics';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Children, type ReactNode } from 'react';
import {
  Alert, Linking, Platform, PlatformColor, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  useColorScheme, type ColorValue, type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const fallback = {
  light: { bg: '#F2F2F7', cell: '#FFFFFF', text: '#000000', soft: '#636366', line: '#D1D1D6', red: '#C9251C' },
  dark: { bg: '#000000', cell: '#1C1C1E', text: '#FFFFFF', soft: '#AEAEB2', line: '#38383A', red: '#FF6961' },
};

/** iPhone system colours, so dark mode and higher contrast follow the phone's settings. */
export function useColors() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const f = fallback[scheme];
  const ios = (name: string, other: string): ColorValue => (Platform.OS === 'ios' ? PlatformColor(name) : other);
  const dark = scheme === 'dark';
  return {
    bg: ios('systemGroupedBackground', f.bg),
    cell: ios('secondarySystemGroupedBackground', f.cell),
    text: ios('label', f.text),
    soft: ios('secondaryLabel', f.soft),
    line: ios('separator', f.line),
    red: ios('systemRed', f.red),
    accent: dark ? '#6FD0C6' : '#14655F',
    onAccent: dark ? '#06201E' : '#FFFFFF',
    tint: dark ? '#12302D' : '#DCEEEB',
    redTint: dark ? '#3A1512' : '#FBE3E1',
    paper: dark ? '#332D1F' : '#FFF4D6',
    paperInk: dark ? '#F8F0DC' : '#2A2416',
    paperSoft: dark ? '#C9BD9C' : '#6B5F42',
    mark: dark ? '#6B5300' : '#FFDF7A',
  };
}

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

/** A second, explicit step before anything is deleted. */
export function confirm(title: string, message: string, action: string, run: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) run();
    return;
  }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress: run }]);
}

/** An SF Symbol on iPhone, the matching Material symbol elsewhere. */
export type IconName = { ios: string; other: string };
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: ColorValue }) {
  const symbol = { ios: name.ios, android: name.other, web: name.other } as SymbolViewProps['name'];
  return <SymbolView name={symbol} size={size} tintColor={color} />;
}

/** The scroll view comes first so iPhone large titles collapse; `footer` stays within thumb reach. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, !footer && { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>{footer}</View> : null}
    </View>
  );
}

type TProps = { children: ReactNode; kind?: 'title' | 'headline' | 'body' | 'soft' | 'large'; live?: boolean; center?: boolean };
export function T({ children, kind = 'body', live, center }: TProps) {
  const c = useColors();
  return (
    <Text
      accessibilityRole={kind === 'title' || kind === 'headline' ? 'header' : undefined}
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      style={[styles[kind], { color: kind === 'soft' ? c.soft : c.text }, center && styles.center]}
    >
      {children}
    </Text>
  );
}

/** An iPhone-style grouped list with hairlines between rows. */
export function Section({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const c = useColors();
  const rows = Children.toArray(children);
  if (!rows.length) return null;
  return (
    <View style={styles.section}>
      {title ? <Text accessibilityRole="header" style={[styles.caption, { color: c.soft }]}>{title}</Text> : null}
      <View style={[styles.group, { backgroundColor: c.cell }]}>
        {rows.map((row, i) => (
          <View key={i}>
            {i > 0 ? <View style={[styles.hairline, { backgroundColor: c.line }]} /> : null}
            {row}
          </View>
        ))}
      </View>
      {note ? <Text style={[styles.caption, { color: c.soft }]}>{note}</Text> : null}
    </View>
  );
}

type ItemProps = {
  label: string; detail?: string; icon?: IconName; onPress?: () => void; danger?: boolean; large?: boolean;
  trailing?: { label: string; onPress: () => void };
};
export function Item({ label, detail, icon, onPress, danger, large, trailing }: ItemProps) {
  const c = useColors();
  return (
    <View style={styles.itemRow}>
      <Pressable
        accessibilityRole={onPress ? 'button' : 'text'}
        accessibilityLabel={detail ? `${label}. ${detail}` : label}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.item, large && styles.itemLarge, pressed && { opacity: 0.55 }]}
      >
        {icon ? (
          <View style={[styles.iconBox, { backgroundColor: danger ? c.redTint : c.tint }]}>
            <Icon name={icon} color={danger ? c.red : c.accent} />
          </View>
        ) : null}
        <View style={styles.fill}>
          <Text style={[large ? styles.itemTitle : styles.body, { color: danger ? c.red : c.text }]}>{label}</Text>
          {detail ? <Text numberOfLines={2} style={[styles.soft, { color: c.soft }]}>{detail}</Text> : null}
        </View>
        {onPress && !trailing && !danger ? <Icon name={{ ios: 'chevron.right', other: 'chevron_right' }} size={14} color={c.soft} /> : null}
      </Pressable>
      {trailing ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${trailing.label}: ${label}`} onPress={trailing.onPress} style={styles.trailing}>
          <Text style={[styles.body, { color: c.accent }]}>{trailing.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type ButtonProps = {
  label: string; onPress: () => void; kind?: 'primary' | 'tinted' | 'plain' | 'danger' | 'dangerTint';
  disabled?: boolean; hint?: string; grow?: boolean; icon?: IconName;
};
export function Button({ label, onPress, kind = 'tinted', disabled, hint, grow, icon }: ButtonProps) {
  const c = useColors();
  const fill = { primary: c.accent, tinted: c.tint, plain: 'transparent', danger: c.red, dangerTint: c.redTint }[kind];
  const ink = { primary: c.onAccent, tinted: c.accent, plain: c.accent, danger: '#FFFFFF', dangerTint: c.red }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: fill, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }, grow && styles.fill]}
    >
      {icon ? <Icon name={icon} size={20} color={ink} /> : null}
      <Text style={[styles.buttonText, { color: ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.caption, { color: c.soft }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.soft}
        style={[styles.input, props.multiline && styles.multiline, { color: c.text, backgroundColor: c.cell }]}
        {...props}
      />
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <View style={[styles.item, styles.toggle]}>
      <Text style={[styles.body, styles.fill, { color: c.text }]}>{label}</Text>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: c.accent }} />
    </View>
  );
}

export function Banner({ children, icon }: { children: ReactNode; icon: IconName }) {
  const c = useColors();
  return (
    <View style={[styles.banner, { backgroundColor: c.cell }]}>
      <Icon name={icon} color={c.soft} />
      <View style={styles.fill}><T live>{children}</T></View>
    </View>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;

/** Opens the dialler. The person still presses call, and the hint says so. */
export function CallButton({ name, number, kind = 'tinted', grow }: { name: string; number: string; kind?: 'tinted' | 'danger' | 'primary'; grow?: boolean }) {
  if (!number) return null;
  return (
    <Button
      grow={grow}
      kind={kind}
      icon={{ ios: 'phone.fill', other: 'call' }}
      label={`Call ${name}`}
      hint="Opens your phone with the number. You press call."
      onPress={() => Linking.openURL(`tel:${number.replace(/[^+\d]/g, '')}`)}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 24, width: '100%', maxWidth: 640, alignSelf: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 8, gap: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24 },
  soft: { fontSize: 15, lineHeight: 20 },
  large: { fontSize: 22, lineHeight: 32 },
  center: { textAlign: 'center' },
  section: { gap: 8 },
  caption: { fontSize: 13, lineHeight: 18, paddingHorizontal: 16 },
  group: { borderRadius: 12, overflow: 'hidden' },
  hairline: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  itemLarge: { minHeight: 72 },
  itemTitle: { fontSize: 19, lineHeight: 25, fontWeight: '600' },
  iconBox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  trailing: { minHeight: 52, minWidth: 64, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  toggle: { flex: 0 },
  button: { minHeight: 52, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  input: { minHeight: 52, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  banner: { flexDirection: 'row', gap: 12, borderRadius: 12, padding: 16, alignItems: 'center' },
  row: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
});
