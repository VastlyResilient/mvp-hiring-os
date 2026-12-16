import { ChannelType } from '../types';

export type MessagePlatform = 'Facebook' | 'Reddit' | 'Indeed' | 'LinkedIn' | 'Email';

export interface PlatformMeta {
  label: string;
  shortLabel: string;
  color: string;
  bgSoft: string;
  borderSoft: string;
}

export const PLATFORM_META: Record<MessagePlatform, PlatformMeta> = {
  Facebook: {
    label: 'Facebook',
    shortLabel: 'Facebook',
    color: '#1877F2',
    bgSoft: '#EFF6FF',
    borderSoft: '#BFDBFE',
  },
  Reddit: {
    label: 'Reddit',
    shortLabel: 'Reddit',
    color: '#FF4500',
    bgSoft: '#FFF7ED',
    borderSoft: '#FED7AA',
  },
  Indeed: {
    label: 'Indeed',
    shortLabel: 'Indeed',
    color: '#2557A7',
    bgSoft: '#EEF2FF',
    borderSoft: '#C7D2FE',
  },
  LinkedIn: {
    label: 'LinkedIn',
    shortLabel: 'LinkedIn',
    color: '#0A66C2',
    bgSoft: '#F0F9FF',
    borderSoft: '#BAE6FD',
  },
  Email: {
    label: 'Email',
    shortLabel: 'Email',
    color: '#EA4335',
    bgSoft: '#FEF2F2',
    borderSoft: '#FECACA',
  },
};

export function normalizePlatform(channel: ChannelType | string): MessagePlatform {
  const lower = String(channel).toLowerCase();
  if (lower.includes('facebook') || lower === 'fb') return 'Facebook';
  if (lower.includes('reddit')) return 'Reddit';
  if (lower.includes('indeed')) return 'Indeed';
  if (lower.includes('linkedin')) return 'LinkedIn';
  return 'Email';
}

export interface PlatformIconProps {
  channel: ChannelType | MessagePlatform | string;
  size?: number;
  className?: string;
}

export function PlatformIcon({ channel, size = 20, className = '' }: PlatformIconProps) {
  const platform = normalizePlatform(channel);

  if (platform === 'Facebook') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Facebook"
        className={`shrink-0 ${className}`}
      >
        <rect width="24" height="24" rx="6" fill="#1877F2" />
        <path
          d="M15.67 24v-8.88h2.98l.45-3.47h-3.43V9.43c0-1 .28-1.69 1.72-1.69h1.84V4.64c-.32-.04-1.41-.14-2.68-.14-2.65 0-4.46 1.62-4.46 4.59v2.56H9.1v3.47h2.99V24h3.58z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (platform === 'Reddit') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Reddit"
        className={`shrink-0 ${className}`}
      >
        <circle cx="12" cy="12" r="12" fill="#FF4500" />
        <path
          d="M12 8.7L13.35 4.85L16.35 5.5"
          stroke="#FFFFFF"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17.3" cy="5.7" r="1.45" fill="#FFFFFF" />
        <circle cx="6.25" cy="12.7" r="1.7" fill="#FFFFFF" />
        <circle cx="17.75" cy="12.7" r="1.7" fill="#FFFFFF" />
        <ellipse cx="12" cy="13.75" rx="6.2" ry="4.55" fill="#FFFFFF" />
        <circle cx="9.6" cy="13.05" r="1.08" fill="#FF4500" />
        <circle cx="14.4" cy="13.05" r="1.08" fill="#FF4500" />
        <path
          d="M9.45 15.65C10.15 16.32 11.05 16.65 12 16.65C12.95 16.65 13.85 16.32 14.55 15.65"
          stroke="#FF4500"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (platform === 'Indeed') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Indeed"
        className={`shrink-0 ${className}`}
      >
        <rect width="24" height="24" rx="6" fill="#2557A7" />
        <path
          d="M7.6 12.2C7.4 7.3 11.1 4.4 16.4 4.8C12.6 5.6 9.8 8.3 9.15 12.25C9.05 12.85 7.65 12.8 7.6 12.2Z"
          fill="#FFFFFF"
        />
        <circle cx="13.55" cy="9.15" r="1.95" fill="#FFFFFF" />
        <rect x="12.1" y="12.05" width="2.9" height="7.35" rx="1.45" fill="#FFFFFF" />
      </svg>
    );
  }

  if (platform === 'LinkedIn') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="LinkedIn"
        className={`shrink-0 ${className}`}
      >
        <rect width="24" height="24" rx="5.5" fill="#0A66C2" />
        <circle cx="7.0" cy="7.35" r="1.55" fill="#FFFFFF" />
        <rect x="5.65" y="10.15" width="2.7" height="8.5" rx="0.45" fill="#FFFFFF" />
        <path
          d="M10.25 10.15h2.58v1.18h.04c.36-.68 1.24-1.4 2.55-1.4 2.73 0 3.23 1.8 3.23 4.13v4.59h-2.7v-4.07c0-.97-.02-2.22-1.35-2.22-1.35 0-1.56 1.06-1.56 2.15v4.14h-2.7v-8.5z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Email"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        rx="5.5"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1"
      />
      <path
        d="M4.8 8.35v8.25c0 .7.55 1.25 1.25 1.25h1.9v-6.4L12 14.5l4.05-3.05v6.4h1.9c.7 0 1.25-.55 1.25-1.25V8.35c0-1.08-1.23-1.7-2.1-1.05L12 11.15 6.9 7.3C6.03 6.65 4.8 7.27 4.8 8.35z"
        fill="#EA4335"
      />
    </svg>
  );
}
