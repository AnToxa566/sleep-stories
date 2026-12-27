import { z } from 'zod';
import { Prisma } from '../../../generated/prisma/client';
import { finishedListenExists } from '../heard/heard';

export interface HeardHistoryEntry {
  topicId: string;
  lastHeardAt: Date;
}

const HistoryRowSchema = z.object({ topic_id: z.uuid(), last_heard_at: z.date() });

// The stories this person has heard that the library may show (owner, 2026-12-27; ARCHITECTURE.md
// section 6, "The library"). Used by the list `GET /api/topics/heard` and by `add`, so what the
// library shows and what `add` accepts are one rule. One row per topic (a topic has one story).
//
// Membership is HEARD, exactly `finishedListenExists` (one listen reached LISTEN_FINISHED_SHARE
// of the audio in its own voice); this file does not define heard a second time. The DATE is a
// different thing: `last_heard_at` is the latest `listened_at` of ALL the person's listen rows
// of the story, of any length and any voice, as the database holds it. So a story heard in
// full on Monday and skipped after 15 s yesterday is dated yesterday.
//
// Visibility (SECURITY.md rule 10: text a person typed, and stories made from it, are never
// shown to anyone else; a listen row alone proves nothing, because the check is on the topic):
// - the person has their OWN `user_topics` row for the topic, whatever its reason or interest
//   (their typed topic, or one grown from their custom interest); or
// - the topic has a catalogue interest (a NULL interest means grown from someone's custom
//   interest) and NO `requested` row of any person exists for it.
// Not asked: the person's current styles and interests (a heard story stays after they are
// switched off). Excluded as in the finders of the top-up: a topic the person dismissed and a
// story the person rated -1. A topic whose generation failed stays (the person heard it).
//
// Newest first, then the topic id, so the order is stable. `limit` cuts after that order.
// `topicIds` narrows to those topics (the ids are parameters, never text in the SQL); an empty
// list gives an empty answer. Every user-data condition is scoped by `userId`.
// No SQL comments inside the fragments: they would run into the joined text.
export async function readHeardHistory(
  tx: Prisma.TransactionClient,
  userId: string,
  options: { limit: number; topicIds?: readonly string[] },
): Promise<HeardHistoryEntry[]> {
  if (options.limit < 1 || options.topicIds?.length === 0) {
    return [];
  }
  const onlyTopics =
    options.topicIds === undefined
      ? Prisma.empty
      : Prisma.sql`AND t.id = ANY (${[...options.topicIds]}::uuid[])`;
  const rows = await tx.$queryRaw<unknown[]>`
    SELECT t.id AS topic_id, MAX(l.listened_at) AS last_heard_at
    FROM topics t
    JOIN stories s ON s.topic_id = t.id
    JOIN listens l ON l.story_id = s.id AND l.user_id = ${userId}::uuid
    WHERE ${finishedListenExists(userId, Prisma.sql`s.id`)}
      AND (
        EXISTS (
          SELECT 1 FROM user_topics own WHERE own.user_id = ${userId}::uuid AND own.topic_id = t.id
        )
        OR (
          t.interest_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM user_topics rt WHERE rt.topic_id = t.id AND rt.reason = 'requested'
          )
        )
      )
      AND NOT EXISTS (
        SELECT 1 FROM user_topics dt
        WHERE dt.user_id = ${userId}::uuid AND dt.topic_id = t.id AND dt.dismissed_at IS NOT NULL
      )
      AND NOT EXISTS (
        SELECT 1 FROM story_ratings sr
        WHERE sr.user_id = ${userId}::uuid AND sr.story_id = s.id AND sr.rating = -1
      )
      ${onlyTopics}
    GROUP BY t.id
    ORDER BY last_heard_at DESC, t.id
    LIMIT ${options.limit}::int
  `;
  return z
    .array(HistoryRowSchema)
    .parse(rows)
    .map((row) => ({ topicId: row.topic_id, lastHeardAt: row.last_heard_at }));
}
