"use client";

import { cn } from "@/lib/cn";

export function RisingBarsWatermark({
  className,
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  const fill = light ? "rgba(255,255,255,0.28)" : "rgba(129,140,248,0.16)";
  const stroke = light ? "rgba(255,255,255,0.45)" : "rgba(139,92,246,0.24)";
  return (
    <svg
      viewBox="0 0 110 72"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <path
        d="M14 48 C36 42, 62 30, 88 12"
        stroke={stroke}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M78 10 L90 10 L89 22"
        stroke={stroke}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="14" y="54" width="14" height="16" rx="4" fill={fill} />
      <rect x="36" y="44" width="14" height="26" rx="4" fill={fill} />
      <rect x="58" y="34" width="14" height="36" rx="4" fill={fill} />
      <rect x="80" y="22" width="14" height="48" rx="4" fill={fill} />
    </svg>
  );
}

export function GiftCoinsArtwork({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 120" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="giftBox" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#D8D4FF" />
        </linearGradient>
        <linearGradient id="ribbon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id="coinGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Floating coins */}
      <circle cx="48" cy="58" r="14" fill="url(#coinGold)" opacity="0.92" />
      <circle cx="48" cy="58" r="9" stroke="#FFFBEB" strokeWidth="1.5" opacity="0.6" />
      <circle cx="192" cy="40" r="13" fill="url(#coinGold)" opacity="0.92" />
      <circle cx="176" cy="88" r="12" fill="url(#coinGold)" opacity="0.88" />
      {/* Sparkles */}
      <path d="M24 34 L27 26 L30 34 L38 37 L30 40 L27 48 L24 40 L16 37 Z" fill="#A855F7" opacity="0.65" />
      <path d="M168 18 L170 12 L172 18 L178 20 L172 22 L170 28 L168 22 L162 20 Z" fill="#F59E0B" opacity="0.8" />
      {/* Gift box body */}
      <rect x="82" y="44" width="76" height="66" rx="12" fill="url(#giftBox)" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="76" y="34" width="88" height="20" rx="8" fill="#FFFFFF" stroke="#E0E7FF" strokeWidth="1.5" />
      <rect x="112" y="34" width="16" height="76" fill="url(#ribbon)" />
      <rect x="82" y="68" width="76" height="12" fill="url(#ribbon)" opacity="0.85" />
      {/* Bow */}
      <ellipse cx="106" cy="26" rx="16" ry="11" transform="rotate(-18 106 26)" fill="url(#ribbon)" />
      <ellipse cx="134" cy="26" rx="16" ry="11" transform="rotate(18 134 26)" fill="#9333EA" />
      <circle cx="120" cy="30" r="7" fill="#7C3AED" />
    </svg>
  );
}

export function MegaphoneNetworkArtwork({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 150" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="megaBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="megaAccent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="76" r="56" fill="#EDE9FE" opacity="0.7" />
      {/* Peer bubbles */}
      <circle cx="144" cy="38" r="14" fill="#3B82F6" />
      <circle cx="144" cy="34" r="4.5" fill="#FFFFFF" />
      <path d="M136 46 C138 41, 150 41, 152 46" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

      <circle cx="156" cy="82" r="12" fill="#8B5CF6" />
      <circle cx="156" cy="79" r="3.8" fill="#FFFFFF" />
      <path d="M150 89 C152 85, 160 85, 162 89" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

      <circle cx="138" cy="118" r="11" fill="#6366F1" />
      <circle cx="138" cy="115" r="3.5" fill="#FFFFFF" />

      {/* Megaphone cone */}
      <path d="M36 74 L96 42 L106 104 L42 92 Z" fill="url(#megaBody)" stroke="#C7D2FE" strokeWidth="2" />
      <ellipse cx="101" cy="73" rx="11" ry="31" transform="rotate(-8 101 73)" fill="url(#megaAccent)" />
      <rect x="24" y="72" width="18" height="22" rx="6" transform="rotate(-12 24 72)" fill="url(#megaAccent)" />
      <path d="M46 92 L54 118 C55 122, 62 122, 64 117 L58 92 Z" fill="#4F46E5" />
    </svg>
  );
}

