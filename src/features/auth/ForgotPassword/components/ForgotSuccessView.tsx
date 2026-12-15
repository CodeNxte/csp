"use client";
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ForgotSuccessViewProps {
  /** Address the reset link was sent to, when known. */
  email?: string;
  onBackToLogin: () => void;
}

export default function ForgotSuccessView({ email, onBackToLogin }: ForgotSuccessViewProps) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#EFF6FF] border border-[#C7D9FF] text-[#2563EB]">
        <Send className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-extrabold text-[#11183F]">Check your inbox</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#64748B] font-medium">
        We&apos;ve sent a secure reset link to <span className="font-semibold text-[#11183F]">{email || 'your email'}</span>.
        It expires in 30 minutes.
      </p>
      <Button variant="primary" fullWidth className="mt-6" onClick={onBackToLogin}>
        Back to login
      </Button>
    </div>
  );
}
