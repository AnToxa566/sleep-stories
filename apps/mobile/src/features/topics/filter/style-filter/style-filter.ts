import { StoryStyleSchema, type StoryStyle } from '@sleep-stories/contracts';
import { strings, styleCopy } from '../../../../strings';

// The style filter of «Темы» and «Замена»: any number of the person's own styles, none of them
// meaning every style. Pure; no React Native. A selection is always kept in the order of
// StoryStyleSchema.options, so the same choice is the same key of the cached list.
//
// `personStyles` is what «Настройки» holds, `undefined` while it has not loaded.

// Only the person's own styles (owner, 2026-11-22): the server lists topics of those only, so
// another one would always show an empty list. Every style until the settings have loaded.
export function offeredStyles(
  personStyles: readonly StoryStyle[] | undefined,
): readonly StoryStyle[] {
  if (personStyles === undefined) return StoryStyleSchema.options;
  return StoryStyleSchema.options.filter((style) => personStyles.includes(style));
}

// With one own style there is nothing to choose between, so there is no chip.
export function showsStyleFilter(personStyles: readonly StoryStyle[] | undefined): boolean {
  return offeredStyles(personStyles).length > 1;
}

export function toggleStyle(
  selected: readonly StoryStyle[],
  style: StoryStyle,
): readonly StoryStyle[] {
  return StoryStyleSchema.options.filter((option) =>
    option === style ? !selected.includes(option) : selected.includes(option),
  );
}

// The selection after the person's styles changed: a removed style drops out, and with no chip
// left to undo a choice with, nothing stays chosen. An unchanged selection is the same array:
// the effect on «Темы» that applies this relies on it, or it would run without end.
export function ownStyles(
  selected: readonly StoryStyle[],
  personStyles: readonly StoryStyle[] | undefined,
): readonly StoryStyle[] {
  if (personStyles === undefined) return selected;
  const kept = showsStyleFilter(personStyles)
    ? selected.filter((style) => personStyles.includes(style))
    : [];
  return kept.length === selected.length ? selected : kept;
}

// The label of the chip. Every style chosen is shown as chosen, never turned into «none»
// (owner, 2026-12-16).
export function styleChipLabel(selected: readonly StoryStyle[]): string {
  const copy = strings.topics.filters.style;
  if (selected.length === 0) return copy.chip;
  if (selected.length === 1) return styleCopy[selected[0]].label;
  return copy.many(selected.length);
}
