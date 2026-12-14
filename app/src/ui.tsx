import * as Haptics from 'expo-haptics';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Children, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions, type ColorValue, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnnounce } from './a11y';
import { hues, useColors, type Hue } from './theme';

export { useColors };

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

/** An SF Symbol on iPhone, the matching Material symbol elsewhere. Used only where a word is not enough. */
export type IconName = { ios: string; other: string };
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: ColorValue }) {
  const symbol = { ios: name.ios, android: name.other, web: name.other } as SymbolViewProps['name'];
  // Icons only repeat the words beside them, so screen readers skip them.
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <SymbolView name={symbol} size={size} tintColor={color} />
    </View>
  );
}

/** The scroll view comes first so large titles collapse and the tab bar never covers content. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16), borderColor: c.line }]}>{footer}</View> : null}
    </View>
  );
}

type TProps = { children: ReactNode; kind?: 'title' | 'headline' | 'body' | 'soft' | 'large'; live?: boolean; center?: boolean };
export function T({ children, kind = 'body', live, center }: TProps) {
  const c = useColors();
  const spoken = Children.toArray(children).every((part) => typeof part !== 'object') ? Children.toArray(children).join('') : '';
  useAnnounce(live ? spoken : '');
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

/** An iPhone grouped list with hairlines between rows. */
export function Section({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const c = useColors();
  const rows = Children.toArray(children);
  if (!rows.length) return null;
  return (
    <View style={styles.section}>
      {title ? <Text accessibilityRole="header" style={[styles.heading, { color: c.text }]}>{title}</Text> : null}
      <View style={[styles.group, { backgroundColor: c.cell }]}>
        {rows.map((row, i) => (
          <View key={i}>
            {i > 0 ? <View style={[styles.hairline, { backgroundColor: c.line }]} /> : null}
            {row}
          </View>
        ))}
      </View>
      {note ? <Text style={[styles.note, { color: c.soft }]}>{note}</Text> : null}
    </View>
  );
}

/** A white glyph in a solid circle, as in Apple's Home app. */
export function Badge({ icon, hue, size = 44 }: { icon: IconName; hue: Hue; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: hues[hue], alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.52} color="#FFFFFF" />
    </View>
  );
}

/** Tiles sit two across, and one across when the phone's text size is large. */
export function Grid({ children }: { children: ReactNode }) {
  const { fontScale, width } = useWindowDimensions();
  const single = fontScale > 1.3 || width < 340;
  return (
    <View style={styles.grid}>
      {Children.toArray(children).map((child, i) => <View key={i} style={single ? styles.cellFull : styles.cellHalf}>{child}</View>)}
    </View>
  );
}

