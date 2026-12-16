import { TopicsQuerySchema } from '@sleep-stories/contracts';
import {
  DEFAULT_FILTER,
  HEARD_OPTIONS,
  READY_OPTIONS,
  filterFromParams,
  heardChipLabel,
  keepOwnStyles,
  readyChipLabel,
  readyParamRequested,
  topicsPath,
  topicsQuery,
  withHeard,
  withReady,
  type HeardFilter,
  type ReadyFilter,
} from './topic-filter';

describe('topic filter', () => {
  it('hides nothing and sends nothing for the default filter', () => {
    expect(DEFAULT_FILTER).toEqual({ styles: [], ready: 'all', heard: 'all' });
    expect(topicsQuery(DEFAULT_FILTER)).toEqual({});
    expect(topicsPath(DEFAULT_FILTER)).toBe('/topics');
  });

  it('maps ready and heard to the text the server reads', () => {
    expect(topicsQuery(withReady(DEFAULT_FILTER, 'ready'))).toEqual({
      ready: 'true',
    });
    expect(topicsQuery(withReady(DEFAULT_FILTER, 'not'))).toEqual({
      ready: 'false',
    });
    expect(topicsQuery(withHeard(DEFAULT_FILTER, 'new'))).toEqual({
      heard: 'false',
    });
    expect(topicsQuery(withHeard(DEFAULT_FILTER, 'heard'))).toEqual({
      heard: 'true',
    });
  });

  it('builds the request path in the order style, ready, heard', () => {
    const filter = withHeard(
      withReady({ ...DEFAULT_FILTER, styles: ['fairy_tale'] }, 'ready'),
      'new',
    );
    expect(topicsPath(filter)).toBe('/topics?style=fairy_tale&ready=true&heard=false');
    expect(topicsPath(withHeard(DEFAULT_FILTER, 'heard'))).toBe('/topics?heard=true');
  });

  it('writes one style= for each chosen style', () => {
    expect(topicsPath({ ...DEFAULT_FILTER, styles: ['facts', 'history'] })).toBe(
      '/topics?style=facts&style=history',
    );
    expect(topicsPath({ ...DEFAULT_FILTER, styles: ['facts', 'fairy_tale', 'history'] })).toBe(
      '/topics?style=facts&style=fairy_tale&style=history',
    );
  });

  it('resets a choice with «Все» and keeps the query inside the contract', () => {
    expect(topicsQuery(withReady(withReady(DEFAULT_FILTER, 'not'), 'all'))).toEqual({});
    for (const styles of [
      [],
      ['facts'],
      ['fairy_tale', 'history'],
      ['facts', 'fairy_tale', 'history'],
    ] as const) {
      for (const ready of ['all', 'ready', 'not'] as const) {
        for (const heard of ['all', 'new', 'heard'] as const) {
          const query = topicsQuery({ styles, ready, heard });
          expect(TopicsQuerySchema.safeParse(query).success).toBe(true);
        }
      }
    }
  });

  it('does not change the filter it is given', () => {
    const before = { ...DEFAULT_FILTER };
    withReady(DEFAULT_FILTER, 'ready');
    withHeard(DEFAULT_FILTER, 'heard');
    expect(DEFAULT_FILTER).toEqual(before);
  });

  it('offers «Все» first in each sheet and every choice once', () => {
    expect(READY_OPTIONS.map((option) => option.value)).toEqual(['all', 'ready', 'not']);
    expect(READY_OPTIONS.map((option) => option.label)).toEqual([
      'Все',
      'Только готовые',
      'Только неготовые',
    ]);
    expect(HEARD_OPTIONS.map((option) => option.value)).toEqual(['all', 'new', 'heard']);
    expect(HEARD_OPTIONS.map((option) => option.label)).toEqual([
      'Все',
      'Только непрослушанные',
      'Только прослушанные',
    ]);
  });

  it('shows the name of a chip while off and the short choice while on', () => {
    const ready: ReadyFilter[] = ['all', 'ready', 'not'];
    const heard: HeardFilter[] = ['all', 'new', 'heard'];
    expect(ready.map(readyChipLabel)).toEqual(['Готовность', 'Готовые', 'Неготовые']);
    expect(heard.map(heardChipLabel)).toEqual(['Прослушивание', 'Непрослушанные', 'Прослушанные']);
  });

  it('reads the preset from the route parameter', () => {
    expect(filterFromParams('1')).toEqual({
      ...DEFAULT_FILTER,
      ready: 'ready',
    });
    expect(filterFromParams(['1', '0'])).toEqual({
      ...DEFAULT_FILTER,
      ready: 'ready',
    });
    expect(filterFromParams(undefined)).toEqual(DEFAULT_FILTER);
    expect(filterFromParams('true')).toEqual(DEFAULT_FILTER);
    expect(filterFromParams([])).toEqual(DEFAULT_FILTER);
  });

  it('asks for «Готовые» only with ready=1, once cleared it asks for nothing', () => {
    expect(readyParamRequested('1')).toBe(true);
    expect(readyParamRequested(['1'])).toBe(true);
    expect(readyParamRequested(undefined)).toBe(false);
    expect(readyParamRequested('')).toBe(false);
    expect(readyParamRequested('0')).toBe(false);
    expect(readyParamRequested([])).toBe(false);
  });
});

describe('keepOwnStyles', () => {
  const filtered = { styles: ['facts', 'history'], ready: 'ready', heard: 'new' } as const;

  it('keeps the same object when nothing changes', () => {
    expect(keepOwnStyles(filtered, undefined)).toBe(filtered);
    expect(keepOwnStyles(filtered, ['facts', 'history'])).toBe(filtered);
    expect(keepOwnStyles(DEFAULT_FILTER, ['facts'])).toBe(DEFAULT_FILTER);
  });

  it('drops a removed style and keeps the other styles and filters', () => {
    expect(keepOwnStyles(filtered, ['history', 'fairy_tale'])).toEqual({
      styles: ['history'],
      ready: 'ready',
      heard: 'new',
    });
  });

  it('chooses no style when one own style is left', () => {
    expect(keepOwnStyles(filtered, ['history'])).toEqual({
      styles: [],
      ready: 'ready',
      heard: 'new',
    });
  });

  it('settles after one change', () => {
    const next = keepOwnStyles(filtered, ['history']);
    expect(keepOwnStyles(next, ['history'])).toBe(next);
  });
});
