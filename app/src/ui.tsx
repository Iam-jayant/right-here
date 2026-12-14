import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const palettes = {
  light: { bg: '#FBF8F3', card: '#FFFFFF', text: '#1E1B16', soft: '#575045', line: '#D9D1C3', primary: '#1F5F5B', onPrimary: '#FFFFFF', danger: '#A3261B', mark: '#FFE9A8' },
  dark: { bg: '#14130F', card: '#211F19', text: '#F4F0E8', soft: '#C4BCAC', line: '#45402F', primary: '#7FD1C9', onPrimary: '#08201E', danger: '#FF9B8E', mark: '#5C4A00' },
};

export const useColors = () => palettes[useColorScheme() === 'dark' ? 'dark' : 'light'];

/** Scrolls so large text is never cut off; `footer` stays within thumb reach. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const c = useColors();
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { borderColor: c.line }]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

type TProps = { children: ReactNode; kind?: 'title' | 'heading' | 'body' | 'soft' | 'quote'; live?: boolean };
export function T({ children, kind = 'body', live }: TProps) {
  const c = useColors();
  return (
    <Text
      accessibilityRole={kind === 'title' || kind === 'heading' ? 'header' : undefined}
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      style={[styles[kind], { color: kind === 'soft' ? c.soft : c.text }]}
    >
      {children}
    </Text>
  );
}

type ButtonProps = { label: string; onPress: () => void; kind?: 'primary' | 'plain' | 'danger'; disabled?: boolean; hint?: string; grow?: boolean };
export function Button({ label, onPress, kind = 'plain', disabled, hint, grow }: ButtonProps) {
  const c = useColors();
  const fill = kind === 'primary' ? c.primary : kind === 'danger' ? c.danger : c.card;
  const ink = kind === 'plain' ? c.text : c.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: fill, borderColor: kind === 'plain' ? c.line : fill, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 },
        grow && styles.fill,
      ]}
    >
      <Text style={[styles.buttonText, { color: ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useColors();
  return (
    <View style={styles.gap}>
      <Text style={[styles.soft, { color: c.soft }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.soft}
        style={[styles.input, props.multiline && styles.multiline, { color: c.text, borderColor: c.line, backgroundColor: c.card }]}
        {...props}
      />
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.line }]}>{children}</View>;
}

export const Row = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;

/** Opens the dialler. The person still presses call, and the label says so. */
export function CallButton({ name, number, kind = 'plain', grow }: { name: string; number: string; kind?: 'plain' | 'danger'; grow?: boolean }) {
  if (!number) return null;
  return (
    <Button
      grow={grow}
      kind={kind}
      label={`Call ${name}`}
      hint="Opens your phone with the number. You press call."
      onPress={() => Linking.openURL(`tel:${number.replace(/[^+\d]/g, '')}`)}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' },
  footer: { padding: 12, gap: 10, borderTopWidth: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { fontSize: 26, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 18, lineHeight: 26 },
  soft: { fontSize: 15, lineHeight: 21 },
  quote: { fontSize: 22, lineHeight: 33 },
  button: { minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  input: { minHeight: 56, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 18 },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  gap: { gap: 4 },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
});
