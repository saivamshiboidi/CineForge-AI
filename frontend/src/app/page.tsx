'use client';

import dynamic from 'next/dynamic';

const StudioShell = dynamic(() => import('@/components/StudioShell'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-screen items-center justify-center bg-[#0b0d12] text-sm text-gray-400">
      Initializing CineForge AI 3D Engine...
    </div>
  ),
});

export default function HomePage() {
  return <StudioShell />;
}
