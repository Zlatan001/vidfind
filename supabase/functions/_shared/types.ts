export type ViewingLink = { provider: string; url: string; kind: 'stream' | 'rent' | 'buy' | 'free' | 'info'; region?: string };
export type Episode = { season?: number; number?: number; title?: string; airDate?: string };
export type Match = {
  title: string;
  mediaType?: 'movie' | 'series' | 'other';
  posterUrl?: string;
  releaseYear?: number;
  cast: { name: string; role?: string }[];
  genres: string[];
  description?: string;
  episode?: Episode;
  /** 0..1 exactly as reported by the identification service. Never invented. */
  confidence?: number;
  links: ViewingLink[];
  attribution?: string;
};
export type Status = 'uploading' | 'processing' | 'matched' | 'no_match' | 'failed';
export type Identification = {
  id: string;
  source: 'demo' | 'live';
  fileName: string;
  createdAt: string;
  status: Status;
  match?: Match;
  error?: string;
};
