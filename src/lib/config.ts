const env = import.meta.env;
export const SUPABASE_URL: string = env.VITE_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY: string = env.VITE_SUPABASE_ANON_KEY ?? '';
export const IS_LIVE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const MAX_UPLOAD_MB = Number(env.VITE_MAX_UPLOAD_MB) || 50;
export const LOW_CONFIDENCE = 0.6;
