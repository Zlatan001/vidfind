# Identification service contract

VIDFIND's server calls `VIDEO_ID_API_URL`. This is **your** service or a thin wrapper around a vendor.
It handles video processing (decoding MP4/MOV, sampling frames, extracting audio) and recognition.

## Request
`POST`, header `Authorization: Bearer <VIDEO_ID_API_KEY>`
```json
{ "requestId": "uuid", "videoUrl": "signed URL, valid 10 minutes", "fileName": "clip.mp4", "region": "NG" }
```

## Response (HTTP 200, within 110 seconds)
No reliable identification: `{ "status": "no_match" }`

Match:
```json
{ "status": "matched",
  "match": {
    "title": "required",
    "mediaType": "movie | series | other",
    "posterUrl": "https://…", "releaseYear": 2000,
    "cast": [{ "name": "…", "role": "…" }], "genres": ["…"], "description": "…",
    "episode": { "season": 1, "number": 1, "title": "…", "airDate": "YYYY-MM-DD" },
    "confidence": 0.0,
    "links": [{ "provider": "…", "url": "https://…", "kind": "stream | rent | buy | free | info", "region": "NG" }]
  },
  "tmdb": { "type": "movie | tv", "id": 0, "season": 1, "episode": 1 } }
```
Rules:
- Only `title` is required. Omit unknown fields; the app shows "Not provided".
- `confidence` is 0 to 1 and must come from the recognition method. Omit it if there is no real score.
  Do not pass off a language model's self-rated certainty as a measured score.
- `episode` and cast must come from the recognition source or a metadata database, not generated text.
- Links outside the allowlist in `supabase/functions/_shared/normalize.ts` are dropped. `youtube.com`
  and similar hosts also carry unofficial uploads, so send only links you know are official.
- Any other status, or a non-2xx response, is shown as a failure.
- Longer jobs need a queue and a completion webhook; this synchronous version does not include one.

## Choosing a recognition approach
There is no built-in recogniser. Options to evaluate (check coverage, price and terms yourself):
- Audio or video fingerprinting against a licensed reference catalogue.
- Searching your own indexed library (suits a school, studio or archive collection).
- AI vision plus transcript to propose candidates, verified against a metadata database.
  This can be wrong with high apparent certainty, so verify before returning `matched`.
Test with clips you know, including ones that should return `no_match`. Include Nigerian and other
African titles if your users will search for them.
