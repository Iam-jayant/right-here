import { useStore } from '../src/store';
import { Screen, T } from '../src/ui';

export default function About() {
  const { guide } = useStore();
  if (!guide) return null;
  return (
    <Screen>
      <T kind="title">{guide.child.name}’s own words</T>
      {guide.notes.filter((n) => n.author === 'child').map((n) => <T key={n.id} kind="large">{n.body}</T>)}
    </Screen>
  );
}
