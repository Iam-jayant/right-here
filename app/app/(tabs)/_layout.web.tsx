import { Tabs } from 'expo-router';
import { useColors } from '../../src/theme';
import { Icon, type IconName } from '../../src/ui';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: '(home)', title: 'Home', icon: { ios: 'house.fill', other: 'home' } },
  { name: 'emergency', title: 'Emergency', icon: { ios: 'cross.case.fill', other: 'medical_services' } },
  { name: 'guide', title: 'Guide', icon: { ios: 'book.closed.fill', other: 'menu_book' } },
];

/** A browser has no native tab bar, so this draws one at the bottom like the phone's. */
export default function WebTabs() {
  const c = useColors();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.soft,
        tabBarStyle: { backgroundColor: c.cell, borderTopColor: c.line, height: 64 },
        tabBarLabelStyle: { fontSize: 12 },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color }) => <Icon name={t.icon} color={color} size={24} /> }} />
      ))}
    </Tabs>
  );
}
