/** Invented sample data. These titles, people and details do not exist. Used ONLY in the demo flow. */
import type { Identification, Match } from './types';

export const DEMO_SAMPLES: { key: string; label: string; hint: string; fileName: string; outcome: 'matched' | 'no_match' | 'error_once'; match?: Match }[] = [
  { key: 'series', label: 'Series episode', hint: 'Strong match', fileName: 'sample-series-clip.mp4', outcome: 'matched', match: {
    title: 'The Harbour Signal (Sample Title)', mediaType: 'series', releaseYear: 2024,
    cast: [{ name: 'Sample Actor A', role: 'The keeper' }, { name: 'Sample Actor B', role: 'The engineer' }, { name: 'Sample Actor C', role: 'The captain' }],
    genres: ['Drama', 'Mystery'], description: 'A made-up series used to show how results look. A lighthouse crew begins receiving radio messages dated one day in the future.',
    episode: { season: 1, number: 3, title: 'Low Tide (Sample)' }, confidence: 0.94, links: [] } },
  { key: 'movie', label: 'Film scene', hint: 'Low confidence', fileName: 'sample-film-scene.mov', outcome: 'matched', match: {
    title: 'Paper Satellites (Sample Title)', mediaType: 'movie', releaseYear: 2021,
    cast: [{ name: 'Sample Actor D' }, { name: 'Sample Actor E' }], genres: ['Science fiction'],
    description: 'A made-up film used to show how an uncertain match is presented.', confidence: 0.47, links: [] } },
  { key: 'none', label: 'Unknown clip', hint: 'No match', fileName: 'sample-home-video.mp4', outcome: 'no_match' },
  { key: 'error', label: 'Network drop', hint: 'Error, then retry', fileName: 'sample-network-test.mp4', outcome: 'error_once' },
];

export function demoRecord(key: string, status: Identification['status'], id: string): Identification {
  const s = DEMO_SAMPLES.find((x) => x.key === key)!;
  return { id, source: 'demo', fileName: s.fileName, createdAt: new Date().toISOString(), status, match: status === 'matched' ? s.match : undefined };
}
