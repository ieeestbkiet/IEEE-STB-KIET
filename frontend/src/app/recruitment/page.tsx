'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function RecruitmentRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return (
    <div className="py-24 bg-[#e8edf5] min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <Loader2 className="w-7 h-7 animate-spin text-ieee-blue mb-3" />
      <p className="text-xs font-semibold text-slate-600">Redirecting to Member Portal Login...</p>
    </div>
  );
}
