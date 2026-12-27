import { z } from 'zod';
import { NotReadyTopicRowSchema, ReadyTopicRowSchema } from '../topic-list/topic-list';

// GET /api/topics/heard : the library, the stories this person has heard (ARCHITECTURE.md
// section 6, "The library"). A row is a row of the «Темы» list (the state follows the person's
// CURRENT voice, `heard` is always true) plus `lastHeardAt`: the time of the person's latest
// listen row of that story, of any length and in any voice, as the database holds it. The
// server sends each story once, newest first; the app groups the rows by date. The request
// has no query and no body.
const LastHeard = { lastHeardAt: z.iso.datetime() };

export const HeardReadyRowSchema = ReadyTopicRowSchema.extend(LastHeard);
export const HeardNotReadyRowSchema = NotReadyTopicRowSchema.extend(LastHeard);

export const HeardRowSchema = z.discriminatedUnion('state', [
  HeardReadyRowSchema,
  HeardNotReadyRowSchema,
]);

export const HeardListResponseSchema = z.strictObject({
  topics: z.array(HeardRowSchema),
});

export type HeardRow = z.infer<typeof HeardRowSchema>;
export type HeardListResponse = z.infer<typeof HeardListResponseSchema>;
