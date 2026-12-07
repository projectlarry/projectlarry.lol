import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { defaultProjects, defaultContent } from '@/data/defaults';

const inputClass = "w-full rounded-lg border border-white/10 bg-[#191a20] px-3 py-3 text-sm text-white outline-none focus:border-blue-400";
const buttonClass = "rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-400";

export default function Manage() {
  const [session, setSession] = useState(null);
  const [projects, setProjects] = useState([]);
  const [content, setContent] = useState(defaultContent);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('projects');
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadData() {
    const [p, c] = await Promise.all([
      supabase.from('projects').select('*').order('position'),
      supabase.from('site_content').select('data').eq('id', 1).maybeSingle()
    ]);

    if (p.error) setMessage(p.error.message);
    else setProjects(p.data || []);

    if (c.error) setMessage(c.error.message);
    else setContent({ ...defaultContent, ...(c.data?.data || {}) });

    setLoading(false);
  }

  useEffect(() => {
    if (session) loadData();
  }, [session]);

  async function login(e) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
  }

  async function saveProject(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const id = editing?.id || crypto.randomUUID();
    let image = form.get('image') || '';

    const file = form.get('file');
    if (file?.size) {
      const path = `${id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('portfolio-assets').upload(path, file, { upsert: true });
      if (error) return setMessage(error.message);
      image = supabase.storage.from('portfolio-assets').getPublicUrl(path).data.publicUrl;
    }

    const project = {
      id,
      title: form.get('title'),
      year: form.get('year') || '2026',
      image,
      video: form.get('video') || null,
      position: editing?.position ?? projects.length
    };

    const { error } = await supabase.from('projects').upsert(project);
    if (error) return setMessage(error.message);

    setEditing(null);
    setMessage('Showcase saved.');
    loadData();
  }

  async function deleteProject(id) {
    if (!confirm('Delete this showcase?')) return;
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) setMessage(error.message);
    else {
      setMessage('Showcase deleted.');
      loadData();
    }
  }

  async function moveProject(index, direction) {
    const next = [...projects];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [next[target], next[index]];

    const updates = next.map((p, i) => ({
      ...p,
      position: i
    }));

    const { error } = await supabase.from('projects').upsert(updates);
    if (error) setMessage(error.message);
    else setProjects(updates);
  }

  async function saveContent(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const updated = {
      ...content,
      about: form.get('about'),
      discord_username: form.get('discord_username'),
      discord_link: form.get('discord_link'),
      music_url: form.get('music_url'),
      music_volume: Number(form.get('music_volume')),
      pricing_custom_min: Number(form.get('pricing_custom_min')),
      pricing_custom_max: Number(form.get('pricing_custom_max')),
      pricing_imported: Number(form.get('pricing_imported'))
    };

    const { error } = await supabase.from('site_content').upsert({
      id: 1,
      data: updated
    });

    if (error) setMessage(error.message);
    else {
      setContent(updated);
      setMessage('Website settings saved.');
    }
  }

  async function importDefaults() {
    if (!confirm('Import your existing default showcases?')) return;

    const rows = defaultProjects.map((p, i) => ({
      ...p,
      position: i
    }));

    const { error } = await supabase.from('projects').upsert(rows);
    if (error) setMessage(error.message);
    else {
      setMessage('Existing showcases imported.');
      loadData();
    }
  }

  if (!supabase) {
    return <main className="min-h-screen bg-[#0a0a0b] p-10 text-white">
      <h1 className="text-2xl font-semibold">Supabase configuration missing</h1>
      <p className="mt-3 text-white/60">Add your Supabase environment variables before using Manage.</p>
    </main>;
  }

  if (!session) {
    return <main className="flex min-h-screen items-center justify-center bg-[#0a0a0b] p-5 text-white">
      <form onSubmit={login} className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-[#121318] p-7">
        <h1 className="text-2xl font-semibold">project larry.</h1>
        <p className="text-sm text-white/50">Portfolio management</p>
        <input className={inputClass} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className={inputClass} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button className={`${buttonClass} w-full`}>Sign in</button>
        {message && <p className="text-sm text-red-400">{message}</p>}
      </form>
    </main>;
  }

  return <main className="min-h-screen bg-[#0a0a0b] px-5 py-10 text-white">
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">project larry.</h1>
          <p className="text-sm text-white/45">Portfolio management</p>
        </div>
        <button className="rounded-lg border border-white/10 px-4 py-2 text-sm" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </header>

      <nav className="mb-7 flex gap-5 border-b border-white/10 pb-3 text-sm">
        <button onClick={() => setTab('projects')} className={tab === 'projects' ? 'text-white' : 'text-white/40'}>Showcases</button>
        <button onClick={() => setTab('settings')} className={tab === 'settings' ? 'text-white' : 'text-white/40'}>Website settings</button>
      </nav>

      {message && <p className="mb-5 text-sm text-blue-300">{message}</p>}

      {tab === 'projects' && <>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-medium">Showcases ({projects.length})</h2>
          <div className="flex gap-2">
            {!projects.length && <button className="rounded-lg border border-white/15 px-3 py-2 text-sm" onClick={importDefaults}>Import existing projects</button>}
            <button className={buttonClass} onClick={() => setEditing({})}>Add showcase</button>
          </div>
        </div>

        {editing !== null && <form onSubmit={saveProject} className="mb-6 space-y-3 rounded-xl border border-white/10 bg-[#121318] p-5">
          <h3 className="font-medium">{editing.id ? 'Edit showcase' : 'New showcase'}</h3>
          <input name="title" className={inputClass} placeholder="Project title" defaultValue={editing.title || ''} required />
          <input name="year" className={inputClass} placeholder="Year" defaultValue={editing.year || '2026'} />
          <input name="image" className={inputClass} placeholder="Image URL (optional)" defaultValue={editing.image || ''} />
          <input name="video" className={inputClass} placeholder="Video URL (optional)" defaultValue={editing.video || ''} />
          <label className="block text-sm text-white/60">Upload showcase image<input name="file" type="file" accept="image/*" className="mt-2 block w-full text-sm" /></label>
          <div className="flex gap-2">
            <button className={buttonClass}>Save showcase</button>
            <button type="button" className="rounded-lg border border-white/15 px-4" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>}

        <div className="space-y-2">
          {projects.map((p, i) => <article key={p.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-[#121318] p-4">
            {p.image && <img src={p.image} className="h-16 w-24 rounded-lg object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="font-medium">{p.title}</p>
              <p className="text-xs text-white/40">{p.year}</p>
            </div>
            <button className="text-sm text-white/50" onClick={() => moveProject(i, -1)}>↑</button>
            <button className="text-sm text-white/50" onClick={() => moveProject(i, 1)}>↓</button>
            <button className="text-sm text-blue-300" onClick={() => setEditing(p)}>Edit</button>
            <button className="text-sm text-red-400" onClick={() => deleteProject(p.id)}>Delete</button>
          </article>)}
        </div>
      </>}

      {tab === 'settings' && <form onSubmit={saveContent} className="space-y-4 rounded-xl border border-white/10 bg-[#121318] p-5">
        <h2 className="text-xl font-medium">Website settings</h2>
        <label className="block text-sm text-white/60">About<textarea name="about" className={inputClass} defaultValue={content.about} /></label>
        <label className="block text-sm text-white/60">Discord username<input name="discord_username" className={inputClass} defaultValue={content.discord_username} /></label>
        <label className="block text-sm text-white/60">Discord link<input name="discord_link" className={inputClass} defaultValue={content.discord_link} /></label>
        <label className="block text-sm text-white/60">Background music URL<input name="music_url" className={inputClass} defaultValue={content.music_url} /></label>
        <label className="block text-sm text-white/60">Music volume<input name="music_volume" type="number" min="0" max="100" className={inputClass} defaultValue={content.music_volume} /></label>
        <label className="block text-sm text-white/60">Custom UI minimum price<input name="pricing_custom_min" type="number" className={inputClass} defaultValue={content.pricing_custom_min} /></label>
        <label className="block text-sm text-white/60">Custom UI maximum price<input name="pricing_custom_max" type="number" className={inputClass} defaultValue={content.pricing_custom_max} /></label>
        <label className="block text-sm text-white/60">Imported UI price<input name="pricing_imported" type="number" className={inputClass} defaultValue={content.pricing_imported} /></label>
        <button className={buttonClass}>Save website settings</button>
      </form>}
      {loading && <p className="mt-5 text-sm text-white/40">Loading...</p>}
    </div>
  </main>;
}
