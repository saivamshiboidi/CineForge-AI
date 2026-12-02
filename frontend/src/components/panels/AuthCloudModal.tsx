'use client';

import React, { useEffect, useState } from 'react';
import { Cloud, FolderOpen, LogOut, Save, Trash2, User, X } from 'lucide-react';
import { getSupabaseBrowser, isSupabaseConfigured } from '@/lib/supabase';
import { useStudioStore } from '@/store/useStudioStore';

interface Props {
  open: boolean;
  onClose: () => void;
  userEmail: string | null;
  userId: string | null;
  onAuthChange: (user: { id: string; email: string } | null) => void;
}

interface CloudProjectRow {
  id: string;
  title: string;
  workflow: string;
  updated_at: string;
  scene_graph: unknown;
}

export default function AuthCloudModal({
  open,
  onClose,
  userEmail,
  userId,
  onAuthChange,
}: Props) {
  const project = useStudioStore((s) => s.project);
  const exportProjectJson = useStudioStore((s) => s.exportProjectJson);
  const loadProjectJson = useStudioStore((s) => s.loadProjectJson);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [cloudProjects, setCloudProjects] = useState<CloudProjectRow[]>([]);
  const [busy, setBusy] = useState(false);

  const fetchCloudProjects = async () => {
    const sb = getSupabaseBrowser();
    if (!sb || !userId) return;
    const { data } = await sb
      .from('projects')
      .select('id, title, workflow, updated_at, scene_graph')
      .order('updated_at', { ascending: false });
    if (data) setCloudProjects(data as CloudProjectRow[]);
  };

  useEffect(() => {
    if (open && userId) fetchCloudProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, userId]);

  if (!open) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseBrowser();
    if (!sb) return;
    setBusy(true);
    setMsg(null);
    const fn = isSignUp
      ? sb.auth.signUp({ email, password })
      : sb.auth.signInWithPassword({ email, password });
    const { data, error } = await fn;
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (data.user) {
      onAuthChange({ id: data.user.id, email: data.user.email || email });
      setMsg(isSignUp ? 'Account created & signed in!' : 'Signed in!');
    }
  };

  const handleSaveCloud = async () => {
    const sb = getSupabaseBrowser();
    if (!sb || !userId) return;
    setBusy(true);
    setMsg(null);
    const parsedGraph = JSON.parse(exportProjectJson());
    const { error } = await sb.from('projects').insert({
      owner_id: userId,
      title: project.title,
      workflow: project.workflow,
      scene_graph: parsedGraph,
    });
    setBusy(false);
    if (error) {
      setMsg(error.message);
    } else {
      setMsg('Saved to your private Supabase cloud!');
      fetchCloudProjects();
    }
  };

  const handleDeleteCloud = async (id: string) => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    await sb.from('projects').delete().eq('id', id);
    fetchCloudProjects();
  };

  const handleSignOut = async () => {
    const sb = getSupabaseBrowser();
    if (sb) await sb.auth.signOut();
    onAuthChange(null);
    setCloudProjects([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[#232a3b] bg-[#12161f] p-5 text-xs text-gray-200 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Cloud className="h-4 w-4 text-emerald-400" />
            5+ User Cloud Account (Supabase RLS)
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
            <p className="font-semibold">Supabase Free Tier Not Connected Yet</p>
            <p>
              To enable 5+ user logins and cloud saves at ₹0, add{' '}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>frontend/.env.local</code>{' '}
              and run <code>backend/supabase_schema.sql</code> (see <code>docs/DEPLOY_V1.md</code>).
            </p>
          </div>
        ) : !userId ? (
          <form onSubmit={handleAuth} className="space-y-3">
            <div>
              <label className="text-[11px] text-gray-400">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2.5 py-1.5 text-gray-200 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-gray-400">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2.5 py-1.5 text-gray-200 focus:border-blue-500 focus:outline-none"
              />
            </div>
            {msg && <div className="text-[11px] text-amber-300">{msg}</div>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded bg-blue-600 py-2 font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {isSignUp ? 'Create Beta Account' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="w-full text-center text-[11px] text-gray-400 hover:text-white"
            >
              {isSignUp ? 'Already have an account? Sign In' : 'Need a beta account? Sign Up'}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded bg-[#0b0d12] px-3 py-2">
              <span className="flex items-center gap-1.5 text-emerald-300">
                <User className="h-3.5 w-3.5" /> {userEmail}
              </span>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1 text-gray-400 hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>

            <button
              onClick={handleSaveCloud}
              disabled={busy}
              className="flex w-full items-center justify-center gap-1.5 rounded bg-emerald-600 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Save &ldquo;{project.title}&rdquo; to Cloud
            </button>

            {msg && <div className="text-[11px] text-emerald-300">{msg}</div>}

            <div className="border-t border-[#232a3b] pt-2">
              <div className="mb-1.5 font-semibold text-gray-400">
                Your Private Cloud Stories ({cloudProjects.length})
              </div>
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {cloudProjects.map((cp) => (
                  <div
                    key={cp.id}
                    className="flex items-center justify-between rounded border border-[#232a3b] bg-[#0b0d12] px-2.5 py-2"
                  >
                    <div className="truncate">
                      <div className="font-medium text-gray-200">{cp.title}</div>
                      <div className="text-[10px] text-gray-500">{cp.workflow}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          loadProjectJson(JSON.stringify(cp.scene_graph));
                          onClose();
                        }}
                        className="rounded bg-blue-600/20 px-2 py-1 text-blue-300 hover:bg-blue-600/30"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCloud(cp.id)}
                        className="text-gray-500 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {cloudProjects.length === 0 && (
                  <p className="text-[11px] text-gray-500">No cloud projects saved yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
