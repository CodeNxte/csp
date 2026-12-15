import Image from "next/image";
import { cn } from "@/lib/cn";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type PresenceStatus = "online" | "away" | "busy" | "offline";

const GRADIENTS = [
  "from-[#2563EB] to-[#6D28D9]",
  "from-[#6D28D9] to-[#D946EF]",
  "from-[#2563EB] to-[#8B5CF6]",
  "from-[#16A34A] to-[#2563EB]",
  "from-[#8B5CF6] to-[#D946EF]",
];

const SIZES: Record<AvatarSize, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

const STATUS_COLORS: Record<PresenceStatus, string> = {
  online: "bg-success",
  away: "bg-warning",
  busy: "bg-danger",
  offline: "bg-muted",
};

const RING = "ring-2 ring-white";

function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function StatusDot({ status }: { status: PresenceStatus }) {
  return (
    <span
      className={cn("absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white", STATUS_COLORS[status])}
      aria-label={status}
    />
  );
}

export interface AvatarProps {
  name?: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
  status?: PresenceStatus;
}

export function Avatar({ name = "?", src, size = "md", className, status }: AvatarProps) {
  if (src) {
    return (
      <span className={cn("relative inline-block", className)}>
        <Image
          src={src}
          alt={name}
          width={64}
          height={64}
          className={cn("rounded-full object-cover", SIZES[size], RING)}
        />
        {status && <StatusDot status={status} />}
      </span>
    );
  }

  const gradientIndex = (name || "").length % GRADIENTS.length;
  return (
    <span className={cn("relative inline-block", className)}>
      <span
        aria-hidden
        className={cn(
          "flex items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white",
          GRADIENTS[gradientIndex],
          SIZES[size],
          RING,
        )}
      >
        {initialsOf(name) || "?"}
      </span>
      <span className="sr-only">{name}</span>
      {status && <StatusDot status={status} />}
    </span>
  );
}

export default Avatar;
