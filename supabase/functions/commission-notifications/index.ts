// Commission notifications. Deploy with:
//   supabase functions deploy commission-notifications --no-verify-jwt
// (visitors call it without signing in; "notify" checks for a signed-in Manage user itself)
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createECDH } from 'node:crypto';
import { Buffer } from 'node:buffer';

// The public key must belong to the private key, or every push service rejects the notifications.
const keysMatch = (publicKey: string, privateKey: string) => {
  try {
    const ecdh = createECDH('prime256v1');
    ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'));
    return ecdh.getPublicKey('base64url') === publicKey.replace(/=+$/, '');
  } catch {
    return false;
  }
};

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_ORIGIN') || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Browsers only ever hand out endpoints on their own push services. Accepting anything else would let
// someone fill the list with arbitrary URLs that "notify" would then POST to.
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/, // Chrome, Opera, Samsung Internet
  /^android\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/, // Firefox
  /(^|\.)push\.apple\.com$/, // Safari
  /(^|\.)notify\.windows\.com$/, // Edge
];

const isPushUrl = (value: unknown) => {
  try {
    if (typeof value !== 'string' || value.length >= 1000) return false;
    const u = new URL(value);
    return u.protocol === 'https:' && PUSH_HOSTS.some((host) => host.test(u.hostname));
  } catch {
    return false;
  }
};

// Send in small batches so a long list can't open hundreds of requests at once.
const BATCH = 50;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!url || !serviceKey || !publicKey || !privateKey) {
    return json({ error: 'Push notifications are not set up yet.' }, 503);
  }

  try {
    const db = createClient(url, serviceKey);
    const { action, subscription, endpoint, test } = await req.json();

    // The site subscribes with this key, so browsers and the server always use the same key pair.
    if (action === 'config') {
      if (!keysMatch(publicKey, privateKey)) return json({ error: "VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY aren't a pair." }, 500);
      return json({ publicKey });
    }

    if (action === 'subscribe') {
      const keys = subscription?.keys;
      if (!isPushUrl(subscription?.endpoint) || typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string') {
        return json({ error: 'Invalid subscription.' }, 400);
      }
      const { error } = await db
        .from('push_subscriptions')
        .upsert({ endpoint: subscription.endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: 'endpoint' });
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === 'unsubscribe') {
      if (!isPushUrl(endpoint)) return json({ error: 'Invalid subscription.' }, 400);
      const { error } = await db.from('push_subscriptions').delete().eq('endpoint', endpoint);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === 'notify') {
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      const { data: user } = token ? await db.auth.getUser(token) : { data: null };
      if (!user?.user) return json({ error: 'Unauthorized. Sign in on the Manage page again.' }, 401);
      if (!keysMatch(publicKey, privateKey)) return json({ error: "VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY aren't a pair, so push services would reject every notification." }, 500);

      // Everything in the message comes from the settings saved on the Manage page.
      const { data: row, error: contentError } = await db.from('site_content').select('data').eq('id', 1).maybeSingle();
      if (contentError) throw contentError;
      const content = row?.data || {};
      const open = Number(content.slots_open);
      const total = Number(content.slots_total);
      // A test (the Manage page button) goes out whatever the slots say.
      if (!test && !(total > 0 && open > 0)) return json({ ok: true, sent: 0, skipped: 'Slots are not open.' });

      const site = Deno.env.get('SITE_ORIGIN') || '/';
      const payload = JSON.stringify({
        title: test ? 'Test notification' : 'Commission slots are open',
        body: test
          ? 'Commission notifications are working.'
          : `${open} of ${total} ${total === 1 ? 'slot' : 'slots'} open. Grab one before they're gone.`,
        icon: content.site_icon || undefined,
        url: site,
        // "Message on Discord" button, from the Discord link saved on the Manage page.
        discord: /^https:\/\//.test(content.discord_link || '') ? content.discord_link : undefined,
      });

      webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || Deno.env.get('SITE_ORIGIN') || 'https://projectlarry.lol', publicKey, privateKey);
      const { data: subs, error } = await db.from('push_subscriptions').select('id, endpoint, p256dh, auth');
      if (error) throw error;

      let sent = 0;
      const expired: number[] = [];
      // First push-service rejection, so the Manage page can say why a send failed.
      let firstError = '';
      const list = subs || [];
      for (let i = 0; i < list.length; i += BATCH) {
        await Promise.all(
          list.slice(i, i + BATCH).map(async (s) => {
            // Rows saved before the host check existed: drop anything that isn't a real push service.
            if (!isPushUrl(s.endpoint)) return expired.push(s.id);
            try {
              await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 });
              sent += 1;
            } catch (err) {
              const e = err as { statusCode?: number; body?: string; message?: string };
              if (e.statusCode === 404 || e.statusCode === 410) expired.push(s.id);
              else {
                console.error('push send failed:', e.statusCode, e.body || e.message);
                firstError ||= `${e.statusCode ?? ''} ${(e.body || e.message || '').slice(0, 200)}`.trim();
              }
            }
          })
        );
      }
      if (expired.length) await db.from('push_subscriptions').delete().in('id', expired);
      return json({ ok: true, total: list.length, sent, removed: expired.length, ...(firstError ? { error: firstError } : {}) });
    }

    return json({ error: 'Unknown action.' }, 400);
  } catch (err) {
    console.error('commission-notifications error:', err);
    const detail = err && typeof err === 'object'
      ? (err as { message?: string; details?: string; hint?: string; code?: string })
      : null;
    const message = err instanceof Error
      ? err.message
      : detail?.message || (typeof err === 'string' ? err : 'Unexpected error.');
    return json({
      error: message,
      ...(detail?.code ? { code: detail.code } : {}),
      ...(detail?.details ? { details: detail.details } : {}),
      ...(detail?.hint ? { hint: detail.hint } : {}),
    }, 500);
  }
});
