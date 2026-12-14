import type { Match, Note } from '@right-here/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAnnounce } from '../src/a11y';
import { useStore } from '../src/store';
import { Banner, Button, CallButton, Screen, T, useColors } from '../src/ui';
import { PlayButton } from '../src/voice';

const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

/** Mum's words, large, signed with her name. */
function MumNote({ note, quote, mumName }: { note: Note; quote?: Match; mumName: string }) {
  const c = useColors();
  // Highlighting everything would point at nothing.
  const part = quote && (quote.quoteStart > 0 || quote.quoteEnd < note.body.trimEnd().length) ? quote : undefined;
  return (
    <View style={styles.wrap}>
      <T kind="title">{note.title}</T>
      <View style={[styles.card, { backgroundColor: c.cell }]}>
        <Text accessibilityLiveRegion="polite" style={[styles.words, { color: c.text }]}>
          {part ? (
            <>
              {note.body.slice(0, part.quoteStart)}
              <Text style={{ backgroundColor: c.mark }}>{note.body.slice(part.quoteStart, part.quoteEnd)}</Text>
              {note.body.slice(part.quoteEnd)}
            </>
          ) : note.body}
        </Text>
        <View style={[styles.rule, { backgroundColor: c.line }]} />
        <Text style={[styles.signed, { color: c.soft }]}>
          {mumName}’s words, {date(note.updatedAt)}{note.edited ? '. Corrected after recording' : ''}
        </Text>
      </View>
      {note.audioPath ? <PlayButton path={note.audioPath} name={mumName} /> : null}
    </View>
  );
}

export default function Answer() {
  const { guide, asked, noteOpened } = useStore();
  const params = useLocalSearchParams<{ note?: string }>();
  const [index, setIndex] = useState(0);
  const tapped = guide?.notes.find((n) => n.id === params.note);
  const result = tapped ? null : asked?.result;
  const match = result?.matches[index];
  const shown = tapped ?? match?.note;
  useAnnounce(shown ? `${shown.title}. ${shown.body}` : '');
  useEffect(() => {
    if (shown) noteOpened(shown.title);
  }, [shown, noteOpened]);
  if (!guide) return null;
  const { child } = guide;
  const more = !!result && index + 1 < result.matches.length;

  const message = {
    not_covered: `${child.mumName} has not told me about this.`,
    dose: `I do not answer medicine or dose questions. Check the emergency steps or call ${child.mumName}.`,
    unavailable: 'I cannot look this up right now. Use Quick help on the Home screen, or call.',
  } as const;

  return (
    <Screen
      footer={
        <>
          {more ? <Button label="Still not better? Show another note" onPress={() => setIndex(index + 1)} /> : null}
          <CallButton kind="primary" name={child.mumName} number={child.mumPhone} />
          <Button label="Emergency steps" onPress={() => { router.back(); router.navigate('/emergency'); }} />
        </>
      }
    >
      {!tapped && asked ? <T kind="soft">You asked: {asked.question}</T> : null}
      {result?.basic ? <Banner>Found by a simple word search. Check that it fits.</Banner> : null}
      {result?.conflict ? <Banner>Two notes disagree. The newest is first. Call to check.</Banner> : null}
      {tapped ? <MumNote note={tapped} mumName={child.mumName} /> : null}
      {match ? <MumNote key={match.note.id} note={match.note} quote={match} mumName={child.mumName} /> : null}
      {result && result.status !== 'answered' && result.status !== 'emergency' ? <T kind="title" live>{message[result.status]}</T> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  card: { borderRadius: 14, padding: 20, gap: 16 },
  words: { fontSize: 25, lineHeight: 36 },
  rule: { height: StyleSheet.hairlineWidth },
  signed: { fontSize: 15 },
});
