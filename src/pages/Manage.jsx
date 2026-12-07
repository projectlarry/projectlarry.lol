import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Manage() {
  const [session, setSession] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [message, setMessage] = useState('');

  async function loadProjects() {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('position', { ascending: true });
    if (error) setMessage(error.message);
    else setProjects(data || []);
    setLoading(false);
  }

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadProjects();
  }, [session]);

  async function login(event) {
    event.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error?.message || '');
  }

  async function saveProject(event) {
    event.preventDefault();
    const { error } = await supabase.from('projects').insert({
      title,
      description,
      image,
      position: projects.length
    });
    if (error) setMessage(error.message);
    else {
      setTitle('');
      setDescription('');
      setImage('');
      setMessage('Project saved.');
      loadProjects();
    }
  }

  async function deleteProject(id) {
    if (!confirm('Delete this project?')) return;
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) setMessage(error.message);
    else loadProjects();
  }

  if (!supabase) return <main className="manage-page"><h1>Supabase isn't configured</h1><p>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.</p></main>;

  if (!session) return (
    <main className="manage-page">
      <form className="manage-panel" onSubmit={login}>
        <h1>Project Larry</h1>
        <p>Admin login</p>
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button type="submit">Sign in</button>
        {message && <p>{message}</p>}
      </form>
    </main>
  );

  return (
    <main className="manage-page">
      <header className="manage-header">
        <div><h1>Project Larry</h1><p>Portfolio management</p></div>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </header>

      <section className="manage-panel">
        <h2>Add showcase</h2>
        <form onSubmit={saveProject}>
          <input placeholder="Project title" value={title} onChange={e => setTitle(e.target.value)} required />
          <textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
          <input placeholder="Image URL" value={image} onChange={e => setImage(e.target.value)} />
          <button type="submit">Add project</button>
        </form>
      </section>

      <section className="manage-panel">
        <h2>Showcases ({projects.length})</h2>
        {loading ? <p>Loading...</p> : projects.map(project => (
          <article className="manage-project" key={project.id}>
            <div>{project.image && <img src={project.image} alt="" />}<div><strong>{project.title}</strong><p>{project.description}</p></div></div>
            <button onClick={() => deleteProject(project.id)}>Delete</button>
          </article>
        ))}
      </section>
      {message && <p>{message}</p>}
    </main>
  );
}
