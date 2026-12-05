'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { ActiveFormsSection } from '../../components/ActiveFormsSection';

const FormsContent: React.FC = () => {
  const params = useSearchParams();
  const slug = params.get('form') || params.get('slug') || undefined;
  return <ActiveFormsSection embedded={false} preferredSlug={slug} />;
};

export default function PublicFormsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex justify-center bg-[#e8edf5] min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-ieee-blue" />
        </div>
      }
    >
      <FormsContent />
    </Suspense>
  );
}
