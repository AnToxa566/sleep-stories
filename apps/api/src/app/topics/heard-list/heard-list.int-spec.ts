import { ApiErrorResponseSchema, HeardListResponseSchema } from '@sleep-stories/contracts';
import { type Harness, startHarness } from '../../../test-support/http-harness';

// GET /api/topics/heard against the real local database and the real AppModule: which
// stories the library holds, in which order and with which date, and what it must never show
// (SECURITY.md rule 10). The heard rule itself is `finishedListenExists`.
let h: Harness;

beforeAll(async () => {
  h = await startHarness();
});

afterAll(async () => {
  await h?.close();
});

async function world() {
  const voiceId = await h.data.voice();
  const otherVoiceId = await h.data.voice();
  const interestId = await h.data.interest();
  const userId = await h.data.user({ voiceId, interestIds: [interestId] });
  const strangerId = await h.data.user({ voiceId, interestIds: [interestId] });
  return { voiceId, otherVoiceId, interestId, userId, strangerId };
}
type World = Awaited<ReturnType<typeof world>>;

const library = (userId: string | undefined, query = '') => h.call('GET', `/topics/heard${query}`, userId);
async function rowsOf(userId: string) {
  const response = await library(userId);
  expect(response.status).toBe(200);
  return HeardListResponseSchema.parse(response.json).topics;
}

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000);

// A story the person has heard in full in the current voice, at `at`.
async function heardTopic(w: World, options: { at?: Date; style?: 'facts' | 'history' } = {}) {
  const topic = await h.data.topic({
    interestId: w.interestId,
    story: true,
    audioVoiceIds: [w.voiceId],
    style: options.style,
  });
  await h.data.listen(w.userId, topic.storyId as string, w.voiceId, 60, options.at);
  return topic;
}

