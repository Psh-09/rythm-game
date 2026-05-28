import React from 'react';

export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-5 bg-slate-950">
      <div className="w-14 h-14 border-4 border-violet-900 border-t-violet-500 rounded-full animate-spin" />
      <div className="text-xl font-bold text-white">로딩 중...</div>
    </div>
  );
}