export function Tile({ label, icon, hue, onPress }: { label: string; icon: IconName; hue: Hue; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: c.cell, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
    >
      <Badge icon={icon} hue={hue} />
      <Text style={[styles.tileLabel, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

/** A rounded card with an optional round icon beside its title. */
export function Card({ title, icon, hue, children }: { title: string; icon: IconName; hue: Hue; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.cell }]}>
      <View style={styles.cardHead}>
        <Badge icon={icon} hue={hue} />
        <Text accessibilityRole="header" style={[styles.cardTitle, styles.fill, { color: c.text }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

type ItemProps = {
  label: string; detail?: string; onPress?: () => void; large?: boolean; tone?: 'accent' | 'danger';
  trailing?: { label: string; onPress: () => void };
};
export function Item({ label, detail, onPress, large, tone, trailing }: ItemProps) {
  const c = useColors();
  const ink = tone === 'danger' ? c.red : tone === 'accent' ? c.accent : c.text;
  return (
    <View style={styles.itemRow}>
      <Pressable
        accessible={!!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={onPress ? (detail ? `${label}. ${detail}` : label) : undefined}
        onPress={onPress}
        style={({ pressed }) => [styles.item, large && styles.itemLarge, pressed && { backgroundColor: c.field }]}
      >
        <View style={styles.fill}>
          <Text style={[large ? styles.itemTitle : styles.body, { color: ink }]}>{label}</Text>
          {detail ? <Text numberOfLines={2} style={[styles.soft, { color: c.soft }]}>{detail}</Text> : null}
        </View>
        {onPress && !trailing && !tone ? <Icon name={{ ios: 'chevron.right', other: 'chevron_right' }} size={14} color={c.soft} /> : null}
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
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean; hint?: string; grow?: boolean; icon?: IconName;
};
export function Button({ label, onPress, kind = 'secondary', disabled, hint, grow, icon }: ButtonProps) {
  const c = useColors();
  const fill = { primary: c.accent, secondary: c.cell, danger: c.red }[kind];
  const ink = { primary: c.onAccent, secondary: c.accent, danger: c.bg === '#000000' ? '#000000' : '#FFFFFF' }[kind];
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

/** A text button for the navigation bar, such as Save or Call. */
export function HeaderButton({ label, onPress, disabled, icon, spoken }: { label: string; onPress: () => void; disabled?: boolean; icon?: IconName; spoken?: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={[styles.header, { opacity: disabled ? 0.35 : 1 }]}
    >
      {icon ? <Icon name={icon} size={18} color={c.accent} /> : null}
      <Text maxFontSizeMultiplier={1.6} style={[styles.headline, { color: c.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: c.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.soft}
        style={[styles.input, props.multiline && styles.multiline, { color: c.text, backgroundColor: c.cell, borderColor: c.edge }]}
        {...props}
      />
    </View>
  );
}

/** The whole row flips the switch, so there is a large target to hit. */
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      aria-checked={value}
      onPress={() => onChange(!value)}
      style={[styles.item, styles.toggle]}
    >
      <Text style={[styles.body, styles.fill, { color: c.text }]}>{label}</Text>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        <Switch value={value} />
      </View>
    </Pressable>
  );
}

export function Banner({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.banner, { backgroundColor: c.cell, borderColor: c.line }]}>
      <T live>{children}</T>
    </View>
  );
}

/** Opens the dialler. The person still presses call, and the hint says so. */
export const dial = (number: string) => Linking.openURL(`tel:${number.replace(/[^+\d]/g, '')}`);
export function CallButton({ name, number, kind = 'secondary', grow }: { name: string; number: string; kind?: 'primary' | 'secondary' | 'danger'; grow?: boolean }) {
  if (!number) return null;
  return (
    <Button
      grow={grow}
      kind={kind}
      icon={{ ios: 'phone.fill', other: 'call' }}
      label={`Call ${name}`}
      hint="Opens your phone with the number. You press call."
      onPress={() => dial(number)}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 28, width: '100%', maxWidth: 640, alignSelf: 'center' },
  footer: { padding: 16, gap: 12, borderTopWidth: StyleSheet.hairlineWidth, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24 },
  soft: { fontSize: 15, lineHeight: 20 },
  large: { fontSize: 20, lineHeight: 28 },
  center: { textAlign: 'center' },
  section: { gap: 10 },
  heading: { fontSize: 20, lineHeight: 25, fontWeight: '600', paddingHorizontal: 4 },
  note: { fontSize: 13, lineHeight: 18, paddingHorizontal: 4 },
  group: { borderRadius: 14, overflow: 'hidden' },
  hairline: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  itemLarge: { minHeight: 68 },
  itemTitle: { fontSize: 20, lineHeight: 26, fontWeight: '500' },
  trailing: { minHeight: 52, minWidth: 64, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  toggle: { flex: 0 },
  button: { minHeight: 56, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 8 },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  banner: { borderRadius: 14, borderWidth: 1, padding: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cellHalf: { width: '48.4%' },
  cellFull: { width: '100%' },
  tile: { flexGrow: 1, minHeight: 124, borderRadius: 22, padding: 14, gap: 12, justifyContent: 'space-between' },
  tileLabel: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  card: { borderRadius: 22, padding: 16, gap: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTitle: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
});
