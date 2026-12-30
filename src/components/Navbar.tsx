import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Trophy, Tv, Smartphone, Users, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UserRole } from '../store/useClubStore';

interface NavbarProps {
  user: User | null;
  userRole: UserRole;
  isFirebaseConfigured: boolean;
  onSwitchRole: (role: UserRole) => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function Navbar({
  user,
  userRole,
  isFirebaseConfigured,
  onSwitchRole,
  onSignInEmail,
  onSignInGoogle,
  onSignOut,
}: NavbarProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authErr, setAuthErr] = useState('');

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    try {
      await onSignInEmail(email, password);
      setShowAuthModal(false);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Sign-in failed');
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-display font-bold uppercase tracking-wider transition ${
      isActive
        ? 'bg-[#DFB44D] text-[#0D1526] shadow-lg shadow-[#DFB44D]/25'
        : 'text-slate-200 hover:bg-white/10'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#DFB44D]/30 bg-[#0D1526]/95 backdrop-blur-md">
        <div className="gold-trim-bar h-1 w-full" />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <NavLink to="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Al Qaim CC Mahnianwala"
              className="h-11 w-11 rounded-lg object-contain drop-shadow-[0_0_8px_rgba(223,180,77,0.45)]"
            />
            <div>
              <div className="font-display text-sm font-black uppercase tracking-wider text-[#DFB44D] sm:text-base">
                Al Qaim CC
              </div>
              <div className="text-[11px] font-medium uppercase tracking-widest text-slate-300">
                Mahnianwala • Broadcast &amp; Stats Hub
              </div>
            </div>
          </NavLink>

          <nav className="flex flex-wrap items-center gap-1.5">
            <NavLink to="/players" className={linkClass}>
              <Users className="h-3.5 w-3.5" />
              Players
            </NavLink>
            <NavLink to="/matches" className={linkClass}>
              <Trophy className="h-3.5 w-3.5" />
              Matches
            </NavLink>
            <NavLink to="/scorer" className={linkClass}>
              <Smartphone className="h-3.5 w-3.5" />
              Scorer
            </NavLink>
            <NavLink to="/overlay" className={linkClass}>
              <Tv className="h-3.5 w-3.5" />
              Overlay
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            {(!isFirebaseConfigured || user) && (
              <select
                value={userRole}
                onChange={(e) => void onSwitchRole(e.target.value as UserRole)}
                title="Active Role"
                className="rounded-lg border border-[#DFB44D]/40 bg-[#182642] px-2 py-1 text-[11px] font-bold uppercase text-[#DFB44D] outline-none"
              >
                <option value="scorer">Role: Scorer</option>
                <option value="admin">Role: Admin</option>
              </select>
            )}

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                isFirebaseConfigured
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isFirebaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {isFirebaseConfigured ? 'Firebase Sync' : 'Local Sync'}
            </span>

            {isFirebaseConfigured &&
              (user ? (
                <button
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">{user.email || 'Signed In'}</span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D61F26] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-700"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Login
                </button>
              ))}
          </div>
        </div>
      </header>

      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#DFB44D]/40 bg-[#182642] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold uppercase text-[#DFB44D]">
                Club Scorer / Admin Login
              </h2>
              <button
                onClick={() => setShowAuthModal(false)}
                className="text-sm text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            {authErr && (
              <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/15 p-2.5 text-xs text-red-200">
                {authErr}
              </div>
            )}
            <form onSubmit={handleEmailLogin} className="space-y-3">
              <input
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white outline-none focus:border-[#DFB44D]"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0D1526] px-3 py-2 text-sm text-white outline-none focus:border-[#DFB44D]"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#DFB44D] py-2 font-display text-xs font-extrabold uppercase tracking-wider text-[#0D1526] hover:bg-[#FFE082]"
              >
                Sign In with Email
              </button>
            </form>
            <div className="my-3 text-center text-xs text-slate-400">or</div>
            <button
              onClick={() => {
                setAuthErr('');
                onSignInGoogle()
                  .then(() => setShowAuthModal(false))
                  .catch((err) => setAuthErr(err instanceof Error ? err.message : 'Google Sign-In failed'));
              }}
              className="w-full rounded-lg border border-white/20 bg-white/10 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/20"
            >
              Continue with Google
            </button>
          </div>
        </div>
      )}
    </>
  );
}
