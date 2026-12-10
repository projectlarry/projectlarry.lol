# Commission availability notifications

Browser push notifications are implemented with a service worker and the
`commission-notifications` Supabase Edge Function. They are opt-in: the browser
permission prompt is only requested after a visitor clicks the notification link.

## One-time setup

1. In the Supabase SQL Editor, run
   `supabase/migrations/20261210000000_push_subscriptions.sql`.
2. Generate a VAPID key pair locally:
   `npx web-push generate-vapid-keys`
   Keep the private key secret. Do not commit either key to the repository.
3. In the Supabase project, add these Edge Function secrets:
   - `VAPID_PUBLIC_KEY`: generated public key
   - `VAPID_PRIVATE_KEY`: generated private key
   - `VAPID_SUBJECT`: `mailto:hello@projectlarry.lol`
   - `SITE_ORIGIN`: `https://projectlarry.lol`
   Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and
   `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions.
4. Deploy `supabase/functions/commission-notifications/index.ts` as the
   `commission-notifications` Edge Function.
5. In Vercel, add `VITE_VAPID_PUBLIC_KEY` with the same generated public key,
   then redeploy the production project.

## How it works

- Visitors click **Notify me when commissions open** while slots are full.
- The browser asks for notification permission, then saves the push subscription
  through the Edge Function.
- When the saved commission slot count changes from zero to greater than zero
  in the Manage page, the Edge Function sends the notification.
- Expired browser subscriptions are removed when the push service reports 404 or 410.

The private VAPID key and Supabase service-role key must never be placed in Vercel
client-side variables or committed to this repository.
