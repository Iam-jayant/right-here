import { Stack } from 'expo-router';
import { headerOptions } from '../../../src/theme';

export default function TabStack() {
  return <Stack screenOptions={{ ...headerOptions, headerLargeTitle: true }} />;
}
