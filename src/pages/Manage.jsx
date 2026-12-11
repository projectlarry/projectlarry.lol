import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { defaultProjects, defaultContent } from '@/data/defaults';
import { newTimeLeft } from '@/lib/newTag';
import { alertsConfigured, sendCommissionAlert } from '@/lib/commissionAlerts';

const slotsOpen = (c) => Number(c?.slots_total) > 0 && Number(c?.slots_open) > 0;
const describeSend = (result) => {
  const total = result?.total ?? 0;
  if (!total) return 'Nobody has turned on commission notifications yet.';
  return `Commission notifications sent to ${result.sent} of ${total} ${total === 1 ? 'subscriber' : 'subscribers'}.${result.error ? ` Push service said: ${result.error}` : ''}`;
};

const inputClass = "w-full rounded-xl border border-white/[0.09] bg-[#111113] px-4 py-3 text-sm text-[#F5F5F7] placeholder:text-[#626269] outline-none transition focus:border-white/30";
const labelClass = "mb-2 block text-xs font-medium text-[#8E8E93]";
const buttonClass = "rounded-xl bg-[#F5F5F7] px-4 py-2.5 text-sm font-medium text-[#0A0A0B] transition hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryClass = "rounded-xl border border-white/10 px-4 py-2.5 text-sm text-[#F5F5F7] transition hover:bg-white/[0.06]";
const panelClass = "rounded-2xl border border-white/[0.08] bg-[#101012] p-5 sm:p-6";

// FAQ is edited as text: question on the first line, answer under it, blank line between each.
const faqToText = (faq = []) => faq.map(item => `${item.q}\n${item.a}`).join('\n\n');
const textToFaq = (text = '') => text.replace(/\r/g, '').split(/\n\s*\n/).map(block => {
  const [q, ...a] = block.trim().split('\n');
  return { q: q.trim(), a: a.join('\n').trim() };
}).filter(item => item.q && item.a);

function ShowcaseRow({ project, onDrop, children }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      as="article"
      value={project}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      className="relative flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.07] bg-[#101012] p-3 transition-colors hover:border-white/[0.15]"
    >
      <button
        type="button"
        onPointerDown={e => { e.preventDefault(); controls.start(e); }}
        className="cursor-grab touch-none px-1 py-3 text-[#626269] hover:text-white active:cursor-grabbing"
        aria-label={`Drag to reorder ${project.title}`}
        data-tip="Drag to reorder" data-tip-text="Sets the order on your portfolio."
      >
        <i className="bi bi-grip-vertical" aria-hidden="true" />
      </button>
      {children}
    </Reorder.Item>
  );
}

