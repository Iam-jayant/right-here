import type { Match, Note } from '@right-here/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../src/store';
import { Banner, Button, CallButton, Row, Screen, T, useColors } from '../src/ui';
import { PlayButton } from '../src/voice';

const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

/** Mum's words look like the note she would leave on the kitchen table. Nothing else in the app looks like this. */
function MumNote({ note, quote, mumName }: { note: Note; quote?: Match; mumName: string }) {
  const c = useColors();
  // Highlighting everything would point at nothing.
  const part = quote && (quote.quoteStart > 0 || quote.quoteEnd < note.body.trimEnd().length) ? quote : undefined;
  return (
    <View style={styles.wrap}>
      <View style={[styles.paper, { backgroundColor: c.paper }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: c.paperSoft }]}>{note.title}</Text>
        <Text accessibilityLiveRegion="polite" style={[styles.words, { color: c.paperInk }]}>
          {part ? (
            <>
              {note.body.slice(0, part.quoteStart)}
              <Text style={{ backgroundColor: c.mark }}>{note.body.slice(part.quoteStart, part.quoteEnd)}</Text>
              {note.body.slice(part.quoteEnd)}
            </>
          ) : note.body}
        </Text>
        <Text style={[styles.signature, { color: c.paperInk }]}>{mumName}</Text>
        <Text style={[styles.date, { color: c.paperSoft }]}>
          {date(note.updatedAt)}{note.edited ? '. Words corrected after recording' : ''}
        </Text>
      </View>
      {note.audioPath ? <PlayButton path={note.audioPath} name={mumName} /> : null}
    </View>
  );
}

export default function Answer() {
  const { guide, asked } = useStore();
  const params = useLocalSearchParams<{ note?: string }>();
  const [index, setIndex] = useState(0);
  if (!guide) return null;
  const { child } = guide;
  const tapped = guide.notes.find((n) => n.id === params.note);
  const result = tapped ? null : asked?.result;
  const match = result?.matches[index];
  const more = !!result && index + 1 < result.matches.length;

  const message = {
    not_covered: `${child.mumName} has not told me about this.`,
    dose: `I do not answer medicine or dose questions. Check the emergency steps or call ${child.mumName}.`,
    unavailable: 'I cannot look this up right now. Use the notes on the first screen, or call.',
  } as const;

  return (
    <Screen
      footer={
        <>
          {more ? <Button label="Still not better? Show another note" onPress={() => setIndex(index + 1)} /> : null}
          <Row>
            <Button grow kind="dangerTint" icon={{ ios: 'cross.case.fill', other: 'medical_services' }} label="Emergency" onPress={() => router.push('/emergency')} />
            <CallButton grow kind="primary" name={child.mumName} number={child.mumPhone} />
          </Row>
        </>
      }
    >
      {!tapped && asked ? <T kind="soft">You asked: {asked.question}</T> : null}
      {result?.basic ? <Banner icon={{ ios: 'magnifyingglass', other: 'search' }}>Found by a simple word search. Check that it fits.</Banner> : null}
      {result?.conflict ? <Banner icon={{ ios: 'exclamationmark.triangle', other: 'warning' }}>Two notes disagree. The newest is first. Call to check.</Banner> : null}
      {tapped ? <MumNote note={tapped} mumName={child.mumName} /> : null}
      {match ? <MumNote key={match.note.id} note={match.note} quote={match} mumName={child.mumName} /> : null}
      {result && result.status !== 'answered' && result.status !== 'emergency' ? <T kind="title" live>{message[result.status]}</T> : null}
      {(match && !more) || tapped ? <T kind="soft" center>Still not better? Call {child.mumName}.</T> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  paper: { borderRadius: 16, padding: 24, gap: 16 },
  title: { fontSize: 15, fontWeight: '600' },
  words: { fontSize: 26, lineHeight: 38 },
  signature: { fontSize: 22, fontWeight: '600', textAlign: 'right' },
  date: { fontSize: 13, textAlign: 'right', marginTop: -12 },
});
