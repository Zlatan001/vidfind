/** Client-side checks give fast feedback. The server and bucket enforce the same rules. */
export function validateVideo(f: { name: string; size: number; type: string }, maxMb: number): string | null {
  const ext = f.name.split('.').pop()?.toLowerCase();
  if (ext !== 'mp4' && ext !== 'mov') return 'Only MP4 and MOV files are supported.';
  if (f.type && !['video/mp4', 'video/quicktime'].includes(f.type)) return 'This file does not look like an MP4 or MOV video.';
  if (f.size === 0) return 'This file is empty. Choose another clip.';
  if (f.size > maxMb * 1024 * 1024) return `This clip is larger than ${maxMb} MB. Trim it or choose a shorter one.`;
  return null;
}
export const contentTypeFor = (name: string) => name.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4';
export const formatBytes = (n: number) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
