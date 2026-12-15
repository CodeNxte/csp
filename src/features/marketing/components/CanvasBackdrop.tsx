import React from "react";

export function CanvasBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-95"
        style={{ backgroundImage: 'url("/Image.png")' }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 10%, rgba(191,219,254,0.52), transparent 46%), radial-gradient(circle at 86% 12%, rgba(233,213,255,0.56), transparent 48%), radial-gradient(circle at 50% 92%, rgba(224,231,255,0.48), transparent 52%), linear-gradient(180deg, rgba(244,247,255,0.55) 0%, rgba(248,250,255,0.68) 100%)",
        }}
      />
    </div>
  );
}
