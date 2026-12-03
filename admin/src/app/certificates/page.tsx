'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';

export default function RemovedCertificatesRedirectPage() {
  const router = useRouter();
  const { isSuperAdmin, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      router.replace(isSuperAdmin ? '/connect-team' : '/dashboard');
    }
  }, [isSuperAdmin, loading, router]);

  return (
    <AdminLayout>
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center">
        <Loader2 className="w-7 h-7 animate-spin text-ieee-blue mb-3" />
        <p className="text-xs font-semibold text-slate-500">Redirecting...</p>
      </div>
    </AdminLayout>
  );
}
