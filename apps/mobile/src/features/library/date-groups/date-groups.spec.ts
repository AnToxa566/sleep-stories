import { groupByDate } from './date-groups';

// Local times on purpose: the groups follow the calendar of the phone, so the test builds its
// moments from local components and holds in any time zone of the machine that runs it.
const local = (month: number, day: number, hour = 12, minute = 0) =>
  new Date(2026, month - 1, day, hour, minute);
const row = (id: string, at: Date) => ({ id, lastHeardAt: at.toISOString() });

// «Now» is the evening of 20 December 2026.
const NOW = local(12, 20, 21, 30);

const keysOf = (rows: ReturnType<typeof row>[], now = NOW) =>
  Object.fromEntries(groupByDate(rows, now).map((group) => [group.key, group.items.map((r) => r.id)]));

describe('groupByDate', () => {
  it('puts day 0 into today, day 1 into yesterday, days 2 to 6 into this week, day 7 and more into earlier', () => {
    const rows = [
      row('d0', local(12, 20, 8)),
      row('d1', local(12, 19, 8)),
      row('d2', local(12, 18, 8)),
      row('d6', local(12, 14, 8)),
      row('d7', local(12, 13, 8)),
      row('d90', local(9, 21, 8)),
    ];
    expect(keysOf(rows)).toEqual({
      today: ['d0'],
      yesterday: ['d1'],
      thisWeek: ['d2', 'd6'],
      earlier: ['d7', 'd90'],
    });
  });

  it('splits at local midnight, not at 24 hours', () => {
    // 00:05 today is 21 hours before NOW and still «today»; 23:55 yesterday is 21.5 hours before
    // and already «yesterday».
    const rows = [row('after', local(12, 20, 0, 5)), row('before', local(12, 19, 23, 55))];
    expect(keysOf(rows)).toEqual({ today: ['after'], yesterday: ['before'] });
    // Just after midnight «now», the evening of the day before is yesterday, not today.
    expect(keysOf([row('late', local(12, 19, 23, 50))], local(12, 20, 0, 10))).toEqual({
      yesterday: ['late'],
    });
  });

  it('counts a time in the future as today', () => {
    expect(keysOf([row('ahead', local(12, 22, 3))])).toEqual({ today: ['ahead'] });
  });

  it('keeps the order of the rows inside a group and the order of the groups', () => {
    const rows = [
      row('a', local(12, 20, 20)),
      row('b', local(12, 20, 9)),
      row('c', local(12, 19, 22)),
      row('d', local(12, 5, 22)),
    ];
    const groups = groupByDate(rows, NOW);
    expect(groups.map((group) => group.key)).toEqual(['today', 'yesterday', 'earlier']);
    expect(groups[0].items.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('returns no group for no rows and omits empty groups', () => {
    expect(groupByDate([], NOW)).toEqual([]);
    expect(Object.keys(keysOf([row('x', local(12, 18, 8))]))).toEqual(['thisWeek']);
  });

  describe('around a daylight-saving change', () => {
    const saved = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = 'America/New_York';
    });
    afterAll(() => {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    });

    it('counts calendar days, so a 23-hour day does not shift a story', () => {
      // 8 March 2026 has 23 hours in New York (clocks go forward at 02:00). 07 March 22:00 is
      // one calendar day before 08 March 21:30 and must stay «yesterday»; 01 March is day 7.
      const now = new Date(2026, 2, 8, 21, 30);
      const rows = [
        row('d1', new Date(2026, 2, 7, 22, 0)),
        row('d6', new Date(2026, 2, 2, 0, 5)),
        row('d7', new Date(2026, 2, 1, 23, 55)),
      ];
      expect(keysOf(rows, now)).toEqual({ yesterday: ['d1'], thisWeek: ['d6'], earlier: ['d7'] });
    });

    it('counts calendar days across the end of daylight saving (a 25-hour day)', () => {
      // 1 November 2026 has 25 hours. 31 October 00:10 is exactly one calendar day before
      // 01 November 23:50, although 47.7 hours lie between them.
      const now = new Date(2026, 10, 1, 23, 50);
      expect(keysOf([row('d1', new Date(2026, 9, 31, 0, 10))], now)).toEqual({ yesterday: ['d1'] });
    });
  });
});
