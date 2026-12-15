"use client";
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface VerifySuccessViewProps {
  onDashboard: () => void;
}

export default function VerifySuccessView({ onDashboard }: VerifySuccessViewProps) {
  return (
    <>
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[16px] bg-[#16A34A]/10 border border-[#16A34A]/25 text-[#16A34A]">
        <CheckCircle2 className="w-8 h-8" />
      </div>
      <h1 className="text-xl font-extrabold text-[#11183F] mb-2">Email Verified</h1>
      <p className="text-sm text-[#64748B] mb-6 font-medium">
        Your email has been successfully verified. You can now access all features.
      </p>
      <Button onClick={onDashboard} variant="primary" fullWidth>
        Go to Dashboard
      </Button>
    </>
  );
}
