import type { StoryStyle, TopicsQuery } from '@sleep-stories/contracts';
import { strings } from '../../../strings';
import { ownStyles } from './style-filter/style-filter';

// The filter of «Темы» and «Замена»: any number of styles, a readiness choice and a heard
// choice. Pure; no React Native. The server does the filtering
// (GET /topics?style=&ready=&heard=), so the filter is also the key of the cached list. Nothing
// is hidden by default: no chosen style and «Все» send nothing.

export type ReadyFilter = 'all' | 'ready' | 'not';
export type HeardFilter = 'all' | 'new' | 'heard';

export type TopicFilter = {
  // Empty means every style; the order is the one of StoryStyleSchema.options (style-filter.ts).
  readonly styles: readonly StoryStyle[];
  readonly ready: ReadyFilter;
  readonly heard: HeardFilter;
};

export const DEFAULT_FILTER: TopicFilter = {
  styles: [],
  ready: 'all',
  heard: 'all',
};

// The person can remove a style in «Настройки» while «Темы», a tab that stays mounted, still
// filters by it: it is no longer offered, so it could not be unticked. It drops out of the
// selection and the other two filters stay (the rule is `ownStyles`). An unchanged filter is the
// same object, so a state setter that gets it does nothing.
export function keepOwnStyles(
  filter: TopicFilter,
  personStyles: readonly StoryStyle[] | undefined,
): TopicFilter {
  const styles = ownStyles(filter.styles, personStyles);
  return styles === filter.styles ? filter : { ...filter, styles };
}

export function withReady(filter: TopicFilter, ready: ReadyFilter): TopicFilter {
  return { ...filter, ready };
}

export function withHeard(filter: TopicFilter, heard: HeardFilter): TopicFilter {
  return { ...filter, heard };
}

// What the two sheets offer, in the order of the design (frame s-topics-filter): the choice and
// its label. «Все» is first and resets the filter.
export const READY_OPTIONS: ReadonlyArray<{
  readonly value: ReadyFilter;
  readonly label: string;
}> = [
  { value: 'all', label: strings.topics.filters.ready.options.all },
  { value: 'ready', label: strings.topics.filters.ready.options.ready },
  { value: 'not', label: strings.topics.filters.ready.options.not },
];

export const HEARD_OPTIONS: ReadonlyArray<{
  readonly value: HeardFilter;
  readonly label: string;
}> = [
  { value: 'all', label: strings.topics.filters.heard.options.all },
  { value: 'new', label: strings.topics.filters.heard.options.new },
  { value: 'heard', label: strings.topics.filters.heard.options.heard },
];

// The label of a filter chip: its name while the filter is off, the short choice while it is on.
export function readyChipLabel(ready: ReadyFilter): string {
  return ready === 'all'
    ? strings.topics.filters.ready.chip
    : strings.topics.filters.ready.short[ready];
}

export function heardChipLabel(heard: HeardFilter): string {
  return heard === 'all'
    ? strings.topics.filters.heard.chip
    : strings.topics.filters.heard.short[heard];
}

// The query of the request: `ready` and `heard` are the text 'true' or 'false' (the server
// reads text); «Все» sends nothing, so the default filter sends no query at all.
export function topicsQuery(filter: TopicFilter): TopicsQuery {
  return {
    ...(filter.styles.length > 0 ? { style: [...filter.styles] } : {}),
    ...(filter.ready !== 'all'
      ? {
          ready: filter.ready === 'ready' ? ('true' as const) : ('false' as const),
        }
      : {}),
    ...(filter.heard !== 'all'
      ? {
          heard: filter.heard === 'heard' ? ('true' as const) : ('false' as const),
        }
      : {}),
  };
}

// '/topics' or '/topics?style=facts&style=history&ready=true&heard=false': one `style=` for each
// chosen style. The values are enum members, so nothing needs escaping; URLSearchParams is avoided on purpose (incomplete in React Native).
export function topicsPath(filter: TopicFilter): string {
  const query = topicsQuery(filter);
  const parts: string[] = [];
  for (const style of [query.style ?? []].flat()) parts.push(`style=${style}`);
  if (query.ready !== undefined) parts.push(`ready=${query.ready}`);
  if (query.heard !== undefined) parts.push(`heard=${query.heard}`);
  return parts.length > 0 ? `/topics?${parts.join('&')}` : '/topics';
}

// The route parameter that opens «Темы» with «Только готовые» already chosen («готовые истории» link on
// «Сегодня»). Expo Router gives a string, an array or nothing.
export const READY_PARAM = 'ready';

export function filterFromParams(value: string | string[] | undefined): TopicFilter {
  const first = Array.isArray(value) ? value[0] : value;
  return first === '1' ? { ...DEFAULT_FILTER, ready: 'ready' } : DEFAULT_FILTER;
}

// True when the route asks for «Только готовые» (`ready=1`). «Темы» is a tab that stays mounted,
// so the parameter arrives after the first render; the screen reads it, sets the filter and
// clears the parameter.
export function readyParamRequested(value: string | string[] | undefined): boolean {
  return filterFromParams(value).ready === 'ready';
}
