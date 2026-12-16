import {
  StoryStyleSchema,
  type Interest,
  type Preferences,
  type StoryStyle,
  type SuggestTopicsRequest,
  type SuggestionStatusResponse,
} from '@sleep-stories/contracts';
import { strings, styleCopy } from '../../../strings';
import { displayCustomTitle } from '../../../ui/interests/display-title';

// The sheet «Подобрать новые темы» on «Темы» (design frames 2e·2 to 2e·7) and the state of its
// three entry points. Pure; no React Native. The sheet offers only the person's own settings
// (their interests and styles). Every interest is ticked; of the styles those of the style
// filter, or every style while none is chosen there, whichever entry opened the sheet (owner,
// 2026-11-23; several styles 2026-12-16).

export type SheetChip = {
  // Unique within the sheet: `i:` + slug, `c:` + typed text, `s:` + style.
  readonly key: string;
  readonly label: string;
};

export type SheetOptions = {
  readonly interests: readonly SheetChip[];
  readonly styles: readonly SheetChip[];
};

// What is ticked. Keys of SheetChip, so one set covers catalogue and typed interests.
export type SheetSelection = {
  readonly interests: ReadonlySet<string>;
  readonly styles: ReadonlySet<string>;
};

const interestKey = (slug: string) => `i:${slug}`;
const customKey = (text: string) => `c:${text}`;
const styleKey = (style: StoryStyle) => `s:${style}`;

// The person's interests (catalogue ones in the catalogue's order, then the typed ones) and
// styles. Labels are capitalised as in onboarding and «Настройки», not lowercase as the design
// draws them (owner, 2026-11-27); only the label of a typed interest changes, never its key or
// the value sent. A chosen slug missing from the catalogue (deactivated) is left
// out: the server would refuse it.
export function sheetOptions(
  preferences: Pick<Preferences, 'styles' | 'interestSlugs' | 'customInterests'>,
  catalogue: readonly Interest[],
): SheetOptions {
  const chosen = new Set(preferences.interestSlugs);
  const interests: SheetChip[] = [
    ...catalogue
      .filter((interest) => chosen.has(interest.slug))
      .map((interest) => ({
        key: interestKey(interest.slug),
        label: interest.title,
      })),
    ...preferences.customInterests.map((text) => ({
      key: customKey(text),
      label: displayCustomTitle(text),
    })),
  ];
  const styles = StoryStyleSchema.options
    .filter((style) => preferences.styles.includes(style))
    .map((style) => ({ key: styleKey(style), label: styleCopy[style].label }));
  return { interests, styles };
}

// Every interest; the filter's styles (those the person has), or every style when none is left.
export function initialSelection(
  options: SheetOptions,
  filterStyles: readonly StoryStyle[],
): SheetSelection {
  const all = options.styles.map((chip) => chip.key);
  const fromFilter = filterStyles.map(styleKey).filter((key) => all.includes(key));
  const styles = fromFilter.length > 0 ? fromFilter : all;
  return {
    interests: new Set(options.interests.map((chip) => chip.key)),
    styles: new Set(styles),
  };
}

export function toggle(selected: ReadonlySet<string>, key: string): ReadonlySet<string> {
  const next = new Set(selected);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

export function hasChoice(selection: SheetSelection): boolean {
  return selection.interests.size > 0 && selection.styles.size > 0;
}

// The request body. The server checks every value against the person's settings again.
export function toRequest(selection: SheetSelection): SuggestTopicsRequest {
  const interestSlugs: string[] = [];
  const customInterests: string[] = [];
  for (const key of selection.interests) {
    if (key.startsWith('i:')) interestSlugs.push(key.slice(2));
    else if (key.startsWith('c:')) customInterests.push(key.slice(2));
  }
  const styles = StoryStyleSchema.options.filter((style) => selection.styles.has(styleKey(style)));
  return { styles, interestSlugs, customInterests };
}

// The line under «Подобрать темы»: the cap used up wins over everything (design 2e·7), then the
// request to tick something (2e·3), then what is left.
export function sheetCaption(
  selection: SheetSelection,
  suggestions: SuggestionStatusResponse['suggestions'],
  formatTime: (date: Date) => string,
): string {
  const copy = strings.topics.suggest;
  if (suggestions.left === 0) {
    return suggestions.nextAt === null
      ? copy.limitReached
      : copy.limitReachedUntil(formatTime(new Date(suggestions.nextAt)));
  }
  if (!hasChoice(selection)) return copy.chooseSomething;
  return copy.left(suggestions.left, suggestions.limit);
}

// While a suggestion of the person runs (theirs from this sheet, or one the queue top-up
// started) a new one cannot start, so the three entry points are inactive.
export function isSuggesting(status: SuggestionStatusResponse | undefined): boolean {
  return status?.latest?.state === 'running';
}

// What became of the suggestion this phone started: null while it runs or when the answer is
// about another job. Only the started one ends in a snackbar, so an old result seen after a
// restart shows nothing.
export function finishedSuggestion(
  startedId: string | null,
  status: SuggestionStatusResponse | undefined,
): 'succeeded' | 'failed' | null {
  const latest = status?.latest;
  if (startedId === null || latest == null || latest.id !== startedId) return null;
  return latest.state === 'running' ? null : latest.state;
}
