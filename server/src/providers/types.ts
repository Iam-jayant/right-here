import type { Note } from '@right-here/shared';

export type Transcriber = (audio: Uint8Array, mime: string) => Promise<{ text: string; confidence: number }>;
/** Returns the model's raw reply; the pipeline validates it. */
export type Selector = (question: string, notes: Note[]) => Promise<unknown>;
/** Returns picked words; they are checked against the report before use. */
export type Extractor = (report: string) => Promise<unknown>;