export function TrophyPodiumArtwork({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 120" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="goldCup" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="podium" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      {/* Laurel leaves */}
      <path d="M62 92 C46 72, 46 44, 62 24" stroke="#8B5CF6" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <path d="M158 92 C174 72, 174 44, 158 24" stroke="#8B5CF6" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      {/* Podium */}
      <rect x="52" y="88" width="38" height="24" rx="6" fill="#A5B4FC" />
      <rect x="90" y="74" width="42" height="38" rx="6" fill="url(#podium)" />
      <rect x="132" y="92" width="36" height="20" rx="6" fill="#C4B5FD" />
      {/* Cup */}
      <path d="M88 22 H134 V44 C134 58, 123 66, 111 66 C99 66, 88 58, 88 44 Z" fill="url(#goldCup)" />
      <path d="M88 28 C76 28, 76 48, 88 48" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
      <path d="M134 28 C146 28, 146 48, 134 48" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
      <rect x="105" y="64" width="12" height="10" fill="#D97706" />
      <circle cx="42" cy="40" r="4" fill="#F59E0B" />
      <circle cx="182" cy="36" r="4" fill="#A855F7" />
    </svg>
  );
}

export function TrophyScrollArtwork({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 120" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="achCup" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="scrollGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <path d="M58 96 C42 74, 42 46, 58 24" stroke="#8B5CF6" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <path d="M142 96 C158 74, 158 46, 142 24" stroke="#8B5CF6" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <path d="M76 22 H124 V48 C124 62, 113 72, 100 72 C87 72, 76 62, 76 48 Z" fill="url(#achCup)" />
      <path d="M76 30 C64 30, 64 50, 76 50" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
      <path d="M124 30 C136 30, 136 50, 124 50" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
      <rect x="94" y="72" width="12" height="16" fill="#D97706" />
      <rect x="76" y="88" width="48" height="14" rx="6" fill="#6366F1" />
      {/* Diploma scroll */}
      <g transform="rotate(-12 190 80)">
        <rect x="156" y="66" width="66" height="24" rx="12" fill="url(#scrollGrad)" stroke="#C4B5FD" strokeWidth="2" />
        <rect x="184" y="64" width="10" height="28" rx="4" fill="#8B5CF6" />
        <circle cx="189" cy="78" r="6" fill="#F59E0B" />
      </g>
    </svg>
  );
}

export function GradCapArtwork({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="capTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
      </defs>
      <polygon points="48,10 88,26 48,42 8,26" fill="url(#capTop)" />
      <path d="M24 33 V48 C24 54, 72 54, 72 48 V33" fill="#4338CA" />
      <line x1="80" y1="29" x2="80" y2="50" stroke="#A855F7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="52" r="4" fill="#C084FC" />
    </svg>
  );
}

export function ShieldMedalIcon({
  color,
  symbol,
  locked = false,
  size = "md",
}: {
  color: "purple" | "blue" | "emerald" | "amber" | "indigo" | "violet";
  symbol: string;
  locked?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const palette: Record<typeof color, [string, string, string]> = {
    purple: ["#8B5CF6", "#6D28D9", "#EDE9FE"],
    blue: ["#38BDF8", "#2563EB", "#DBEAFE"],
    emerald: ["#34D399", "#059669", "#D1FAE5"],
    amber: ["#FBBF24", "#EA580C", "#FEF3C7"],
    indigo: ["#6366F1", "#4338CA", "#E0E7FF"],
    violet: ["#C084FC", "#7C3AED", "#F3E8FF"],
  };
  const [c1, c2, rim] = palette[color];
  const dim = size === "sm" ? "h-12 w-12" : size === "lg" ? "h-20 w-20" : "h-16 w-16";

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center transition-transform duration-200",
        dim,
        locked && "opacity-65 saturate-75",
      )}
    >
      <svg viewBox="0 0 64 68" className="h-full w-full drop-shadow-[0_6px_12px_rgba(99,102,241,0.22)]">
        <defs>
          <linearGradient id={`sh-${color}-${symbol}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
        </defs>
        <path
          d="M32 3 L58 14 V34 C58 50, 46 60, 32 65 C18 60, 6 50, 6 34 V14 Z"
          fill={rim}
        />
        <path
          d="M32 7 L54 16.5 V34 C54 47.5, 44 56.2, 32 60.5 C20 56.2, 10 47.5, 10 34 V16.5 Z"
          fill={`url(#sh-${color}-${symbol})`}
        />
        <path
          d="M32 7 L54 16.5 V34 C54 47.5, 44 56.2, 32 60.5 Z"
          fill="rgba(255,255,255,0.12)"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-white font-extrabold text-lg select-none">
        {symbol}
      </span>
    </div>
  );
}
