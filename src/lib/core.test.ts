import { describe, expect, it, vi } from 'vitest';
import { validateVideo } from './validate';
import { isOfficialUrl, normalizeMatch } from './normalize';
import { runJob } from './jobs';

// Simulate a build with no backend, whatever is in .env.
vi.mock('./supabase', () => ({ supabase: null, uploadVideo: vi.fn(), startIdentification: vi.fn(), getIdentification: vi.fn() }));

describe('validateVideo', () => {
  const f = (name: string, size = 1000, type = 'video/mp4') => ({ name, size, type });
  it('accepts MP4 and MOV', () => {
    expect(validateVideo(f('a.MP4'), 50)).toBeNull();
    expect(validateVideo(f('a.mov', 1000, 'video/quicktime'), 50)).toBeNull();
  });
  it('rejects wrong type, empty and oversize', () => {
    expect(validateVideo(f('a.avi'), 50)).toMatch(/MP4/);
    expect(validateVideo(f('a.mp4', 0), 50)).toMatch(/empty/);
    expect(validateVideo(f('a.mp4', 51 * 1048576), 50)).toMatch(/larger/);
  });
});
describe('result safety', () => {
  it('never fills in missing data', () => {
    const m = normalizeMatch({ title: 'X' })!;
    expect(m.confidence).toBeUndefined();
    expect(m.releaseYear).toBeUndefined();
    expect(m.cast).toEqual([]);
  });
  it('rejects untitled results and out-of-range confidence', () => {
    expect(normalizeMatch({ confidence: 0.9 })).toBeNull();
    expect(normalizeMatch({ title: 'X', confidence: 94 })!.confidence).toBeUndefined();
  });
  it('allows only official https links', () => {
    expect(isOfficialUrl('https://www.netflix.com/title/1')).toBe(true);
    expect(isOfficialUrl('http://netflix.com/title/1')).toBe(false);
    expect(isOfficialUrl('https://netflix.com.evil.example/x')).toBe(false);
    expect(isOfficialUrl('https://evilnetflix.com/x')).toBe(false);
    expect(isOfficialUrl('javascript:alert(1)')).toBe(false);
  });
  it('a real file gets no result when no backend is connected', async () => {
    await expect(runJob({ kind: 'file', file: {} as File }, {}, new AbortController().signal, () => {})).rejects.toThrow('NOT_CONNECTED');
  });
});
