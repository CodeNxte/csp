import React from "react";

export function CanvasBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="absolute -top-40 -left-32 h-[540px] w-[540px] rounded-full bg-[#3185F6]/[0.045] blur-[120px] will-change-transform animate-aurora-drift"
        style={{
          maskImage: "radial-gradient(circle, black 10%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 72%)",
        }}
      />
      <div
        className="absolute top-1/4 -right-36 h-[560px] w-[560px] rounded-full bg-[#7138E8]/[0.045] blur-[120px] will-change-transform animate-aurora-drift [animation-delay:-9s]"
        style={{
          maskImage: "radial-gradient(circle, black 10%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 72%)",
        }}
      />
      <div
        className="absolute -bottom-24 left-1/3 h-[460px] w-[460px] rounded-full bg-[#D94FEA]/[0.035] blur-[120px] will-change-transform animate-aurora-drift [animation-delay:-15s]"
        style={{
          maskImage: "radial-gradient(circle, black 10%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 72%)",
        }}
      />
    </div>
  );
}

export default CanvasBackdrop;
