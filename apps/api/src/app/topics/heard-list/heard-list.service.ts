import { Injectable } from '@nestjs/common';
import { HeardListResponseSchema, type HeardListResponse, type HeardRow } from '@sleep-stories/contracts';
import { readStoryStates } from '../../generation/story-state/story-state';
import { readHeardHistory } from '../../listens/heard-history/heard-history';
import { PrismaService } from '../../platform/prisma/prisma.service';

// The library holds the 500 newest heard stories. No pagination (owner, 2026-12-27): a person
// who has heard more sees the newest 500 and the older ones are simply not shown.
export const HEARD_LIST_MAX = 500;

// The library: the stories this person has heard, newest first, each once, dated by the
// person's latest listen of the story (`readHeardHistory` holds the rules of membership, date
// and privacy). The state of a row follows the person's CURRENT voice, as in «Темы»: a
// duration when ready, otherwise not ready, creating or failed. A failed row is NOT hidden
// here, unlike in «Темы»: the person heard the story and may want to retry it.
//
// A plain read: no transaction, no lock, nothing written, no `generation_jobs` row (AGENTS.md
// architecture rule 10). Every query on a person's data is scoped by `userId`, which the
// caller takes from the verified token.
@Injectable()
export class HeardListService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<HeardListResponse> {
    const preferences = await this.prisma.userPreference.findUnique({
      where: { userId },
      select: { voiceId: true },
    });
    if (preferences === null) {
      return HeardListResponseSchema.parse({ topics: [] });
    }
    const history = await readHeardHistory(this.prisma, userId, { limit: HEARD_LIST_MAX });
    if (history.length === 0) {
      return HeardListResponseSchema.parse({ topics: [] });
    }
    const ids = history.map((entry) => entry.topicId);
    const [topicRows, states, queueRows] = await Promise.all([
      this.prisma.topic.findMany({
        where: { id: { in: ids } },
        select: { id: true, title: true, style: true },
      }),
      readStoryStates(this.prisma, preferences.voiceId, ids),
      this.prisma.queueItem.findMany({
        where: { userId, topicId: { in: ids } },
        select: { topicId: true },
      }),
    ]);
    const topics = new Map(topicRows.map((row) => [row.id, row]));
    const queued = new Set(queueRows.map((row) => row.topicId));

    // The history order is kept. A topic with no `topics` row (deleted between the reads) is
    // skipped; one with no state row is shown as not ready, never as ready.
    const rows: HeardRow[] = [];
    for (const entry of history) {
      const topic = topics.get(entry.topicId);
      if (topic === undefined) {
        continue;
      }
      const common = {
        id: topic.id,
        title: topic.title,
        style: topic.style,
        inQueue: queued.has(topic.id),
        heard: true,
        lastHeardAt: entry.lastHeardAt.toISOString(),
      };
      const state = states.get(topic.id);
      if (state?.state === 'ready' && state.durationSec !== null) {
        rows.push({ ...common, state: 'ready', durationSec: state.durationSec });
      } else {
        const name = state === undefined || state.state === 'ready' ? 'not_ready' : state.state;
        rows.push({ ...common, state: name, durationSec: null });
      }
    }
    return HeardListResponseSchema.parse({ topics: rows });
  }
}
