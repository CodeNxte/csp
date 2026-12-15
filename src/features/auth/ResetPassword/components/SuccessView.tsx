"use client";
import { CheckCircle2 } from 'lucide-react';

export default function SuccessView() {
  return (
    <div className="text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#16A34A]/10 border border-[#16A34A]/25 text-[#16A34A]">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-extrabold text-[#11183F]">Password updated!</h1>
      <p className="mt-2 text-sm text-[#64748B] font-medium">Redirecting you to sign in...</p>
    </div>
  );
}
