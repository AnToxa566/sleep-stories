// The groups of the library, by the calendar date of the last listen on the phone. Pure: `now`
// is a parameter. No React Native.

export type DateGroupKey = 'today' | 'yesterday' | 'thisWeek' | 'earlier';

export type DateGroup<T> = { readonly key: DateGroupKey; readonly items: readonly T[] };

// The order the groups are shown in. A group without rows is left out.
const ORDER: readonly DateGroupKey[] = ['today', 'yesterday', 'thisWeek', 'earlier'];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// The local calendar date as a day number. Taking the local year, month and day and counting them
// as UTC makes two dates exactly whole days apart, so a 23 or 25 hour day (daylight saving)
// cannot move a story into the next group, which dividing a difference in hours would do.
function calendarDay(moment: Date): number {
  return Date.UTC(moment.getFullYear(), moment.getMonth(), moment.getDate()) / MS_PER_DAY;
}

// 0 today, 1 yesterday, 2 to 6 «На этой неделе» (the last seven days without today and
// yesterday, not a calendar week), 7 and more «Ранее». A time in the future (a skewed clock)
// is today.
export function groupKeyFor(heardAt: Date, now: Date): DateGroupKey {
  const days = calendarDay(now) - calendarDay(heardAt);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days <= 6) return 'thisWeek';
  return 'earlier';
}

// The server sends each story once, newest first; that order is kept inside every group.
export function groupByDate<T extends { readonly lastHeardAt: string }>(
  rows: readonly T[],
  now: Date,
): DateGroup<T>[] {
  const buckets = new Map<DateGroupKey, T[]>();
  for (const row of rows) {
    const key = groupKeyFor(new Date(row.lastHeardAt), now);
    const bucket = buckets.get(key);
    if (bucket === undefined) buckets.set(key, [row]);
    else bucket.push(row);
  }
  return ORDER.flatMap((key) => {
    const items = buckets.get(key);
    return items === undefined ? [] : [{ key, items }];
  });
}
