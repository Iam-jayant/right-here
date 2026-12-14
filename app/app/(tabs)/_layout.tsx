import { NativeTabs } from 'expo-router/native-tabs';
import { useColors } from '../../src/theme';

/** The iPhone tab bar. Emergency is one tap from anywhere. */
export default function Tabs() {
  const c = useColors();
  return (
    <NativeTabs tintColor={c.accent}>
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="emergency">
        <NativeTabs.Trigger.Icon sf="cross.case.fill" md="medical_services" />
        <NativeTabs.Trigger.Label>Emergency</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="guide">
        <NativeTabs.Trigger.Icon sf="book.closed.fill" md="menu_book" />
        <NativeTabs.Trigger.Label>Guide</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
