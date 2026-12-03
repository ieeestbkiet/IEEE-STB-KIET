'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';

export default function FormsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/forms');
  }, [router]);

  return (
    <AdminLayout>
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center">
        <Loader2 className="w-7 h-7 animate-spin text-ieee-blue mb-3" />
        <p className="text-xs font-semibold text-slate-500">Opening Forms &amp; Registrations...</p>
      </div>
    </AdminLayout>
  );
}
