import { admin, cors, json, requireUser } from '../_shared/http.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const user = await requireUser(req);
  if (!user) return json({ error: 'Please log in again.' }, 401);
  const db = admin();
  for (;;) {
    const { data, error } = await db.storage.from('clips').list(user.id, { limit: 100 });
    if (error) return json({ error: 'Could not remove clips.' }, 500);
    if (!data.length) break;
    const r = await db.storage.from('clips').remove(data.map((f) => `${user.id}/${f.name}`));
    if (r.error) return json({ error: 'Could not remove clips.' }, 500);
  }
  const { error } = await db.auth.admin.deleteUser(user.id);
  return error ? json({ error: 'Could not delete the account.' }, 500) : json({ ok: true });
});
