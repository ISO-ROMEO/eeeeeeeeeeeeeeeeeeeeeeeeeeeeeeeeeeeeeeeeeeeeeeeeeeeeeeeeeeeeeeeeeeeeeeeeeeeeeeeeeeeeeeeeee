import React from 'react';

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  active?: boolean;
  className?: string;
  title?: string;
}

export interface IconDef {
  light?: string;
  shape: React.ReactNode;
}

export const ICON_DEFS = {
  home: {
    light: 'M9.2 20.5V14.4C9.2 12.9 10.6 11.9 12 10.6C13.4 11.9 14.8 12.9 14.8 14.4V20.5Z',
    shape: (
      <path d="M4 20.5V10.6C4 9.4 4.6 8.5 5.6 7.8C8.1 6.2 10.6 4.6 12 2.8C13.4 4.6 15.9 6.2 18.4 7.8C19.4 8.5 20 9.4 20 10.6V20.5M2.8 20.5H21.2M9.2 20.5V14.4C9.2 12.9 10.6 11.9 12 10.6C13.4 11.9 14.8 12.9 14.8 14.4V20.5" />
    ),
  },
  quran: {
    light: 'M12 6.2C10 4.7 7.2 4.3 3.5 4.8V13.6C7.2 13.1 10 13.6 12 15C14 13.6 16.8 13.1 20.5 13.6V4.8C16.8 4.3 14 4.7 12 6.2Z',
    shape: (
      <path d="M12 6.2C10 4.7 7.2 4.3 3.5 4.8V13.6C7.2 13.1 10 13.6 12 15C14 13.6 16.8 13.1 20.5 13.6V4.8C16.8 4.3 14 4.7 12 6.2ZM12 6.2V15M6.4 16.2L16.6 21.2M17.6 16.2L7.4 21.2" />
    ),
  },
  mishkat: {
    light: 'M12 11.8C12.9 12.8 13.3 13.5 13.3 14.1C13.3 14.8 12.7 15.3 12 15.3C11.3 15.3 10.7 14.8 10.7 14.1C10.7 13.5 11.1 12.8 12 11.8Z',
    shape: (
      <path d="M5 21V10C5 6.6 8.6 4.6 12 2.5C15.4 4.6 19 6.6 19 10V21M3.5 21H20.5M12 4.8V8.6M9.8 8.8H14.2M10.4 8.8C10.4 10.8 8.6 11.5 8.6 13.8C8.6 15.8 10.1 17.2 12 17.2C13.9 17.2 15.4 15.8 15.4 13.8C15.4 11.5 13.6 10.8 13.6 8.8M10.4 18.8H13.6" />
    ),
  },
  ibada: {
    light: 'M12 5.8A3.7 3.7 0 1 1 11.99 5.8Z',
    shape: (
      <>
        <circle cx="12" cy="9.5" r="6.5" strokeWidth="2.7" strokeDasharray="0 3.403" />
        <path d="M12 16.4V18.2M12 18.2L10.4 21.8M12 18.2V22M12 18.2L13.6 21.8" />
      </>
    ),
  },
  library: {
    light: 'M3.5 21V9.5C3.5 6 8 4.2 12 2.8C16 4.2 20.5 6 20.5 9.5V21Z',
    shape: (
      <path d="M3.5 21V9.5C3.5 6 8 4.2 12 2.8C16 4.2 20.5 6 20.5 9.5V21ZM6 17.8H18M7.8 17.8V10.8M10.4 17.8V9.2M13 17.8V11.2M16.8 17.8L15 11.2" />
    ),
  },
  play: {
    shape: (
      <path fill="currentColor" stroke="none" d="M8 5.6C8 4.6 9 4 9.9 4.5L19 10.4C19.8 10.9 19.8 13.1 19 13.6L9.9 19.5C9 20 8 19.4 8 18.4Z" />
    ),
  },
  pause: {
    shape: (
      <>
        <rect fill="currentColor" stroke="none" x="6.8" y="4.8" width="3.6" height="14.4" rx="1.6" />
        <rect fill="currentColor" stroke="none" x="13.6" y="4.8" width="3.6" height="14.4" rx="1.6" />
      </>
    ),
  },
  download: {
    light: 'M4 15C4.6 18.4 7.8 20.5 12 20.5C16.2 20.5 19.4 18.4 20 15Z',
    shape: (
      <path d="M12 3.5V13.5M8 9.8L12 13.8L16 9.8M4 15C4.6 18.4 7.8 20.5 12 20.5C16.2 20.5 19.4 18.4 20 15" />
    ),
  },
  delete: {
    light: 'M6.5 7L7.3 19C7.4 20.1 8.2 21 9.3 21H14.7C15.8 21 16.6 20.1 16.7 19L17.5 7Z',
    shape: (
      <path d="M5 7H19M9.5 7V5.5C9.5 4.7 10.2 4 11 4H13C13.8 4 14.5 4.7 14.5 5.5V7M6.5 7L7.3 19C7.4 20.1 8.2 21 9.3 21H14.7C15.8 21 16.6 20.1 16.7 19L17.5 7M10.2 11V17M13.8 11V17" />
    ),
  },
  search: {
    light: 'M10.5 4A6.5 6.5 0 1 1 10.49 4Z',
    shape: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M15.3 15.3L20.5 20.5" />
      </>
    ),
  },
  prayer: {
    light: 'M7 18.5C7 15.7 9.2 13.5 12 13.5C14.8 13.5 17 15.7 17 18.5Z',
    shape: (
      <path d="M2.5 18.5H21.5M7 18.5C7 15.7 9.2 13.5 12 13.5C14.8 13.5 17 15.7 17 18.5M12 7.5V10.5M5.4 11.4L7.4 13.4M18.6 11.4L16.6 13.4M2.8 16H5M19 16H21.2" />
    ),
  },
  qibla: {
    light: 'M5.5 11L12 14L18.5 11V8.5L12 5.5L5.5 8.5Z',
    shape: (
      <path d="M5.5 8.5L12 5.5L18.5 8.5V17L12 20.5L5.5 17ZM5.5 8.5L12 11.5L18.5 8.5M12 11.5V20.5M5.5 11L12 14L18.5 11" />
    ),
  },
  settings: {
    light: 'M12 2.5L14.78 5.28H18.72V9.22L21.5 12L18.72 14.78V18.72H14.78L12 21.5L9.22 18.72H5.28V14.78L2.5 12L5.28 9.22V5.28H9.22Z',
    shape: (
      <>
        <path d="M12 2.5L14.78 5.28H18.72V9.22L21.5 12L18.72 14.78V18.72H14.78L12 21.5L9.22 18.72H5.28V14.78L2.5 12L5.28 9.22V5.28H9.22Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  share: {
    shape: (
      <>
        <circle cx="17.8" cy="5.6" r="2.5" />
        <circle cx="6.2" cy="12" r="2.5" />
        <circle cx="17.8" cy="18.4" r="2.5" />
        <path d="M8.4 10.8L15.6 6.8M8.4 13.2L15.6 17.2" />
      </>
    ),
  },
  mic: {
    light: 'M12 3.5C10.3 3.5 9 4.8 9 6.5V11.5C9 13.2 10.3 14.5 12 14.5C13.7 14.5 15 13.2 15 11.5V6.5C15 4.8 13.7 3.5 12 3.5Z',
    shape: (
      <path d="M12 3.5C10.3 3.5 9 4.8 9 6.5V11.5C9 13.2 10.3 14.5 12 14.5C13.7 14.5 15 13.2 15 11.5V6.5C15 4.8 13.7 3.5 12 3.5ZM5.5 11C5.5 14.6 8.4 17.5 12 17.5C15.6 17.5 18.5 14.6 18.5 11M12 17.5V21M8.5 21H15.5" />
    ),
  },
  cut: {
    shape: (
      <>
        <circle cx="6" cy="6.8" r="2.6" />
        <circle cx="6" cy="17.2" r="2.6" />
        <path d="M8.2 8.4L20 17.2M8.2 15.6L20 6.8" />
      </>
    ),
  },
  wave: {
    shape: (
      <path d="M3 11V13M6.5 8V16M10 4V20M13.5 7V17M17 9.5V14.5M20.5 11V13" />
    ),
  },
  // Supporting UI icons matching the exact same geometric language
  user: {
    light: 'M12 4.5A3.6 3.6 0 1 1 11.99 4.5Z',
    shape: (
      <>
        <circle cx="12" cy="8.1" r="3.6" />
        <path d="M4.8 20C5.6 15.9 8.4 13.8 12 13.8C15.6 13.8 18.4 15.9 19.2 20" />
      </>
    ),
  },
  arrowBack: {
    shape: <path d="M14.5 5.5L8 12L14.5 18.5" />,
  },
  arrowLeft: {
    shape: <path d="M19 12H5M11 6L5 12L11 18" />,
  },
  arrowRight: {
    shape: <path d="M5 12H19M13 6L19 12L13 18" />,
  },
  close: {
    shape: <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" />,
  },
  check: {
    shape: <path d="M5 12.5L9.5 17L19 7.5" />,
  },
  star8: {
    light: 'M12 3L14.5 5.5H18.5V9.5L21 12L18.5 14.5V18.5H14.5L12 21L9.5 18.5H5.5V14.5L3 12L5.5 9.5V5.5H9.5Z',
    shape: (
      <path d="M12 3L14.5 5.5H18.5V9.5L21 12L18.5 14.5V18.5H14.5L12 21L9.5 18.5H5.5V14.5L3 12L5.5 9.5V5.5H9.5Z" />
    ),
  },
  bell: {
    light: 'M6 16.5C6.8 15.2 7 13.4 7 10.5C7 7.5 9.2 5.2 12 5.2C14.8 5.2 17 7.5 17 10.5C17 13.4 17.2 15.2 18 16.5Z',
    shape: (
      <path d="M4.5 16.5H19.5M6 16.5C6.8 15.2 7 13.4 7 10.5C7 7.5 9.2 5.2 12 5.2C14.8 5.2 17 7.5 17 10.5C17 13.4 17.2 15.2 18 16.5M10 19C10.5 20 11.2 20.5 12 20.5C12.8 20.5 13.5 20 14 19" />
    ),
  },
  book: {
    light: 'M5 4.5H17C18.1 4.5 19 5.4 19 6.5V19.5H7C5.9 19.5 5 18.6 5 17.5Z',
    shape: (
      <path d="M5 17.5C5 16.4 5.9 15.5 7 15.5H19M5 17.5V6.5C5 5.4 5.9 4.5 7 4.5H19V19.5H7C5.9 19.5 5 18.6 5 17.5Z" />
    ),
  },
  mail: {
    light: 'M3.5 6.5H20.5V17.5H3.5Z',
    shape: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.4" />
        <path d="M4 7.5L12 13L20 7.5" />
      </>
    ),
  },
  heart: {
    light: 'M12 19.5C12 19.5 4.5 14.8 4.5 9.3C4.5 6.9 6.4 5 8.8 5C10.3 5 11.5 5.8 12 6.8C12.5 5.8 13.7 5 15.2 5C17.6 5 19.5 6.9 19.5 9.3C19.5 14.8 12 19.5 12 19.5Z',
    shape: (
      <path d="M12 19.5C12 19.5 4.5 14.8 4.5 9.3C4.5 6.9 6.4 5 8.8 5C10.3 5 11.5 5.8 12 6.8C12.5 5.8 13.7 5 15.2 5C17.6 5 19.5 6.9 19.5 9.3C19.5 14.8 12 19.5 12 19.5Z" />
    ),
  },
  chevronUp: {
    shape: <path d="M6.5 14.8L12 9.2L17.5 14.8" />,
  },
  skipNext: {
    shape: (
      <>
        <path fill="currentColor" stroke="none" d="M16.8 6.4L9.4 11.3C8.8 11.7 8.8 12.3 9.4 12.7L16.8 17.6C17.4 18 18 17.6 18 16.9V7.1C18 6.4 17.4 6 16.8 6.4Z" />
        <path d="M6.2 6.5V17.5" />
      </>
    ),
  },
  wifiOff: {
    shape: (
      <>
        <path d="M3.5 9.5C6.5 6.8 9.2 5.8 12 5.8C14.8 5.8 17.5 6.8 20.5 9.5M6.8 13C8.6 11.4 10.3 10.7 12 10.7C13.7 10.7 15.4 11.4 17.2 13M10.1 16.3C10.7 15.8 11.4 15.5 12 15.5C12.6 15.5 13.3 15.8 13.9 16.3M4 4L20 20" />
        <circle cx="12" cy="19.3" r="0.9" fill="currentColor" stroke="none" />
      </>
    ),
  },
  refresh: {
    shape: (
      <>
        <path d="M19.5 12A7.5 7.5 0 1 1 17.3 6.7L19.5 8.8" />
        <path d="M19.5 4.2V8.8H14.9" />
      </>
    ),
  },
  panelOpen: {
    shape: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.4" />
        <path d="M15 4.5V19.5M10.8 9.2L8 12L10.8 14.8" />
      </>
    ),
  },
  panelClose: {
    shape: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.4" />
        <path d="M15 4.5V19.5M8.8 9.2L11.6 12L8.8 14.8" />
      </>
    ),
  },
  headphones: {
    light: 'M4.5 13.5H7.5V19H5.5A1.5 1.5 0 0 1 4 17.5V14A0.5 0.5 0 0 1 4.5 13.5ZM16.5 13.5H19.5A0.5 0.5 0 0 1 20 14V17.5A1.5 1.5 0 0 1 18.5 19H16.5Z',
    shape: (
      <>
        <path d="M4 14V12A8 8 0 0 1 20 12V14" />
        <rect x="3.5" y="13.5" width="4" height="5.8" rx="1.6" />
        <rect x="16.5" y="13.5" width="4" height="5.8" rx="1.6" />
      </>
    ),
  },
  music: {
    light: 'M7 14.5A2.5 2.5 0 1 1 6.99 14.5ZM17 12.5A2.5 2.5 0 1 1 16.99 12.5Z',
    shape: (
      <>
        <circle cx="7" cy="17" r="2.5" />
        <circle cx="17" cy="15" r="2.5" />
        <path d="M9.5 17V6.5L19.5 4.5V15M9.5 10.2L19.5 8.2" />
      </>
    ),
  },
  tv: {
    light: 'M3.5 6.8H20.5V17.2H3.5Z',
    shape: (
      <>
        <rect x="3.5" y="6.8" width="17" height="10.8" rx="2.2" />
        <path d="M8.5 20.5H15.5M12 17.6V20.5M9.5 3.6L12 6.4L14.5 3.6" />
      </>
    ),
  },
  scroll: {
    light: 'M6 4.5H17.5V19.5H6Z',
    shape: (
      <>
        <path d="M7 4.5H17.5A2 2 0 0 1 19.5 6.5V17.5A2 2 0 0 1 17.5 19.5H6A2 2 0 0 1 4 17.5V7A2.5 2.5 0 0 1 6.5 4.5H7ZM9.5 9.2H15M9.5 12.8H15M9.5 16.2H12.8" />
      </>
    ),
  },
  crown: {
    light: 'M4.5 17.5L3.5 8L8.5 12L12 6L15.5 12L20.5 8L19.5 17.5Z',
    shape: (
      <>
        <path d="M4.5 17.5L3.5 8L8.5 12L12 6L15.5 12L20.5 8L19.5 17.5ZM4.5 20H19.5" />
      </>
    ),
  },
  volume: {
    shape: (
      <>
        <path d="M4.5 9.5H8L12.5 5.8V18.2L8 14.5H4.5A1 1 0 0 1 3.5 13.5V10.5A1 1 0 0 1 4.5 9.5Z" />
        <path d="M16 9.2A4 4 0 0 1 16 14.8M18.6 6.8A7.5 7.5 0 0 1 18.6 17.2" />
      </>
    ),
  },
  login: {
    shape: (
      <>
        <path d="M14.5 4.5H18.5A2 2 0 0 1 20.5 6.5V17.5A2 2 0 0 1 18.5 19.5H14.5" />
        <path d="M3.5 12H15M11.2 8.2L15 12L11.2 15.8" />
      </>
    ),
  },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof ICON_DEFS;

