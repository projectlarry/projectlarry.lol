import { supabase } from '@/lib/supabase';

// Counts one view per project per browser tab. Your own visits (signed in to /manage) don't count.
export async function countView(id) {
  if (!supabase) return;
  try {
    const key = `viewed:${id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // storage blocked: still count it
  }
  const { data } = await supabase.auth.getSession();
  if (data.session) return;
  await supabase.rpc('increment_project_view', { p_id: id });
}