describe('GET /api/topics/heard', () => {
  it('answers 401 with the error schema body without a token', async () => {
    const response = await library(undefined);
    expect(response.status).toBe(401);
    expect(ApiErrorResponseSchema.parse(response.json)).toMatchObject({ statusCode: 401, code: 'unauthorized' });
  });

  it('returns an empty list for a person without preferences', async () => {
    const userId = await h.data.user();
    const response = await library(userId);
    expect(response.status).toBe(200);
    expect(response.json).toEqual({ topics: [] });
  });

  it('lists exactly the stories this person has heard (AC-1)', async () => {
    const w = await world();
    const heard = await heardTopic(w);
    const partial = await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.listen(w.userId, partial.storyId as string, w.voiceId, 30);
    const strangers = await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.listen(w.strangerId, strangers.storyId as string, w.voiceId);
    await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.voiceId] });

    const rows = await rowsOf(w.userId);
    expect(rows.map((row) => row.id)).toEqual([heard.topicId]);
    expect(rows[0]).toMatchObject({ heard: true, state: 'ready', durationSec: 60, inQueue: false });
    // The other person sees only their own listen.
    expect((await rowsOf(w.strangerId)).map((row) => row.id)).toEqual([strangers.topicId]);
  });

  it('lists each story once, newest first, dated by its latest listen of any length (AC-2)', async () => {
    const w = await world();
    const oldest = await heardTopic(w, { at: ago(72) });
    const newest = await heardTopic(w, { at: ago(1) });
    // Heard in full three days ago, skipped after 15 s yesterday: it is dated yesterday.
    const reheard = await heardTopic(w, { at: ago(80) });
    const skippedAt = ago(24);
    await h.data.listen(w.userId, reheard.storyId as string, w.voiceId, 15, skippedAt);
    // A second full listen still makes one row.
    await h.data.listen(w.userId, oldest.storyId as string, w.voiceId, 60, ago(73));

    const rows = await rowsOf(w.userId);
    expect(rows.map((row) => row.id)).toEqual([newest.topicId, reheard.topicId, oldest.topicId]);
    expect(rows.find((row) => row.id === reheard.topicId)?.lastHeardAt).toBe(skippedAt.toISOString());
  });

  it('breaks a tie of dates by the topic id (AC-2)', async () => {
    const w = await world();
    const at = ago(5);
    const a = await heardTopic(w, { at });
    const b = await heardTopic(w, { at });
    const rows = await rowsOf(w.userId);
    expect(rows.map((row) => row.id)).toEqual([a.topicId, b.topicId].sort());
  });

  it('never shows a topic typed by another person or grown from their custom interest, even with a forged listen (AC-3)', async () => {
    const w = await world();
    const typed = await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.userTopic(w.strangerId, typed.topicId, 'requested');
    await h.data.listen(w.userId, typed.storyId as string, w.voiceId);
    const custom = await h.data.topic({ interestId: null, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.userTopic(w.strangerId, custom.topicId, 'proposed');
    await h.data.listen(w.userId, custom.storyId as string, w.voiceId);
    const orphan = await h.data.topic({ interestId: null, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.listen(w.userId, orphan.storyId as string, w.voiceId);

    expect(await rowsOf(w.userId)).toEqual([]);
  });

  it("shows the person's own typed and custom-interest topics once heard (AC-3)", async () => {
    const w = await world();
    const typed = await h.data.topic({ interestId: null, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.userTopic(w.userId, typed.topicId, 'requested');
    await h.data.listen(w.userId, typed.storyId as string, w.voiceId, 60, ago(2));
    const custom = await h.data.topic({ interestId: null, story: true, audioVoiceIds: [w.voiceId] });
    await h.data.userTopic(w.userId, custom.topicId, 'proposed');
    await h.data.listen(w.userId, custom.storyId as string, w.voiceId, 60, ago(1));

    expect((await rowsOf(w.userId)).map((row) => row.id)).toEqual([custom.topicId, typed.topicId]);
  });

  it('keeps a heard story after its style or interest is switched off, but not a dismissed or disliked one (AC-4)', async () => {
    const w = await world();
    // The person has the style 'facts' and only the interest `interestId`.
    const otherStyle = await heardTopic(w, { style: 'history', at: ago(1) });
    const offInterest = await h.data.topic({
      interestId: await h.data.interest(),
      story: true,
      audioVoiceIds: [w.voiceId],
    });
    await h.data.listen(w.userId, offInterest.storyId as string, w.voiceId, 60, ago(2));
    const dismissed = await heardTopic(w, { at: ago(3) });
    await h.data.userTopic(w.userId, dismissed.topicId, 'proposed', { dismissed: true });
    const disliked = await heardTopic(w, { at: ago(4) });
    await h.data.rating(w.userId, disliked.storyId as string, -1);

    expect((await rowsOf(w.userId)).map((row) => row.id)).toEqual([otherStyle.topicId, offInterest.topicId]);
  });

  it('follows the current voice: duration, not ready, creating, failed, and the queue mark (AC-5)', async () => {
    const w = await world();
    const ready = await heardTopic(w, { at: ago(1) });
    const otherVoice = await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.otherVoiceId] });
    await h.data.listen(w.userId, otherVoice.storyId as string, w.otherVoiceId, 60, ago(2));
    const creating = await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.otherVoiceId] });
    await h.data.listen(w.userId, creating.storyId as string, w.otherVoiceId, 60, ago(3));
    await h.data.job({
      userId: w.userId,
      kind: 'render_audio',
      status: 'running',
      dedupeKey: `render_audio:${creating.storyId}:${w.voiceId}`,
    });
    const failed = await h.data.topic({ interestId: w.interestId, story: true, audioVoiceIds: [w.otherVoiceId] });
    await h.data.listen(w.userId, failed.storyId as string, w.otherVoiceId, 60, ago(4));
    await h.data.job({
      userId: w.userId,
      kind: 'render_audio',
      status: 'failed',
      dedupeKey: `render_audio:${failed.storyId}:${w.voiceId}`,
    });
    await h.data.queueItem(w.userId, ready.topicId, 1);

    const byId = new Map((await rowsOf(w.userId)).map((row) => [row.id, row]));
    expect(byId.size).toBe(4);
    expect(byId.get(ready.topicId)).toMatchObject({ state: 'ready', durationSec: 60, inQueue: true });
    expect(byId.get(otherVoice.topicId)).toMatchObject({ state: 'not_ready', durationSec: null, inQueue: false });
    expect(byId.get(creating.topicId)).toMatchObject({ state: 'creating', durationSec: null });
    expect(byId.get(failed.topicId)).toMatchObject({ state: 'failed', durationSec: null });
  });

  it('creates no generation or suggestion job (AC-8)', async () => {
    const w = await world();
    await heardTopic(w);
    const jobsBefore = await h.prisma.generationJob.count();
    expect((await library(w.userId)).status).toBe(200);
    expect(await h.prisma.generationJob.count()).toBe(jobsBefore);
  });

  it('takes the person from the token only, never from the query', async () => {
    const w = await world();
    await heardTopic(w);
    const response = await library(w.strangerId, `?userId=${w.userId}`);
    expect(response.status).toBe(200);
    expect(HeardListResponseSchema.parse(response.json).topics).toEqual([]);
  });
});