export const AppIcon: React.FC<IconProps & { name: IconName }> = ({
  name,
  size = 24,
  active = false,
  className = '',
  title,
  ...rest
}) => {
  const def: IconDef = ICON_DEFS[name];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      {...rest}
    >
      {title && <title>{title}</title>}
      {active && def.light && (
        <path d={def.light} fill="var(--light)" opacity="0.38" stroke="none" />
      )}
      {def.shape}
    </svg>
  );
};

function makeIcon<N extends IconName>(name: N): React.FC<IconProps> {
  const Component: React.FC<IconProps> = (props) => <AppIcon {...props} name={name} />;
  Component.displayName = `Icon(${String(name)})`;
  return Component;
}

export const HomeIcon = makeIcon('home');
export const QuranIcon = makeIcon('quran');
export const MishkatIcon = makeIcon('mishkat');
export const IbadaIcon = makeIcon('ibada');
export const LibraryIcon = makeIcon('library');
export const PlayIcon = makeIcon('play');
export const PauseIcon = makeIcon('pause');
export const DownloadIcon = makeIcon('download');
export const DeleteIcon = makeIcon('delete');
export const SearchIcon = makeIcon('search');
export const PrayerIcon = makeIcon('prayer');
export const QiblaIcon = makeIcon('qibla');
export const SettingsIcon = makeIcon('settings');
export const ShareIcon = makeIcon('share');
export const MicIcon = makeIcon('mic');
export const CutIcon = makeIcon('cut');
export const WaveIcon = makeIcon('wave');
export const UserIcon = makeIcon('user');
export const ArrowBackIcon = makeIcon('arrowBack');
export const ArrowLeftIcon = makeIcon('arrowLeft');
export const ArrowRightIcon = makeIcon('arrowRight');
export const CloseIcon = makeIcon('close');
export const CheckIcon = makeIcon('check');
export const RubElHizbIcon = makeIcon('star8');
export const BellIcon = makeIcon('bell');
export const BookIcon = makeIcon('book');
export const MailIcon = makeIcon('mail');
export const HeartIcon = makeIcon('heart');
export const ChevronUpIcon = makeIcon('chevronUp');
export const SkipNextIcon = makeIcon('skipNext');
export const WifiOffIcon = makeIcon('wifiOff');
export const RefreshIcon = makeIcon('refresh');
export const PanelOpenIcon = makeIcon('panelOpen');
export const PanelCloseIcon = makeIcon('panelClose');
export const HeadphonesIcon = makeIcon('headphones');
export const MusicIcon = makeIcon('music');
export const TvIcon = makeIcon('tv');
export const ScrollIcon = makeIcon('scroll');
export const CrownIcon = makeIcon('crown');
export const VolumeIcon = makeIcon('volume');
export const LoginIcon = makeIcon('login');
