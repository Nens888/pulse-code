import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <Svg fill="currentColor" stroke="none" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11.1 2.55a1.5 1.5 0 0 1 1.8 0l8.3 6.4c.38.3.6.75.6 1.23v9.62a1.9 1.9 0 0 1-1.9 1.9h-4.15v-6.05a3.75 3.75 0 1 0-7.5 0v6.05H4.1a1.9 1.9 0 0 1-1.9-1.9V10.18c0-.48.22-.94.6-1.23l8.3-6.4Z"
      />
    </Svg>
  );
}

export function ChatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.9-.95L3 21l1.45-5.6A8.5 8.5 0 1 1 21 11.5Z" />
      <circle cx="8.4" cy="11.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15.6" cy="11.5" r="0.9" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function CompassIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z" />
    </Svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19 21v-1.8a4.2 4.2 0 0 0-4.2-4.2H9.2A4.2 4.2 0 0 0 5 19.2V21" />
      <circle cx="12" cy="7.5" r="4" />
    </Svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

/** Щит: админ-панель и права администратора. */
export function ShieldIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 5 6v5.5c0 4.4 2.9 8.1 7 9.5 4.1-1.4 7-5.1 7-9.5V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  );
}

/** Гаечный ключ: технические работы. */
export function WrenchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.5 6.5a4 4 0 0 0-5.2 5.2L4 17l3 3 5.3-5.3a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.3-.6-.6-2.3 2.5-2.7Z" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </Svg>
  );
}

export function MoreIcon(props: IconProps) {
  return (
    <Svg fill="currentColor" stroke="none" {...props}>
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </Svg>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m3.5 17 5-5 4 4 3-3 5 5" />
    </Svg>
  );
}

export function GifIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
      <text
        x="12"
        y="14.7"
        textAnchor="middle"
        fontSize="6.4"
        fontWeight="700"
        fontFamily="inherit"
        fill="currentColor"
        stroke="none"
      >
        GIF
      </text>
    </Svg>
  );
}

export function SmileIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.2 14.2a4.4 4.4 0 0 0 7.6 0" />
      <path d="M9 9.5h.01M15 9.5h.01" strokeWidth={2.4} />
    </Svg>
  );
}

export function ClipIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m20.5 11.5-8.7 8.7a5 5 0 0 1-7.1-7.1l9.2-9.2a3.34 3.34 0 0 1 4.7 4.7l-9.2 9.2a1.67 1.67 0 0 1-2.4-2.4l8.5-8.5" />
    </Svg>
  );
}

export function CommentIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.9-.95L3 21l1.45-5.6A8.5 8.5 0 1 1 21 11.5Z" />
    </Svg>
  );
}

export function RepostIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m17 2.5 4 4-4 4" />
      <path d="M3 11.5v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 21.5-4-4 4-4" />
      <path d="M21 12.5v1a4 4 0 0 1-4 4H3" />
    </Svg>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    </Svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5" />
      <path d="M12 3v13" />
    </Svg>
  );
}

export function PulseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2 12h4.3l1.9-4.7 3.5 9.4 2.4-6.2 1.4 2.5H22" />
    </Svg>
  );
}

export function SendIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </Svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Svg>
  );
}

export function LogoutIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.5 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4.5" />
      <path d="m16 16.5 4.5-4.5L16 7.5" />
      <path d="M20.5 12H9" />
    </Svg>
  );
}

/** Переключение между аккаунтами: две встречные стрелки. */
export function SwitchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8h13" />
      <path d="m14 4.5 3.5 3.5-3.5 3.5" />
      <path d="M20 16H7" />
      <path d="M10 12.5 6.5 16l3.5 3.5" />
    </Svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m9 18 6-6-6-6" />
    </Svg>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <Svg fill="currentColor" stroke="none" {...props}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5Z" />
    </Svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5 8.8 8.8 0 1 0 20.5 14.2Z" />
    </Svg>
  );
}

export function PumpkinIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 6.2c1.1-1.2 2.4-1.8 3.7-1.8" />
      <path d="M12 6.2c-3.5 0-6 3-6 7s2.5 7 6 7 6-3 6-7-2.5-7-6-7Z" />
      <path d="M12 6.2c-1.5 1.8-2.3 4.2-2.3 7s.8 5.2 2.3 7M12 6.2c1.5 1.8 2.3 4.2 2.3 7s-.8 5.2-2.3 7" />
      <path d="M9.7 11.4h.01M14.3 11.4h.01" strokeWidth={2.6} />
      <path d="m10.2 15 1.8-1 1.8 1-1.8 1.4Z" />
    </Svg>
  );
}

