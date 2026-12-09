// src/pages/AdminPage.tsx
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Plus, Trash2, Edit2, LogOut, KeyRound } from 'lucide-react';
import { AdminTheoryForm } from '../components/AdminTheoryForm';
import { AdminBlogForm } from '../components/AdminBlogForm';
import { AdminCharacterForm } from '../components/AdminCharacterForm';
import { Loading } from '../components/PageStatus';
import { useFirestore } from '../hooks/useFirestore';
import { usePageMeta } from '../hooks/usePageMeta';
import { ADMIN_FLAG_KEY } from '../hooks/useIsAdmin';
import {
  auth,
  authErrorMessage,
  changeAdminPassword,
  checkIsAdmin,
  onAuthStateChanged,
  sendAdminPasswordReset,
  signInAdmin,
  signOutAdmin,
  User,
} from '../firebaseAuth';
import { Theory, BlogPost, Character } from '../types';

const inputClass =
  'w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-gold outline-none';

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'notAdmin'; user: User }
  | { status: 'admin'; user: User };

export function AdminPage() {
  usePageMeta('Admin');
  const [authState, setAuthState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        localStorage.removeItem(ADMIN_FLAG_KEY);
        setAuthState({ status: 'signedOut' });
        return;
      }
      const admin = await checkIsAdmin(user).catch(() => false);
      if (admin) localStorage.setItem(ADMIN_FLAG_KEY, '1');
      else localStorage.removeItem(ADMIN_FLAG_KEY);
      setAuthState(admin ? { status: 'admin', user } : { status: 'notAdmin', user });
    });
  }, []);

  if (authState.status === 'loading') {
    return <div className="min-h-screen pt-20"><Loading label="Checking your wand..." /></div>;
  }

  if (authState.status !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
        <div className="bg-slate-800 p-8 rounded-xl shadow-lg max-w-md w-full text-center">
          <Lock className="h-10 w-10 text-gold mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-6 font-cinzel">Admin Login</h2>
          {authState.status === 'signedOut' ? (
            <LoginForm />
          ) : (
            <>
              <p className="text-slate-300 mb-4">
                <span className="text-white font-medium">{authState.user.email}</span> is not an admin.
              </p>
              <p className="text-slate-400 text-sm mb-2">To make this account an admin, the project owner adds a document with this ID to the <code className="text-gold">admins</code> collection in Firestore:</p>
              <code className="block bg-slate-900 text-gold text-sm rounded-lg px-3 py-2 mb-6 break-all select-all">{authState.user.uid}</code>
              <button
                onClick={() => signOutAdmin()}
                className="w-full bg-slate-700 text-white py-2 rounded-lg font-medium hover:bg-slate-600 transition-colors"
              >
                Sign out
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return <AdminDashboard user={authState.user} />;
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signInAdmin(email, password);
    } catch (err) {
      setError(authErrorMessage(err));
    }
    setBusy(false);
  };

  const handleForgot = async () => {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Type your email above first, then click "Forgot password?".');
      return;
    }
    try {
      await sendAdminPasswordReset(email);
      setNotice(`If ${email.trim()} is an admin account, a reset link is on its way. Check your inbox and spam.`);
    } catch (err) {
      setError(authErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleLogin} className="space-y-4 text-left">
      <input
        type="email"
        placeholder="Email"
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={inputClass}
        required
      />
      <input
        type="password"
        placeholder="Password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
        required
      />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      {notice && <p className="text-green-400 text-sm">{notice}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full bg-gold text-slate-900 py-2 rounded-lg font-bold hover:bg-yellow-500 transition-colors disabled:opacity-50"
      >
        {busy ? 'Opening...' : 'Enter the Chamber'}
      </button>
      <button type="button" onClick={handleForgot} className="w-full text-sm text-slate-400 hover:text-gold">
        Forgot password?
      </button>
    </form>
  );
}

function ChangePasswordForm({ user }: { user: User }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmNext, setConfirmNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDone(false);
    if (next.length < 6) return setError('The new password must be at least 6 characters.');
    if (next !== confirmNext) return setError('The two new passwords don\'t match.');
    if (next === current) return setError('The new password is the same as the current one.');
    setBusy(true);
    try {
      await changeAdminPassword(user, current, next);
      setCurrent('');
      setNext('');
      setConfirmNext('');
      setDone(true);
    } catch (err) {
      setError(authErrorMessage(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Lets password managers save the new password for the right account */}
      <input type="email" autoComplete="username" value={user.email || ''} readOnly hidden />
      <input
        type="password"
        placeholder="Current password"
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        className={inputClass}
        required
      />
      <input
        type="password"
        placeholder="New password (at least 6 characters)"
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        className={inputClass}
        required
      />
      <input
        type="password"
        placeholder="Repeat new password"
        autoComplete="new-password"
        value={confirmNext}
        onChange={(e) => setConfirmNext(e.target.value)}
        className={inputClass}
        required
      />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      {done && <p className="text-green-400 text-sm">Password changed. Use the new one next time you sign in.</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full bg-gold text-slate-900 py-2 rounded-lg font-bold hover:bg-yellow-500 transition-colors disabled:opacity-50"
      >
        {busy ? 'Changing...' : 'Change password'}
      </button>
    </form>
  );
}

function AdminDashboard({ user }: { user: User }) {
  const [activeTab, setActiveTab] = useState<'theories' | 'blogs' | 'characters'>('theories');
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const { items: theories, add: addTheory, update: updateTheory, remove: deleteTheory } = useFirestore<Theory>('theories');
  const { items: blogs, add: addBlog, update: updateBlog, remove: deleteBlog } = useFirestore<BlogPost>('blogs');
  const { items: characters, add: addCharacter, update: updateCharacter, remove: deleteCharacter } = useFirestore<Character>('characters');

  // Saving can fail (e.g. lost connection); keep the form open and say so.
  const save = async (action: () => Promise<void>) => {
    try {
      await action();
      resetForm();
    } catch (error) {
      console.error('Save failed:', error);
      alert('Could not save. Check your connection and try again.');
    }
  };

  const handleTheorySubmit = (data: any) => save(() =>
    editItem ? updateTheory(editItem.id, data) : addTheory({ ...data, likes: 0 }));

  const handleBlogSubmit = (data: any) => save(() =>
    editItem ? updateBlog(editItem.id, data) : addBlog({ ...data, views: 0, likes: 0 }));

  const handleCharacterSubmit = (data: any) => save(() =>
    editItem ? updateCharacter(editItem.id, data) : addCharacter(data));

  const resetForm = () => {
    setIsAdding(false);
    setIsEditing(false);
    setEditItem(null);
  };

  const handleDelete = async (id: string, type: 'theory' | 'blog' | 'character') => {
    if (!confirm(`Delete this ${type}?`)) return;
    try {
      if (type === 'theory') await deleteTheory(id);
      else if (type === 'blog') await deleteBlog(id);
      else await deleteCharacter(id);
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Could not delete. Check your connection and try again.');
    }
  };

  const currentItems = activeTab === 'theories' ? theories : activeTab === 'blogs' ? blogs : characters;

  return (
    <div className="min-h-screen pt-20 pb-12 px-4 bg-slate-900 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white font-cinzel">Admin Dashboard</h1>
          <div className="mt-3 flex items-center justify-center gap-3 text-sm text-slate-400">
            <span>Signed in as {user.email}</span>
            <button onClick={() => setShowPasswordForm(v => !v)} className="flex items-center gap-1 text-gold hover:text-white">
              <KeyRound className="h-4 w-4" /> Change password
            </button>
            <button onClick={() => signOutAdmin()} className="flex items-center gap-1 text-gold hover:text-white">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </motion.div>

        {showPasswordForm && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md mx-auto mb-8 bg-slate-800 p-6 rounded-xl border border-slate-700"
          >
            <h2 className="text-xl font-bold text-white font-cinzel mb-4 text-center">Change Password</h2>
            <ChangePasswordForm user={user} />
          </motion.div>
        )}

        <div className="flex flex-wrap justify-center gap-4 mb-8">
          <button onClick={() => setActiveTab('theories')} className={`px-6 py-2 rounded-full font-medium transition-colors ${activeTab === 'theories' ? 'bg-gold text-slate-900' : 'bg-slate-800 text-white hover:bg-slate-700'}`}>
            Theories
          </button>
          <button onClick={() => setActiveTab('blogs')} className={`px-6 py-2 rounded-full font-medium transition-colors ${activeTab === 'blogs' ? 'bg-gold text-slate-900' : 'bg-slate-800 text-white hover:bg-slate-700'}`}>
            Blogs
          </button>
          <button onClick={() => setActiveTab('characters')} className={`px-6 py-2 rounded-full font-medium transition-colors ${activeTab === 'characters' ? 'bg-gold text-slate-900' : 'bg-slate-800 text-white hover:bg-slate-700'}`}>
            Characters
          </button>
        </div>

        <button 
          onClick={() => { setIsAdding(true); setIsEditing(false); setEditItem(null); }} 
          className="mb-6 flex items-center space-x-2 bg-gold text-slate-900 px-6 py-2 rounded-lg font-bold hover:bg-yellow-500 transition-colors mx-auto block"
        >
          <Plus className="h-4 w-4" />
          <span>Add New {activeTab === 'characters' ? 'Character' : activeTab === 'blogs' ? 'Blog' : 'Theory'}</span>
        </button>

        {(isAdding || isEditing) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            {activeTab === 'theories' ? (
              <AdminTheoryForm onSubmit={handleTheorySubmit} onCancel={resetForm} initialData={editItem} />
            ) : activeTab === 'blogs' ? (
              <AdminBlogForm onSubmit={handleBlogSubmit} onCancel={resetForm} initialData={editItem} />
            ) : (
              <AdminCharacterForm onSubmit={handleCharacterSubmit} onCancel={resetForm} initialData={editItem} />
            )}
          </motion.div>
        )}

        <div className="overflow-x-auto bg-slate-800 rounded-xl border border-slate-700 mt-8">
          <table className="min-w-full divide-y divide-slate-700">
            <thead className="bg-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-300">
                  {activeTab === 'characters' ? 'Name' : 'Title'}
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-300">
                  {activeTab === 'characters' ? 'House' : activeTab === 'blogs' ? 'Category' : 'Author'}
                </th>
                <th className="px-6 py-3 text-right text-sm font-medium text-slate-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {currentItems.map((item: any) => (
                <tr key={item.id} className="hover:bg-slate-700 transition-colors">
                  <td className="px-6 py-4 text-white">{item.name || item.title}</td>
                  <td className="px-6 py-4 text-slate-300">{item.house || item.category || item.author}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => { setEditItem(item); setIsEditing(true); setIsAdding(false); }} className="text-blue-400 hover:text-blue-300">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(item.id, activeTab === 'characters' ? 'character' : activeTab === 'blogs' ? 'blog' : 'theory')} className="text-red-400 hover:text-red-300">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {currentItems.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-slate-500">
                    No {activeTab} yet. Add one!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}