import type { Report, ReportField } from '@right-here/shared';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { request } from '../src/api';
import { PinPrompt } from '../src/pin';
import { useStore } from '../src/store';
import { Screen, Section, T } from '../src/ui';
import { PlayButton } from '../src/voice';

const NAMES: Record<ReportField, string> = { time: 'When', duration: 'How long', happened: 'What happened', done: 'What they did' };

export default function ReportView() {
  const { connection, token } = useStore();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    request<Report[]>(connection, '/reports', { token }).then(
      (all) => {
        const found = all.find((r) => r.id === id) ?? null;
        setReport(found);
        if (!found) setError('This report is gone.');
        else if (!found.readAt) request(connection, `/reports/${id}/read`, { method: 'POST', token }).catch(() => {});
      },
      (e) => setError(e.message),
    );
  }, [connection, token, id]);

  if (!token) return <PinPrompt title="Report" message="Reports can only be read with the PIN." />;

  return (
    <Screen>
      {error ? <T live>{error}</T> : null}
      {report ? (
        <>
          <T kind="soft">{new Date(report.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</T>
          <Section title="In their words">
            <View style={styles.row}><T kind="large">{report.text}</T></View>
          </Section>
          {report.audioPath ? <PlayButton path={report.audioPath} name="the recording" /> : null}
          <Section title="Picked out" note="Only words that were said. Nothing is filled in or guessed.">
            {(Object.keys(NAMES) as ReportField[]).map((field) => {
              const value = report.fields[field];
              return (
                <View key={field} accessible style={styles.row}>
                  <T kind="soft">{NAMES[field]}</T>
                  <T>{value ? `“${value.words}”${value.approximate ? ' (not exact)' : ''}` : 'Not said'}</T>
                </View>
              );
            })}
          </Section>
          <Section title="Opened on their phone" note="Opened does not mean followed.">
            {report.opened.map((title) => <View key={title} style={styles.row}><T>{title}</T></View>)}
          </Section>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { padding: 16, gap: 2 } });
