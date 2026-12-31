import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isFirebaseConfigured } from '@/lib/firebase';
import { Button } from '@/components/ui/Button';

export function AdminLoginPage() {
  const { user, isAdmin, signInAdmin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user && isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signInAdmin(email, password);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-surface px-4" dir="rtl">
      <div className="w-full max-w-md border border-brand-border bg-brand-canvas p-8 shadow-subtle">
        <div className="mb-6 text-center">
          <Lock className="mx-auto h-7 w-7 text-brand-gold-accessible" />
          <h1 className="font-en-serif mt-3 text-2xl font-semibold tracking-[0.16em] text-brand-brown">
            MR PROTEIN
          </h1>
          <p className="mt-1 text-xs text-brand-taupe">بوابة الإدارة المحمية</p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-4 border border-brand-warning bg-brand-warning/10 p-3 text-xs text-brand-warning">
            تنبيه: متغيرات Firebase غير مهيأة بعد في البيئة الحالية.
          </div>
        )}

        {error && (
          <div className="mb-4 border border-brand-error bg-brand-error/10 p-3 text-xs text-brand-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-brown">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-brand-brown">كلمة المرور</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-[2px] border border-brand-border bg-brand-canvas px-3 text-sm"
            />
          </div>
          <Button type="submit" variant="primary" fullWidth disabled={submitting || !isFirebaseConfigured}>
            {submitting ? 'جاري التحقق...' : 'دخول الإدارة'}
          </Button>
        </form>
      </div>
    </div>
  );
}
