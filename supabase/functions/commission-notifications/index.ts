import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
});

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const publicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
    const privateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;
    if (!url || !serviceKey || !anonKey || !publicKey || !privateKey) return json({ error: 'Push service is not configured.' }, 503);

    const db = createClient(url, serviceKey);
    const { action, subscription } = await req.json();

    if (action === 'subscribe') {
      if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) return json({ error: 'Invalid push subscription.' }, 400);
      const { error } = await db.from('push_subscriptions').upsert({
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth
      }, { onConflict: 'endpoint' });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === 'notify') {
      const authorization = req.headers.get('Authorization') || '';
      const authClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
      const { data: userData, error: authError } = await authClient.auth.getUser();
      if (authError || !userData?.user) return json({ error: 'Unauthorized' }, 401);

      webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || 'mailto:hello@projectlarry.lol', publicKey, privateKey);
      const { data: rows, error } = await db.from('push_subscriptions').select('id, endpoint, p256dh, auth');
      if (error) throw error;
      const payload = JSON.stringify({ title: 'project larry.', body: 'Commission slots are open again.', url: '/' });
      let sent = 0;
      const expired: number[] = [];
      for (const row of rows || []) {
        try {
          await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, payload);
          sent += 1;
        } catch (pushError) {
          if (pushError.statusCode === 404 || pushError.statusCode === 410) expired.push(row.id);
        }
      }
      if (expired.length) await db.from('push_subscriptions').delete().in('id', expired);
      return json({ ok: true, sent, expired: expired.length });
    }
    return json({ error: 'Unknown action.' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected error.' }, 500);
  }
});