export default function Manage() {
  // index.html hides #root until a page reveals it (Home does this too).
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (root) root.style.visibility = 'visible';
  }, []);
  const [session, setSession] = useState(null);
  const [projects, setProjects] = useState([]);
  const [content, setContent] = useState(defaultContent);
  const [loading, setLoading] = useState(true);
  // The settings form only shows once the saved settings have loaded, so it never saves the defaults over them.
  const [contentLoaded, setContentLoaded] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);
  const [testResult, setTestResult] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('projects');
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [views, setViews] = useState({});
  const [viewsReady, setViewsReady] = useState(false);
  const orderRef = useRef([]);
  orderRef.current = projects;

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => setSession(currentSession)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadData() {
    setLoading(true);

    const [p, c] = await Promise.all([
      supabase.from('projects').select('*').order('position'),
      supabase.from('site_content').select('data').eq('id', 1).maybeSingle()
    ]);

    if (p.error) setMessage(p.error.message);
    else setProjects(p.data || []);

    if (c.error) setMessage(c.error.message);
    else {
      setContent({ ...defaultContent, ...(c.data?.data || {}) });
      setContentLoaded(true);
    }

    const v = await supabase.from('project_views').select('project_id, views');
    setViewsReady(!v.error);
    if (!v.error) setViews(Object.fromEntries((v.data || []).map(row => [row.project_id, row.views])));

    setLoading(false);
  }

  useEffect(() => {
    if (session) loadData();
  }, [session]);

  async function login(e) {
    e.preventDefault();
    setMessage('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) setMessage(error.message);
  }

  async function uploadFile(file, projectId, type) {
    if (!file?.size) return null;

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${projectId}/${type}-${Date.now()}-${safeName}`;

    const { error } = await supabase.storage
      .from('portfolio-assets')
      .upload(path, file, {
        upsert: true,
        contentType: file.type || undefined
      });

    if (error) throw error;

    return supabase.storage
      .from('portfolio-assets')
      .getPublicUrl(path).data.publicUrl;
  }

  async function saveProject(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const form = new FormData(e.currentTarget);
      const id = editing?.id || crypto.randomUUID();

      let image = form.get('image') || '';
      let video = form.get('video') || '';

      const imageFile = form.get('imageFile');
      const videoFile = form.get('videoFile');

      if (imageFile?.size) {
        image = await uploadFile(imageFile, id, 'image');
      }

      if (videoFile?.size) {
        video = await uploadFile(videoFile, id, 'video');
      }

      const project = {
        id,
        title: form.get('title'),
        year: form.get('year') || '2026',
        image,
        video: video || null,
        position: editing?.position ?? projects.length
      };

      const { error } = await supabase.from('projects').upsert(project);
      if (error) throw error;

      setEditing(null);
      setMessage('Showcase saved successfully.');
      await loadData();
    } catch (error) {
      setMessage(error.message || 'Something went wrong while uploading.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(id) {
    if (!confirm('Delete this showcase?')) return;

    const { error } = await supabase.from('projects').delete().eq('id', id);

    if (error) setMessage(error.message);
    else {
      setMessage('Showcase deleted.');
      await loadData();
    }
  }

  // Changes a few site settings, starting from what's saved right now.
  async function updateContent(change, doneMessage) {
    setMessage('');

    const current = await supabase.from('site_content').select('data').eq('id', 1).maybeSingle();
    if (current.error) return setMessage(current.error.message);

    const data = current.data?.data || {};
    const changes = change(data);
    const { error } = await supabase.from('site_content').upsert({ id: 1, data: { ...data, ...changes } });
    if (error) return setMessage(error.message);

    setContent(previous => ({ ...previous, ...changes }));
    setMessage(doneMessage);
  }

  function toggleNew(id) {
    const removing = newTimeLeft(content.new_tags?.[id]) > 0;
    updateContent(data => {
      const tags = Object.fromEntries(
        Object.entries(data.new_tags || {}).filter(([, taggedAt]) => newTimeLeft(taggedAt) > 0)
      );
      if (removing) delete tags[id];
      else tags[id] = new Date().toISOString();
      return { new_tags: tags };
    }, removing ? '"New" tag removed.' : 'Tagged as "New" for 3 days.');
  }

  function setCategory(id, name) {
    const value = name.trim();
    if (value === (content.categories?.[id] || '')) return;
    updateContent(data => {
      const categories = { ...data.categories };
      if (value) categories[id] = value;
      else delete categories[id];
      return { categories };
    }, value ? `Moved to "${value}".` : 'Category removed.');
  }

  function toggleFeatured(id) {
    const removing = content.featured === id;
    updateContent(() => ({ featured: removing ? null : id }), removing ? 'Unpinned.' : 'Pinned to the top.');
  }

  function toggleHidden(id) {
    const showing = content.hidden?.includes(id);
    updateContent(data => {
      const others = (data.hidden || []).filter(other => other !== id);
      return { hidden: showing ? others : [...others, id] };
    }, showing ? 'Showcase is visible again.' : 'Showcase hidden from your portfolio.');
  }

  async function saveOrder() {
    const updates = orderRef.current.map((project, i) => ({ ...project, position: i }));
    const { error } = await supabase.from('projects').upsert(updates);

    if (error) setMessage(error.message);
    else {
      setProjects(updates);
      setMessage('Order saved.');
    }
  }

  async function saveContent(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const form = new FormData(e.currentTarget);

    try {
      const audioFile = form.get('musicFile');
      const profileFile = form.get('profileImageFile');

      let musicUrl = form.get('music_url') || '';
      let profileImage = content.profile_image || '';

      if (audioFile?.size) {
        musicUrl = await uploadFile(audioFile, 'site-content', 'background-music');
      }

      const badgeFile = form.get('badgeImageFile');
      const siteIconFile = form.get('siteIconFile');
      const discordIconFile = form.get('discordIconFile');
      const cashAppIconFile = form.get('cashAppIconFile');
      const robuxIconFile = form.get('robuxIconFile');

      let checkmarkImage = content.checkmark_image || '';
      let siteIcon = content.site_icon || '';
      let discordIcon = content.discord_icon || '';
      let paymentMethods = (content.payment_methods || defaultContent.payment_methods).map(method => ({ ...method }));

      if (profileFile?.size) {
        profileImage = await uploadFile(profileFile, 'site-content', 'profile-picture');
      }

      if (badgeFile?.size) {
        checkmarkImage = await uploadFile(badgeFile, 'site-content', 'verification-badge');
      }

      if (siteIconFile?.size) {
        siteIcon = await uploadFile(siteIconFile, 'site-content', 'site-icon');
      }

      if (discordIconFile?.size) {
        discordIcon = await uploadFile(discordIconFile, 'site-content', 'discord-icon');
      }

      if (cashAppIconFile?.size) {
        const method = paymentMethods.find(method => method.name === 'CashApp');
        if (method) method.icon = await uploadFile(cashAppIconFile, 'site-content', 'cashapp-icon');
      }

      if (robuxIconFile?.size) {
        const method = paymentMethods.find(method => method.name === 'Robux');
        if (method) method.icon = await uploadFile(robuxIconFile, 'site-content', 'robux-icon');
      }

    const updated = {
      ...content,
      profile_image: profileImage,
      checkmark_image: checkmarkImage,
      site_icon: siteIcon,
      discord_icon: discordIcon,
      payment_methods: paymentMethods,
      site_name: form.get('site_name') || 'project larry.',
      site_title: form.get('site_title') || 'project larry.',
      about: form.get('about'),
      discord_username: form.get('discord_username'),
      discord_link: form.get('discord_link'),
      music_url: musicUrl,
      music_volume: Number(form.get('music_volume')),
      pricing_custom_min: Number(form.get('pricing_custom_min')),
      pricing_custom_max: Number(form.get('pricing_custom_max')),
      pricing_imported: Number(form.get('pricing_imported')),
      slots_total: Number(form.get('slots_total')),
      slots_open: Math.min(Number(form.get('slots_open')), Number(form.get('slots_total'))),
      faq: textToFaq(form.get('faq'))
    };

    const { error } = await supabase.from('site_content').upsert({
      id: 1,
      data: updated
    });

    if (error) setMessage(error.message);
    else {
      setContent(updated);
      setMessage('Website settings saved.');
      // Slots just opened up: notify visitors who turned on the bell.
      if (alertsConfigured && !slotsOpen(content) && slotsOpen(updated)) {
        try {
          setMessage(`Website settings saved. ${describeSend(await sendCommissionAlert())}`);
        } catch (notifyError) {
          setMessage(`Website settings saved, but notifications couldn't be sent: ${notifyError.message}`);
        }
      }
    }
    } catch (error) {
      setMessage(error.message || 'Audio upload failed.');
    }

    setSaving(false);
  }

  async function importDefaults() {
    if (!confirm('Import your existing default showcases?')) return;

    const rows = defaultProjects.map((project, i) => ({
      ...project,
      position: i
    }));

    const { error } = await supabase.from('projects').upsert(rows);

    if (error) setMessage(error.message);
    else {
      setMessage('Existing showcases imported.');
      await loadData();
    }
  }

  if (!supabase) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0A0A0B] p-6 text-[#F5F5F7]">
        <p>Supabase configuration is missing.</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0A0A0B] px-5 text-[#F5F5F7]">
        <form onSubmit={login} className="w-full max-w-sm">
          <div className="mb-9">
            <h1 className="text-xl font-semibold tracking-tight">project larry.</h1>
            <p className="mt-1 text-sm text-[#8E8E93]">Portfolio management</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className={labelClass}>Email</label>
              <input className={inputClass} type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <input className={inputClass} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button className={`${buttonClass} w-full`} type="submit">Sign in</button>
          </div>

          {message && <p className="mt-4 text-sm text-red-400">{message}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0A0A0B] px-5 py-10 text-[#F5F5F7] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-12 flex items-center justify-between">
          <div>
            <a href="/" className="text-base font-semibold tracking-tight hover:opacity-70">project larry.</a>
            <p className="mt-1 text-xs text-[#8E8E93]">Portfolio management</p>
          </div>
          <button className={secondaryClass} onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </header>

        <div className="mb-8">
          <p className="mb-2 text-xs text-[#8E8E93]">DASHBOARD</p>
          <h1 className="text-2xl font-semibold tracking-tight">Manage your portfolio</h1>
          <p className="mt-2 text-sm text-[#8E8E93]">Update your showcases and website content.</p>
        </div>

        <nav className="mb-8 flex gap-6 border-b border-white/[0.08]">
          <button onClick={() => setTab('projects')} className={`relative pb-3 text-sm transition ${tab === 'projects' ? 'text-white' : 'text-[#77777E] hover:text-white'}`}>
            Showcases
            {tab === 'projects' && <span className="absolute bottom-0 left-0 h-px w-full bg-white" />}
          </button>
          <button onClick={() => setTab('settings')} className={`relative pb-3 text-sm transition ${tab === 'settings' ? 'text-white' : 'text-[#77777E] hover:text-white'}`}>
            Website settings
            {tab === 'settings' && <span className="absolute bottom-0 left-0 h-px w-full bg-white" />}
          </button>
        </nav>

        {message && (
          <div className="mb-6 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-3 text-sm text-[#C7C7CC]">
            {message}
          </div>
        )}

        {tab === 'projects' && (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-medium">Your showcases</h2>
                <p className="mt-1 text-xs text-[#8E8E93]">{projects.length} projects</p>
              </div>
              <div className="flex gap-2">
                {!projects.length && (
                  <button className={secondaryClass} onClick={importDefaults}>Import existing</button>
                )}
                <button className={buttonClass} onClick={() => setEditing({})}>+ Add showcase</button>
              </div>
            </div>

            {editing !== null && (
              <form onSubmit={saveProject} className={`${panelClass} mb-6 space-y-5`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">{editing.id ? 'Edit showcase' : 'New showcase'}</h3>
                  <button type="button" className="text-sm text-[#8E8E93] hover:text-white" onClick={() => setEditing(null)}>Close</button>
                </div>

                <div>
                  <label className={labelClass}>Project title</label>
                  <input name="title" className={inputClass} placeholder="Enter project title" defaultValue={editing.title || ''} required />
                </div>

                <div>
                  <label className={labelClass}>Year</label>
                  <input name="year" className={inputClass} placeholder="2026" defaultValue={editing.year || '2026'} />
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className={labelClass}>Showcase image</label>
                    {editing.image && (
                      <img src={editing.image} alt="Current showcase" className="mb-3 aspect-video w-full rounded-xl border border-white/10 object-cover" />
                    )}
                    <input name="image" className={inputClass} placeholder="Image URL (optional)" defaultValue={editing.image || ''} />
                    <label className="mt-3 block cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.025] p-4 text-center transition hover:bg-white/[0.06]">
                      <span className="text-sm text-[#F5F5F7]">Choose image file</span>
                      <span className="mt-1 block text-xs text-[#8E8E93]">PNG, JPG, WEBP, GIF</span>
                      <input name="imageFile" type="file" accept="image/*" className="mt-3 block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white" />
                    </label>
                  </div>

                  <div>
                    <label className={labelClass}>Showcase video</label>
                    {editing.video && (
                      <p className="mb-3 break-all text-xs text-[#8E8E93]">Current video: {editing.video}</p>
                    )}
                    <input name="video" className={inputClass} placeholder="Video URL (optional)" defaultValue={editing.video || ''} />
                    <label className="mt-3 block cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.025] p-4 text-center transition hover:bg-white/[0.06]">
                      <span className="text-sm text-[#F5F5F7]">Choose video file</span>
                      <span className="mt-1 block text-xs text-[#8E8E93]">MP4, WEBM, MOV</span>
                      <input name="videoFile" type="file" accept="video/*" className="mt-3 block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white" />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-white/[0.08] pt-5">
                  <button className={buttonClass} disabled={saving}>
                    {saving ? 'Uploading and saving...' : 'Save showcase'}
                  </button>
                  <button type="button" className={secondaryClass} onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </form>
            )}

            {!loading && !viewsReady && (
              <p className="mb-3 text-xs text-[#8E8E93]">View counts need the new SQL from supabase/setup.sql.</p>
            )}

            <datalist id="categories">
              {[...new Set(Object.values(content.categories || {}))].map(name => <option key={name} value={name} />)}
            </datalist>

            <Reorder.Group as="div" axis="y" values={projects} onReorder={setProjects} className="space-y-2">
              {loading ? (
                <p className="py-10 text-center text-sm text-[#8E8E93]">Loading showcases...</p>
              ) : projects.length === 0 ? (
                <div className={`${panelClass} py-12 text-center`}>
                  <p className="text-sm text-[#8E8E93]">No showcases yet.</p>
                  <p className="mt-1 text-xs text-[#626269]">Add your first project to get started.</p>
                </div>
              ) : projects.map(project => (
                <ShowcaseRow key={project.id} project={project} onDrop={saveOrder}>
                  {project.image ? (
                    <img src={project.image} alt={project.title} className="h-16 w-24 rounded-lg bg-[#1C1C1E] object-cover" />
                  ) : (
                    <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-[#1C1C1E] text-xs text-[#626269]">No image</div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{project.title}</p>
                    <p className="mt-1 text-xs text-[#8E8E93]">{project.year}{project.video ? ' · Video attached' : ''}{viewsReady ? ` · ${views[project.id] || 0} views` : ''}{content.hidden?.includes(project.id) ? ' · Hidden' : ''}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <input
                      key={content.categories?.[project.id] || ''}
                      list="categories"
                      defaultValue={content.categories?.[project.id] || ''}
                      placeholder="Category"
                      aria-label={`Category for ${project.title}`}
                      data-tip="Category"
                      data-tip-text="Type a name and press Enter. Projects with the same name are grouped."
                      onBlur={e => setCategory(project.id, e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
                      className="w-28 rounded-lg bg-white/[0.05] px-3 py-2 text-xs text-[#F5F5F7] outline-none placeholder:text-[#626269] focus:bg-white/[0.1]"
                    />
                    <button
                      data-tip={newTimeLeft(content.new_tags?.[project.id]) ? 'Remove New tag' : 'Mark new'}
                      data-tip-text="The New tag lasts 3 days."
                      className={`rounded-lg px-3 py-2 text-xs ${newTimeLeft(content.new_tags?.[project.id]) ? 'bg-[#F5F5F7] font-medium text-[#0A0A0B]' : 'text-[#C7C7CC] hover:bg-white/[0.07]'}`}
                      onClick={() => toggleNew(project.id)}
                    >
                      {newTimeLeft(content.new_tags?.[project.id])
                        ? `New · ${Math.ceil(newTimeLeft(content.new_tags[project.id]) / 3600000)}h left`
                        : 'Mark new'}
                    </button>
                    <button className={`rounded-lg px-3 py-2 text-xs ${content.featured === project.id ? 'bg-[#F5F5F7] font-medium text-[#0A0A0B]' : 'text-[#C7C7CC] hover:bg-white/[0.07]'}`} onClick={() => toggleFeatured(project.id)} data-tip={content.featured === project.id ? 'Unpin' : 'Pin'} data-tip-text="The pinned project sits at the top.">
                      {content.featured === project.id ? 'Pinned' : 'Pin'}
                    </button>
                    <button className="rounded-lg px-3 py-2 text-xs text-[#C7C7CC] hover:bg-white/[0.07]" onClick={() => toggleHidden(project.id)} data-tip={content.hidden?.includes(project.id) ? 'Unhide' : 'Hide'} data-tip-text="Controls whether visitors see it.">
                      {content.hidden?.includes(project.id) ? 'Unhide' : 'Hide'}
                    </button>
                    <button className="rounded-lg px-3 py-2 text-xs text-[#C7C7CC] hover:bg-white/[0.07]" onClick={() => setEditing(project)} data-tip="Edit" data-tip-text="Change the title, year, image or video.">Edit</button>
                    <button className="rounded-lg px-3 py-2 text-xs text-red-400 hover:bg-red-400/10" onClick={() => deleteProject(project.id)} data-tip="Delete" data-tip-text="Removes it for good.">Delete</button>
                  </div>
                </ShowcaseRow>
              ))}
            </Reorder.Group>
          </>
        )}

        {tab === 'settings' && !contentLoaded && (
          <p className="py-10 text-center text-sm text-[#8E8E93]">{loading ? 'Loading settings...' : "Settings couldn't be loaded. Refresh the page to try again."}</p>
        )}

        {tab === 'settings' && contentLoaded && (
          <form onSubmit={saveContent} className={`${panelClass} space-y-5`}>
            <div>
              <h2 className="font-medium">Website settings</h2>
              <p className="mt-1 text-xs text-[#8E8E93]">Changes here update the public portfolio.</p>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Site identity</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Display name</label>
                  <input name="site_name" className={inputClass} defaultValue={content.site_name || 'project larry.'} placeholder="Your portfolio name" />
                </div>
                <div>
                  <label className={labelClass}>Browser tab title</label>
                  <input name="site_title" className={inputClass} defaultValue={content.site_title || 'project larry.'} placeholder="Your website title" />
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-sm font-medium">Profile picture</h3>
              <div className="flex flex-wrap items-center gap-5">
                <img
                  src={content.profile_image}
                  alt="Current profile picture"
                  className="h-20 w-20 rounded-full border border-white/10 bg-[#1C1C1E] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <label className={labelClass}>Upload a new profile picture</label>
                  <input
                    name="profileImageFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                  />
                  <p className="mt-2 text-xs text-[#626269]">PNG, JPG, WEBP or GIF</p>
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Verification badge</h3>
              <div className="flex items-center gap-5">
                <img
                  src={content.checkmark_image}
                  alt="Current badge"
                  className="h-8 w-8 object-contain"
                />
                <div className="min-w-0 flex-1">
                  <label className={labelClass}>Upload a new badge</label>
                  <input
                    name="badgeImageFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Site icon</h3>
              <div className="flex items-center gap-5">
                {content.site_icon && (
                  <img
                    src={content.site_icon}
                    alt="Current site icon"
                    className="h-12 w-12 rounded-lg border border-white/10 bg-[#1C1C1E] object-contain"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <label className={labelClass}>Upload a browser tab icon</label>
                  <input
                    name="siteIconFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon,.ico"
                    className="block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                  />
                  <p className="mt-2 text-xs text-[#626269]">Square PNG, WEBP or ICO recommended</p>
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <label className={labelClass}>About</label>
              <textarea name="about" className={`${inputClass} min-h-32 resize-y`} defaultValue={content.about} />
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Discord icon</h3>
              <div className="flex items-center gap-5">
                {content.discord_icon && (
                  <img src={content.discord_icon} alt="Current Discord icon" className="h-8 w-8 object-contain" />
                )}
                <div className="min-w-0 flex-1">
                  <label className={labelClass}>Upload a new Discord icon</label>
                  <input
                    name="discordIconFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Payment method icons</h3>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <img
                      src={content.payment_methods?.find(method => method.name === 'CashApp')?.icon || defaultContent.payment_methods.find(method => method.name === 'CashApp').icon}
                      alt="CashApp"
                      className="h-9 w-9 rounded-lg object-contain"
                    />
                    <span className="text-sm">CashApp</span>
                  </div>
                  <label className={labelClass}>Upload CashApp icon</label>
                  <input
                    name="cashAppIconFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                  />
                </div>
                <div>
                  <div className="mb-3 flex items-center gap-3">
                    <img
                      src={content.payment_methods?.find(method => method.name === 'Robux')?.icon || defaultContent.payment_methods.find(method => method.name === 'Robux').icon}
                      alt="Robux"
                      className="h-9 w-9 rounded-lg object-contain"
                    />
                    <span className="text-sm">Robux</span>
                  </div>
                  <label className={labelClass}>Upload Robux icon</label>
                  <input
                    name="robuxIconFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Discord username</label>
                <input name="discord_username" className={inputClass} defaultValue={content.discord_username} />
              </div>
              <div>
                <label className={labelClass}>Discord link</label>
                <input name="discord_link" className={inputClass} defaultValue={content.discord_link} />
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Background music</h3>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Music URL</label>
                  <input name="music_url" className={inputClass} defaultValue={content.music_url} placeholder="Audio URL or upload a file below" />
                  <label className="mt-3 block cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.025] p-4 text-center transition hover:bg-white/[0.06]">
                    <span className="text-sm text-[#F5F5F7]">Choose background music</span>
                    <span className="mt-1 block text-xs text-[#8E8E93]">MP3, WAV, OGG, M4A</span>
                    <input name="musicFile" type="file" accept="audio/*" className="mt-3 block w-full text-xs text-[#8E8E93] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white" />
                  </label>
                </div>
                <div>
                  <label className={labelClass}>Music volume (0–100)</label>
                  <input name="music_volume" type="number" min="0" max="100" className={inputClass} defaultValue={content.music_volume} />
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Pricing</h3>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className={labelClass}>Custom UI minimum</label>
                  <input name="pricing_custom_min" type="number" className={inputClass} defaultValue={content.pricing_custom_min} />
                </div>
                <div>
                  <label className={labelClass}>Custom UI maximum</label>
                  <input name="pricing_custom_max" type="number" className={inputClass} defaultValue={content.pricing_custom_max} />
                </div>
                <div>
                  <label className={labelClass}>Imported UI price</label>
                  <input name="pricing_imported" type="number" className={inputClass} defaultValue={content.pricing_imported} />
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <h3 className="mb-4 text-sm font-medium">Commission slots</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Open slots</label>
                  <input name="slots_open" type="number" min="0" className={inputClass} defaultValue={content.slots_open ?? 0} />
                </div>
                <div>
                  <label className={labelClass}>Total slots (0 hides this)</label>
                  <input name="slots_total" type="number" min="0" className={inputClass} defaultValue={content.slots_total ?? 0} />
                </div>
              </div>
              {alertsConfigured && (
                <button
                  type="button"
                  className={`${secondaryClass} mt-4`}
                  disabled={testingAlert}
                  onClick={async () => {
                    setTestingAlert(true);
                    setTestResult('');
                    try {
                      setTestResult(`Test sent. ${describeSend(await sendCommissionAlert(true))}`);
                    } catch (error) {
                      setTestResult(`Test notification failed: ${error.message}`);
                    }
                    setTestingAlert(false);
                  }}
                >
                  {testingAlert ? 'Sending...' : 'Send test notification'}
                </button>
              )}
              {testResult && (
                <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-3 text-sm text-[#C7C7CC]">
                  {testResult}
                </div>
              )}
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <label className={labelClass}>FAQ: question on one line, answer under it, blank line between questions. Empty hides the tab.</label>
              <textarea name="faq" className={`${inputClass} min-h-48 resize-y`} defaultValue={faqToText(content.faq)} />
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <button className={buttonClass} disabled={saving}>
                {saving ? 'Saving...' : 'Save website settings'}
              </button>
            </div>
          </form>
        )}

        <footer className="mt-12 flex items-center justify-between border-t border-white/[0.07] pt-5 text-xs text-[#626269]">
          <span>project larry.</span>
          <a href="/" className="transition hover:text-white">View portfolio ↗</a>
        </footer>
      </div>
    </main>
  );
}
