// Iconos SVG propios de la tienda (sin librerías externas).
import type { SVGProps } from "react";

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function iconBase(size: number) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };
}

export function SearchIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function CartIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 7H6" />
      <circle cx="10" cy="20" r="1.2" />
      <circle cx="18" cy="20" r="1.2" />
    </svg>
  );
}

export function TruckIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M3 6h11v10H3z" />
      <path d="M14 9h4l3 3v4h-7z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17.5" cy="18" r="2" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function MenuIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function CloseIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </svg>
  );
}

export function LogoIcon({ size = 26, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} strokeWidth={1.6} {...props}>
      <path d="M9 18V5l10-2v13" />
      <circle cx="6.5" cy="18" r="2.6" />
      <circle cx="16.5" cy="16" r="2.6" />
    </svg>
  );
}

export function HeartIcon({
  size = 20,
  filled = false,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg {...iconBase(size)} fill={filled ? "currentColor" : "none"} {...props}>
      <path d="M20.8 5.8a5.2 5.2 0 0 0-7.4 0L12 7.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 22l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z" />
    </svg>
  );
}

export function StarIcon({
  size = 16,
  filled = false,
  ...props
}: IconProps & { filled?: boolean }) {
  return (
    <svg {...iconBase(size)} fill={filled ? "currentColor" : "none"} {...props}>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />
    </svg>
  );
}

export function GridIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </svg>
  );
}

export function ListIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <circle cx="4.5" cy="6" r="1" />
      <circle cx="4.5" cy="12" r="1" />
      <circle cx="4.5" cy="18" r="1" />
    </svg>
  );
}

export function FilterIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </svg>
  );
}

export function CheckIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m5 12 4 4 10-10" />
    </svg>
  );
}

export function ShieldIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function CreditCardIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  );
}

export function LockIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="4.5" y="10" width="15" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14v2" />
    </svg>
  );
}

export function PlaneIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M10.5 20.5 12 16l8-4.5 1.5-3.5-2-2-3.5 1.5L11.5 15l-4.5 1.5-2-2-1.5 2 3 3Z" />
      <path d="m8 16-4 4" />
    </svg>
  );
}

export function MapPinIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
      <circle cx="12" cy="11" r="2.2" />
    </svg>
  );
}

export function HomeIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m4 10 8-6 8 6" />
      <path d="M6 9.5V20h12V9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

export function GlobeIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.4 2.4 3.6 5.3 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.3-3.6-8.5s1.2-6.1 3.6-8.5Z" />
    </svg>
  );
}

export function HeadphonesIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="14" width="4" height="6" rx="1.5" />
      <rect x="17" y="14" width="4" height="6" rx="1.5" />
    </svg>
  );
}

export function MailIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function BellIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function CopyIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

export function PrintIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M7 9V4h10v5" />
      <rect x="4" y="9" width="16" height="7" rx="2" />
      <path d="M7 14h10v6H7z" />
    </svg>
  );
}

export function PackageIcon({ size = 22, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
      <path d="M4 7.5 12 12l8-4.5" />
      <path d="M12 12v9" />
    </svg>
  );
}

export function WrenchIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M14.5 6.5a4 4 0 0 0-5.4 5.4L4 17l3 3 5.1-5.1a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.5-2.5Z" />
    </svg>
  );
}

export function ReturnIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h9a6 6 0 0 1 0 12h-3" />
    </svg>
  );
}

export function CubeIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
      <path d="M4 7.5 12 12l8-4.5" />
      <path d="M12 12v9" />
    </svg>
  );
}

export function ImageIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-5-5-9 9" />
    </svg>
  );
}

export function Rotate360Icon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M3 4v4h4" />
      <path d="M12 8v4l2.5 1.5" />
    </svg>
  );
}

export function CenterViewIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M4 9V5a1 1 0 0 1 1-1h4" />
      <path d="M20 9V5a1 1 0 0 0-1-1h-4" />
      <path d="M4 15v4a1 1 0 0 0 1 1h4" />
      <path d="M20 15v4a1 1 0 0 1-1 1h-4" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

export function GamepadIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l1 4.6a2.4 2.4 0 0 1-4.2 2.1L15.5 15h-7l-2.2 2.3a2.4 2.4 0 0 1-4.2-2.1l1-4.6A4.5 4.5 0 0 1 7.5 7Z" />
      <path d="M7 11.5h3" />
      <path d="M8.5 10v3" />
      <circle cx="16" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="18" cy="13" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PlayIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
    </svg>
  );
}

export function PauseIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ExpandIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...iconBase(size)} {...props}>
      <path d="M9 4H4v5" />
      <path d="M15 4h5v5" />
      <path d="M9 20H4v-5" />
      <path d="M15 20h5v-5" />
    </svg>
  );
}
