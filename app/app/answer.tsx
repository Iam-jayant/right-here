import type { Match, Note } from '@right-here/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { useStore } from '../src/store';
import { Button, CallButton, Card, Screen, T, useColors } from '../src/ui';
import { PlayButton } from '../src/voice';

const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

function NoteCard({ note, quote, mumName }: { note: Note; quote?: Match; mumName: string }) {
  const c = useColors();
  return (
    <Card>
      <T kind="heading">{note.title}</T>
      <T kind="quote" live>
        {quote ? (
          <>
            {note.body.slice(0, quote.quoteStart)}
            <Text style={{ backgroundColor: c.mark }}>{note.body.slice(quote.quoteStart, quote.quoteEnd)}</Text>
            {note.body.slice(quote.quoteEnd)}
          </>
        ) : note.body}
      </T>
      <T kind="soft">
        {mumName}, {date(note.updatedAt)}{note.edited ? '. The words were corrected after recording.' : ''}
      </T>
      {note.audioPath ? <PlayButton path={note.audioPath} name={mumName} /> : null}
    </Card>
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
  const noMore = !result || index + 1 >= result.matches.length;

  const message = {
    not_covered: `${child.mumName} has not told me about this.`,
    dose: `I do not answer medicine or dose questions. Check the emergency steps or call ${child.mumName}.`,
    unavailable: 'I cannot look this up right now. Use the situation buttons or call.',
  } as const;

  return (
    <Screen
      footer={
        <>
          <CallButton name={child.mumName} number={child.mumPhone} />
          <Button kind="danger" label="Emergency" onPress={() => router.push('/emergency')} />
        </>
      }
    >
      {!tapped && asked ? <T kind="soft">You asked: {asked.question}</T> : null}
      {tapped ? <NoteCard note={tapped} mumName={child.mumName} /> : null}
      {result?.basic ? <Card><T live>This was found by a simple word search. Check that it fits before using it.</T></Card> : null}
      {result?.conflict ? <Card><T live>Two of these notes disagree. The newest is shown first. Call to check.</T></Card> : null}
      {match ? <NoteCard key={match.note.id} note={match.note} quote={match} mumName={child.mumName} /> : null}
      {result && result.status !== 'answered' && result.status !== 'emergency' ? (
        <T kind="title" live>{message[result.status]}</T>
      ) : null}
      {match && !noMore ? <Button label="Still not better? Show another note" onPress={() => setIndex(index + 1)} /> : null}
      {(match && noMore) || tapped ? <T kind="soft">Still not better? Call {child.mumName}.</T> : null}
      <Button label="Back" onPress={() => router.back()} />
    </Screen>
  );
}
