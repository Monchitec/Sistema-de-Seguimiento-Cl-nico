import { cn } from "@/lib/cn";
import { Badge } from "@/components/shared/ui/Badge";

function formatBedCode(bedNumber: string): string {
  return bedNumber.replace(/^cama\s+/i, "").trim() || bedNumber;
}

export function HospitalBedIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-4 w-5 shrink-0"
    >
      <path
        d="M3 5V15M21 8V15M3 13.5H21"
        stroke="#475569"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="4.5"
        y="7.8"
        width="4.5"
        height="3"
        rx="1.2"
        fill="#FFFFFF"
        stroke="#94A3B8"
        strokeWidth="0.9"
      />
      <rect
        x="4"
        y="10.4"
        width="16"
        height="2.6"
        rx="0.8"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="0.8"
      />
      <path
        d="M9.5 8.8C9.5 8.1 10.1 7.6 10.8 7.6H19.2C19.8 7.6 20.2 8.1 20.2 8.7V12.8H9.5V8.8Z"
        fill="#64748B"
      />
      <rect x="9.5" y="8.8" width="2.4" height="4" fill="#E2E8F0" />
      <circle cx="4.5" cy="16.5" r="1.5" fill="#334155" />
      <circle cx="19.5" cy="16.5" r="1.5" fill="#334155" />
    </svg>
  );
}

export function HospitalBedBadge({
  bedNumber,
  className,
}: {
  bedNumber: string;
  className?: string;
}) {
  return (
    <Badge
      variant="neutral"
      className={cn("text-foreground rounded-lg", className)}
    >
      <HospitalBedIcon />
      <span>{formatBedCode(bedNumber)}</span>
    </Badge>
  );
}
