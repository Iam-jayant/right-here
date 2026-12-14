import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);
export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{4,64}$/);

export const noteInputSchema = z.object({
  title: z.string().trim().max(80).default(''),
  body: text(2000),
  author: z.enum(['mum', 'child']).default('mum'),
  isSituation: z.boolean().default(false),
  audioId: idSchema.nullable().default(null),
});

export const protocolInputSchema = z.object({
  title: text(80),
  triggers: z.array(text(60)).min(1).max(20),
  steps: z.array(text(300)).min(1).max(20),
});

export const childInputSchema = z.object({
  name: text(60),
  mumName: text(60),
  mumPhone: z.string().trim().max(30),
  emergencyNumber: text(15),
});

export const askInputSchema = z.object({
  question: text(500),
  practice: z.boolean().default(false),
});

export type NoteInput = z.input<typeof noteInputSchema>;
export type ProtocolInput = z.input<typeof protocolInputSchema>;
export type Child = z.infer<typeof childInputSchema>;

export type Note = {
  id: string;
  title: string;
  body: string;
  author: 'mum' | 'child';
  isSituation: boolean;
  audioPath: string | null;
  audioId: string | null;
  edited: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Protocol = { id: string; title: string; triggers: string[]; steps: string[]; confirmedAt: string };
export type Guide = { child: Child; notes: Note[]; protocols: Protocol[]; demo: boolean };
export type Match = { note: Note; quoteStart: number; quoteEnd: number };
export type AskResult = {
  status: 'answered' | 'not_covered' | 'emergency' | 'dose' | 'unavailable';
  matches: Match[];
  conflict: boolean;
  protocolId: string | null;
  /** True when no model could be reached and a simple word search was used. */
  basic?: boolean;
};
export type Question = { id: string; text: string; askedAt: string };
