import React, { useState } from 'react';
import { Lock, ShieldAlert, ArrowRight } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { loginAdminDemo, type AdminSession } from '../../services/authService';

interface AdminLoginProps {
  onSuccess: (session: AdminSession) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginAdminDemo(username, password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSuccess(res.session);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-neutral-950 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-neutral-200 shadow-sm p-8">
        <div className="flex flex-col items-center text-center border-b border-neutral-200 pb-6">
          <Logo className="h-12 mb-3" />
          <span className="inline-flex items-center gap-1.5 bg-[#0E0E0E] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.16em] text-white uppercase">
            Admin Console · Demo Mode
          </span>
          <h1 className="mt-3 text-xl font-bold text-neutral-950">Sign in to THVIZN</h1>
          <p className="mt-1 text-xs text-neutral-500">
            Manage catalogue, variant inventory, orders, payments, and client support.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#FF2C2C]"
            >
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-700">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-950 focus:border-black focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-700">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border border-neutral-300 px-3.5 py-2.5 text-sm text-neutral-950 focus:border-black focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 bg-[#0E0E0E] py-3 text-xs font-bold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 transition-colors"
          >
            <Lock className="h-3.5 w-3.5" />
            Sign In
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="mt-6 border border-neutral-200 bg-[#FAF9F6] p-3.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between font-semibold text-neutral-900">
            <span>Demo Credentials</span>
            <button
              type="button"
              onClick={() => {
                setUsername('admin');
                setPassword('admin');
              }}
              className="text-[11px] underline hover:text-[#FF2C2C]"
            >
              Fill Demo
            </button>
          </div>
          <p className="text-neutral-600 font-mono text-[11px]">
            Username: <strong>admin</strong> · Password: <strong>admin</strong>
          </p>
          <p className="flex items-start gap-1.5 pt-1 text-[11px] text-neutral-500">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-neutral-700" />
            <span>
              Demo auth only. Production requires server-side password hashing, HttpOnly sessions,
              and API RBAC verification.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
