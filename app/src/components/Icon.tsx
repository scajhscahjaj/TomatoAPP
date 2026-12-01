import type { SVGProps } from "react";

export type IconName =
  | "home"
  | "receipt"
  | "chart"
  | "settings"
  | "plus"
  | "search"
  | "chevron-left"
  | "chevron-right"
  | "edit"
  | "trash"
  | "download"
  | "upload"
  | "database"
  | "shield"
  | "info"
  | "close"
  | "calendar"
  | "wallet"
  | "utensils"
  | "car"
  | "home"
  | "bag"
  | "sparkles"
  | "gamepad"
  | "heart"
  | "book"
  | "gift"
  | "more"
  | "basket"
  | "train"
  | "plane"
  | "fuel"
  | "wrench"
  | "bolt"
  | "wifi"
  | "sofa"
  | "shirt"
  | "device"
  | "phone"
  | "scissors"
  | "paw"
  | "package"
  | "ticket"
  | "play"
  | "activity"
  | "medical"
  | "pill"
  | "school"
  | "award"
  | "baby"
  | "trend"
  | "question"
  | "cup";

const paths: Record<IconName, React.ReactNode> = {
  home: <><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/></>,
  chart: <><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 8.95 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.58 15 1.7 1.7 0 0 0 3 14H3v-4h.08A1.7 1.7 0 0 0 4.6 8.95a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 8.97 4.58 1.7 1.7 0 0 0 10 3.02V3h4v.08a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.17.6.7 1.02 1.32 1.02H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  "chevron-left": <path d="m15 18-6-6 6-6"/>,
  "chevron-right": <path d="m9 18 6-6-6-6"/>,
  edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6"/><path d="M10 11v5M14 11v5"/></>,
  download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 21h14"/></>,
  upload: <><path d="M12 16V4m0 0 4 4m-4-4L8 8"/><path d="M5 21h14"/></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></>,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  wallet: <><path d="M4 6h15a2 2 0 0 1 2 2v11H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13"/><path d="M16 12h5v4h-5a2 2 0 0 1 0-4Z"/></>,
  utensils: <><path d="M7 3v8M4 3v5c0 2 1 3 3 3s3-1 3-3V3M7 11v10"/><path d="M16 3v18M16 3c3 2 3 7 0 9"/></>,
  car: <><path d="m5 16-1-5 2-5h12l2 5-1 5"/><rect x="3" y="13" width="18" height="5" rx="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></>,
  bag: <><path d="M6 8h12l1 13H5Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></>,
  sparkles: <><path d="m12 3 1.3 4.2L17 9l-3.7 1.8L12 15l-1.3-4.2L7 9l3.7-1.8Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/><path d="m5 14 .8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8Z"/></>,
  gamepad: <><path d="M7 8h10a5 5 0 0 1 4.7 6.7l-1 2.7a2.5 2.5 0 0 1-4.1 1L14.5 16h-5l-2.1 2.4a2.5 2.5 0 0 1-4.1-1l-1-2.7A5 5 0 0 1 7 8Z"/><path d="M7 12v4M5 14h4M16 12h.01M18 14h.01"/></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.9 8.9 8.9-8.9a5.5 5.5 0 0 0-.1-7.8Z"/>,
  book: <><path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 0-4 4Z"/><path d="M4 20V4M9 8h6M9 12h6"/></>,
  gift: <><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M7.5 8C5 8 4 6.5 5 5s3-1.5 4 0l3 3M16.5 8C19 8 20 6.5 19 5s-3-1.5-4 0l-3 3"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  basket: <><path d="m5 10 2 11h10l2-11Z"/><path d="m8 10 4-7 4 7M9 14v3M15 14v3"/></>,
  train: <><rect x="5" y="3" width="14" height="15" rx="3"/><path d="M8 7h8M7 13h10M8 18l-2 3M16 18l2 3"/></>,
  plane: <path d="m22 2-7 20-4-9-9-4Z"/>, 
  fuel: <><path d="M4 21V5a2 2 0 0 1 2-2h6v18M3 21h11M5 8h7"/><path d="M12 10h3l3 3v5a2 2 0 0 0 4 0V9l-3-3"/></>,
  wrench: <path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-3 3-3-3Z"/>,
  bolt: <path d="m13 2-9 12h7l-1 8 9-12h-7Z"/>,
  wifi: <><path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01"/></>,
  sofa: <><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 12a2 2 0 0 1 4 0v4h10v-4a2 2 0 0 1 4 0v7H3Z"/></>,
  shirt: <path d="m8 3-5 4 3 4 2-2v12h8V9l2 2 3-4-5-4-2 2h-4Z"/>,
  device: <><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 18h6"/></>,
  phone: <><path d="M7 3h10v18H7Z"/><path d="M10 6h4M12 18h.01"/></>,
  scissors: <><circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="m8.5 8.5 12 10M8.5 15.5l12-10"/></>,
  paw: <><ellipse cx="12" cy="16" rx="5" ry="4"/><circle cx="6.5" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="17.5" cy="10" r="2"/></>,
  package: <><path d="m12 3 9 5-9 5-9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
  ticket: <><path d="M3 8a2 2 0 0 0 0 4v5h18v-5a2 2 0 0 1 0-4V5H3Z"/><path d="M12 5v14"/></>,
  play: <><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/></>,
  activity: <path d="M3 12h4l2-7 4 14 2-7h6"/>,
  medical: <><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 4V2h8v2M12 8v7M8.5 11.5h7"/></>,
  pill: <><path d="m10 20-6-6a5 5 0 0 1 7-7l6 6a5 5 0 0 1-7 7Z"/><path d="m8 8 8 8"/></>,
  school: <><path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 12v5l6 3 6-3v-5M22 9v7"/></>,
  award: <><circle cx="12" cy="8" r="5"/><path d="m8 13-2 9 6-3 6 3-2-9"/></>,
  baby: <><circle cx="12" cy="9" r="6"/><path d="M9 9h.01M15 9h.01M9 12c2 1 4 1 6 0M9 15l-3 5M15 15l3 5"/></>,
  trend: <><path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/></>,
  question: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-1 .5-1 1.2-1 2.2M12 17h.01"/></>,
  cup: <><path d="M5 6h12v9a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z"/><path d="M17 8h2a3 3 0 0 1 0 6h-2M8 3v1M12 2v2"/></>,
};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: string;
  size?: number;
}

const knownIcons = new Set(Object.keys(paths));

export function Icon({ name, size = 20, ...props }: IconProps) {
  const iconName = knownIcons.has(name) ? (name as IconName) : "more";
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths[iconName]}
    </svg>
  );
}
