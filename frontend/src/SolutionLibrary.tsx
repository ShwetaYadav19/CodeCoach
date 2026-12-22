import { useEffect, useState } from 'react';
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import { BookOpen, LogIn, LogOut, Save, X } from 'lucide-react';

type SavedSolution = {
  id: string;
  problem_title: string;
  code: string;
  notes: string | null;
  status: string | null;
  created_at: string;
};

type Props = {
  apiBase: string;
  code: string;
  problemTitle: string;
  statement: string;
  onLoadCode: (code: string) => void;
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase: SupabaseClient | null = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

export default function SolutionLibrary({ apiBase, code, problemTitle, statement, onLoadCode }: Props) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [solutions, setSolutions] = useState<SavedSolution[]>([]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function request(path: string, method: 'GET' | 'POST', payload?: unknown) {
    if (!session) throw new Error('Please sign in first.');
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');
    return data;
  }

  async function loadSolutions() {
    if (!session) return;
    setLoading(true);
    setError('');
    try {
      const data = await request('/api/solutions', 'GET');
      setSolutions(Array.isArray(data.solutions) ? data.solutions : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load saved solutions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open && session) void loadSolutions();
  }, [open, session]);

  async function signIn() {
    if (!supabase) {
      setError('Authentication is not configured yet. Add the Supabase frontend environment variables and deploy.');
      return;
    }
    setError('');
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href },
    });
    if (authError) setError(authError.message);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setSolutions([]);
    setMessage('');
  }

  async function saveSolution() {
    if (!session) return;
    if (!code.trim() || !problemTitle.trim()) {
      setError('Generate a problem scaffold and add your solution before saving.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await request('/api/solutions', 'POST', {
        problemTitle,
        statement,
        code,
        notes,
        status: 'saved',
      });
      setNotes('');
      setMessage('Solution saved. Your previous attempts are kept as separate entries.');
      await loadSolutions();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save solution.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button className="ghost library-trigger" onClick={() => setOpen(true)}><BookOpen size={15} /> My Solutions</button>
      {open && (
        <div className="library-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="library-modal" role="dialog" aria-modal="true" aria-labelledby="library-title">
            <div className="library-heading">
              <div><h2 id="library-title">My Solution Library</h2><p>Save attempts and revisit your Java solutions.</p></div>
              <button className="icon-button" aria-label="Close" onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
            {!session ? (
              <div className="library-signin">
                <BookOpen size={34} />
                <h3>Your personal coding notebook</h3>
                <p>Practising and running code stays free without an account. Sign in only when you want to save solutions.</p>
                <button className="primary" onClick={signIn}><LogIn size={16} /> Continue with Google</button>
                {!supabase && <small>Supabase setup is required before Google sign-in can be enabled.</small>}
              </div>
            ) : (
              <>
                <div className="signed-in-row">
                  <span>Signed in as {session.user.email}</span>
                  <button className="ghost" onClick={signOut}><LogOut size={14} /> Sign out</button>
                </div>
                <div className="save-current">
                  <h3>Save current attempt</h3>
                  <p>{problemTitle || 'No problem scaffold generated yet'}</p>
                  <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional notes: approach, complexity, mistakes to revisit…" rows={3} />
                  <button className="primary" onClick={saveSolution} disabled={loading || !problemTitle || !code.trim()}><Save size={15} /> Save this attempt</button>
                </div>
                <div className="saved-list-heading"><h3>Previous attempts</h3><button className="ghost" onClick={loadSolutions} disabled={loading}>Refresh</button></div>
                {loading && <p className="library-muted">Loading…</p>}
                {!loading && solutions.length === 0 && <p className="library-muted">No saved solutions yet. Save your first attempt above.</p>}
                <div className="saved-solutions">
                  {solutions.map((item) => (
                    <article className="saved-solution" key={item.id}>
                      <div><strong>{item.problem_title}</strong><time>{new Date(item.created_at).toLocaleString()}</time></div>
                      {item.notes && <p>{item.notes}</p>}
                      <button className="ghost" onClick={() => { onLoadCode(item.code); setMessage('Solution loaded into the editor.'); }}>Load into editor</button>
                    </article>
                  ))}
                </div>
              </>
            )}
            {message && <div className="library-success">{message}</div>}
            {error && <div className="error library-error">{error}</div>}
          </section>
        </div>
      )}
    </>
  );
}