export function GhostIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 20V11a7 7 0 0 1 14 0v9l-2.2-1.6L14.5 20l-2.5-1.7L9.5 20 7.2 18.4 5 20Z" />
      <path d="M9.6 10.6h.01M14.4 10.6h.01" strokeWidth={2.6} />
      <path d="M10.5 14.4c.9.7 2.1.7 3 0" />
    </Svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m12 3 1.7 5.1L19 10l-5.3 1.9L12 17l-1.7-5.1L5 10l5.3-1.9Z" />
      <path d="M18.5 3.5v3M17 5h3M5.5 17.5v3M4 19h3" />
    </Svg>
  );
}

export function AiIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.2c.9 3.1 2 4.2 5.1 5.1-3.1.9-4.2 2-5.1 5.1-.9-3.1-2-4.2-5.1-5.1 3.1-.9 4.2-2 5.1-5.1Z" />
      <path d="M18.2 14.4c.5 1.7 1.1 2.3 2.8 2.8-1.7.5-2.3 1.1-2.8 2.8-.5-1.7-1.1-2.3-2.8-2.8 1.7-.5 2.3-1.1 2.8-2.8Z" />
      <path d="M5.6 14c.4 1.3.8 1.7 2.1 2.1-1.3.4-1.7.8-2.1 2.1-.4-1.3-.8-1.7-2.1-2.1 1.3-.4 1.7-.8 2.1-2.1Z" />
    </Svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="9" y="9" width="12" height="12" rx="2.5" />
      <path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5" />
    </Svg>
  );
}

export function StopIcon(props: IconProps) {
  return (
    <Svg fill="currentColor" stroke="none" {...props}>
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
    </Svg>
  );
}

export function TranslateIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 5h9M8.5 5v2c0 3-2 5.5-4.5 6.5" />
      <path d="M5 9c1.2 2.2 3.2 3.5 5.5 4" />
      <path d="m13 20 3.5-9 3.5 9" />
      <path d="M14.3 17h4.4" />
    </Svg>
  );
}

export function UserPlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M15 21v-1.8a4.2 4.2 0 0 0-4.2-4.2H6.2A4.2 4.2 0 0 0 2 19.2V21" />
      <circle cx="8.5" cy="7.5" r="4" />
      <path d="M19 8v6M16 11h6" />
    </Svg>
  );
}

export function UserCheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M15 21v-1.8a4.2 4.2 0 0 0-4.2-4.2H6.2A4.2 4.2 0 0 0 2 19.2V21" />
      <circle cx="8.5" cy="7.5" r="4" />
      <path d="m16.5 11.5 2 2 4-4.5" />
    </Svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </Svg>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
    </Svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m4.5 12.5 5 5 10-11" />
    </Svg>
  );
}

export function CobwebIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2 2v18M2 2h18" />
      <path d="M2 8c4 0 8 4 8 8M2 14c5 0 10 5 10 10" />
      <path d="M8 2c0 4 4 8 8 8M14 2c0 5 5 10 10 10" />
    </Svg>
  );
}

export function ComposeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
    </Svg>
  );
}

export function GripIcon(props: IconProps) {
  return (
    <Svg fill="currentColor" stroke="none" {...props}>
      <circle cx="9" cy="6" r="1.5" />
      <circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" />
      <circle cx="15" cy="18" r="1.5" />
    </Svg>
  );
}

export function ResetIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 5.5v5h5" />
      <path d="M4.2 10.5a8 8 0 1 1 1.4 6.4" />
    </Svg>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12h14" />
    </Svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function PinIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6Z" />
      <path d="M12 15v6" />
    </Svg>
  );
}

export function ReplyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.5 6 4 11.5 9.5 17" />
      <path d="M4 11.5h9.5a6 6 0 0 1 6 6V19" />
    </Svg>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 21V4" />
      <path d="M5 4h11l-1.5 4L16 12H5" />
    </Svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function ChevronUpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m6 15 6-6 6 6" />
    </Svg>
  );
}
