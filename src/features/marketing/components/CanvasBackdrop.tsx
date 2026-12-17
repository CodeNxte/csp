import React from "react";

export function CanvasBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full bg-[#3185F6]/10 blur-3xl" />
      <div className="absolute top-1/4 -right-28 h-[480px] w-[480px] rounded-full bg-[#7138E8]/10 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 h-[380px] w-[380px] rounded-full bg-[#D94FEA]/8 blur-3xl" />
    </div>
  );
}
