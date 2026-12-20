/**
 * App state lives in the URL so any view can be bookmarked or shared.
 *
 *   /?c=umd,nyu&lens=drama,psychology#/requirements
 *
 * - c:    selected college ids (absent = all colleges)
 * - lens: selected lens ids (absent = General). More than one = compare.
 * - track: course-plan track on the Timeline (absent = the first track)
 * - hash: route — #/requirements (default), #/timeline, #/about, #/college/<id>
 */
export type Route =
  | { name: 'requirements' }
  | { name: 'timeline' }
  | { name: 'about' }
  | { name: 'college'; id: string };

export interface AppState {
  /** null = all colleges */
  colleges: string[] | null;
  lenses: string[];
  /** Course-plan track id. null = the default (first) track. */
  track: string | null;
  route: Route;
}

const list = (v: string | null): string[] =>
  v
    ? v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '');
  const [head, id] = path.split('/');
  if (head === 'timeline') return { name: 'timeline' };
  if (head === 'about') return { name: 'about' };
  if (head === 'college' && id) return { name: 'college', id: decodeURIComponent(id) };
  return { name: 'requirements' };
}

export function routeHash(route: Route): string {
  return route.name === 'college' ? `#/college/${encodeURIComponent(route.id)}` : `#/${route.name}`;
}

export function parseState(
  search: string,
  hash: string,
  knownColleges: string[],
  knownLenses: string[],
  knownTracks: string[] = [],
): AppState {
  const p = new URLSearchParams(search);
  const c = p.has('c') ? list(p.get('c')).filter((id) => knownColleges.includes(id)) : null;
  const lenses = list(p.get('lens')).filter((id) => knownLenses.includes(id));
  const t = p.get('track');
  const track = t && knownTracks.includes(t) && t !== knownTracks[0] ? t : null;
  return { colleges: c, lenses: [...new Set(lenses)], track, route: parseRoute(hash) };
}

export function serializeState(state: AppState, allColleges: string[]): string {
  const p = new URLSearchParams();
  const all =
    state.colleges === null ||
    (state.colleges.length === allColleges.length &&
      allColleges.every((id) => state.colleges!.includes(id)));
  if (!all) p.set('c', state.colleges!.join(','));
  if (state.lenses.length) p.set('lens', state.lenses.join(','));
  if (state.track) p.set('track', state.track);
  const qs = p.toString().replace(/%2C/g, ',');
  return `${qs ? `?${qs}` : ''}${routeHash(state.route)}`;
}
