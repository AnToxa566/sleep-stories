import {
  offeredStyles,
  ownStyles,
  showsStyleFilter,
  styleChipLabel,
  toggleStyle,
} from './style-filter';

describe('offeredStyles and showsStyleFilter', () => {
  it('offers only the person’s styles, in the app’s order', () => {
    expect(offeredStyles(['history', 'facts'])).toEqual(['facts', 'history']);
  });

  it('offers every style while the settings are unknown', () => {
    expect(offeredStyles(undefined)).toEqual(['facts', 'fairy_tale', 'history']);
    expect(showsStyleFilter(undefined)).toBe(true);
  });

  it('has no chip for one own style', () => {
    expect(showsStyleFilter(['history'])).toBe(false);
    expect(showsStyleFilter(['history', 'facts'])).toBe(true);
  });
});

describe('toggleStyle', () => {
  it('keeps the app’s order whatever the order of the taps', () => {
    const one = toggleStyle([], 'history');
    const two = toggleStyle(one, 'facts');
    expect(two).toEqual(['facts', 'history']);
    expect(toggleStyle(two, 'fairy_tale')).toEqual(['facts', 'fairy_tale', 'history']);
  });

  it('takes a chosen style off', () => {
    expect(toggleStyle(['facts', 'history'], 'facts')).toEqual(['history']);
    expect(toggleStyle(['history'], 'history')).toEqual([]);
  });
});

describe('ownStyles', () => {
  it('drops a style the person no longer has and keeps the rest', () => {
    expect(ownStyles(['facts', 'history'], ['history', 'fairy_tale'])).toEqual(['history']);
  });

  it('chooses nothing when one own style is left', () => {
    expect(ownStyles(['history'], ['history'])).toEqual([]);
    expect(ownStyles(['facts', 'history'], ['history'])).toEqual([]);
  });

  it('returns the same array when nothing changes', () => {
    const selected = ['facts', 'history'] as const;
    const none = [] as const;
    expect(ownStyles(selected, undefined)).toBe(selected);
    expect(ownStyles(selected, ['facts', 'fairy_tale', 'history'])).toBe(selected);
    expect(ownStyles(none, ['facts'])).toBe(none);
  });
});

describe('styleChipLabel', () => {
  it('names nothing, one style, or how many', () => {
    expect(styleChipLabel([])).toBe('Стиль');
    expect(styleChipLabel(['fairy_tale'])).toBe('Сказка');
    expect(styleChipLabel(['facts', 'history'])).toBe('Стиль · 2');
  });

  it('counts every style chosen as chosen', () => {
    expect(styleChipLabel(['facts', 'fairy_tale', 'history'])).toBe('Стиль · 3');
  });
});
