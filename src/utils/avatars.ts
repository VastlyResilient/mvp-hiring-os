import { createElement, type ReactElement } from 'react';

export const MATT_AVATAR = './assets/avatar-matt.jpg';

const AVATAR_BY_ID: Record<string, string> = {
  'cand-1': './assets/avatar-mike.jpg',
  'cand-2': './assets/avatar-devon.jpg',
  'cand-3': './assets/avatar-carlos.jpg',
  'cand-4': './assets/avatar-tyler.jpg',
  'cand-5': './assets/avatar-anthony.jpg',
  'cand-6': './assets/avatar-devon.jpg',
  matt: MATT_AVATAR,
};

const AVATAR_BY_NAME_FRAGMENT: Array<[string, string]> = [
  ['mike russo', './assets/avatar-mike.jpg'],
  ['devon kowalski', './assets/avatar-devon.jpg'],
  ['carlos mendoza', './assets/avatar-carlos.jpg'],
  ['tyler brennan', './assets/avatar-tyler.jpg'],
  ['anthony deluca', './assets/avatar-anthony.jpg'],
  ['jordan okafor', './assets/avatar-devon.jpg'],
  ['matt villegas', MATT_AVATAR],
];

const COMMENTER_EXACT_OR_PHRASE_MAP: Array<[string, string]> = [
  ['lisa russo-keller', './assets/avatar-lisa.jpg'],
  ['karen m.', './assets/avatar-karen.jpg'],
  ['dan kowalczyk', './assets/avatar-dan.jpg'],
  ['greg torrance', './assets/avatar-greg.jpg'],
  ['mike russo', './assets/avatar-mike.jpg'],
  ['devon kowalski', './assets/avatar-devon.jpg'],
  ['u/monroeheatpump', './assets/avatar-devon.jpg'],
  ['monroeheatpump', './assets/avatar-devon.jpg'],
  ['anthony deluca', './assets/avatar-anthony.jpg'],
  ['carlos mendoza', './assets/avatar-carlos.jpg'],
  ['tyler brennan', './assets/avatar-tyler.jpg'],
  ['matt villegas', MATT_AVATAR],
  ['mvp plumbing', MATT_AVATAR],
];

const COMMENTER_FIRST_NAME_MAP: Record<string, string> = {
  lisa: './assets/avatar-lisa.jpg',
  karen: './assets/avatar-karen.jpg',
  dan: './assets/avatar-dan.jpg',
  greg: './assets/avatar-greg.jpg',
  mike: './assets/avatar-mike.jpg',
  devon: './assets/avatar-devon.jpg',
  anthony: './assets/avatar-anthony.jpg',
  carlos: './assets/avatar-carlos.jpg',
  tyler: './assets/avatar-tyler.jpg',
  matt: MATT_AVATAR,
};

export interface RedditSnooTheme {
  bg: string;
  eye: string;
  ring: string;
  label: string;
}

export const REDDIT_SNOO_THEMES: RedditSnooTheme[] = [
  { bg: '#FF4500', eye: '#FF4500', ring: 'rgba(255, 69, 0, 0.22)', label: 'Orange' },
  { bg: '#0079D3', eye: '#0079D3', ring: 'rgba(0, 121, 211, 0.22)', label: 'Teal' },
  { bg: '#5F99CF', eye: '#3B78B5', ring: 'rgba(95, 153, 207, 0.24)', label: 'Indigo' },
  { bg: '#46D160', eye: '#249E3C', ring: 'rgba(70, 209, 96, 0.22)', label: 'Emerald' },
  { bg: '#FFB000', eye: '#D98200', ring: 'rgba(255, 176, 0, 0.24)', label: 'Amber' },
];

const REDDIT_SNOO_FIXED_INDEX: Record<string, number> = {
  'u/mvp_trumbull_ct': 0, // #FF4500 OP Orange
  'u/ct_hydronics88': 1, // #0079D3 Teal
  'u/fairfieldwrench': 3, // #46D160 Emerald
  'u/monroeheatpump': 2, // #5F99CF Indigo
  'u/newhaventinknocker': 4, // #FFB000 Amber
  'u/stratfordtech2026': 1, // #0079D3 Teal
  'u/bridgeportpipefitter': 3, // #46D160 Emerald
};

export function getRedditSnooTheme(handle: string): RedditSnooTheme {
  const key = handle.trim().toLowerCase();
  if (key in REDDIT_SNOO_FIXED_INDEX) {
    return REDDIT_SNOO_THEMES[REDDIT_SNOO_FIXED_INDEX[key]];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return REDDIT_SNOO_THEMES[hash % REDDIT_SNOO_THEMES.length];
}

export function RedditSnooAvatar({
  handle,
  size = 28,
  className = '',
}: {
  handle: string;
  size?: number;
  className?: string;
}): ReactElement {
  const theme = getRedditSnooTheme(handle);
  return createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 32 32',
      fill: 'none',
      'aria-label': `${handle} Reddit avatar`,
      className: `shrink-0 rounded-full ${className}`.trim(),
      style: { boxShadow: `0 0 0 1px ${theme.ring}` },
    },
    createElement('circle', { cx: 16, cy: 16, r: 16, fill: theme.bg }),
    createElement('circle', { cx: 22.8, cy: 10.6, r: 1.85, fill: '#FFFFFF' }),
    createElement('path', {
      d: 'M16.2 12L17.9 7.4L21.5 8.3',
      stroke: '#FFFFFF',
      strokeWidth: 1.65,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    createElement('ellipse', { cx: 16, cy: 18.4, rx: 7.7, ry: 5.6, fill: '#FFFFFF' }),
    createElement('circle', { cx: 9.1, cy: 16.6, r: 2.1, fill: '#FFFFFF' }),
    createElement('circle', { cx: 22.9, cy: 16.6, r: 2.1, fill: '#FFFFFF' }),
    createElement('circle', { cx: 13.1, cy: 17.6, r: 1.4, fill: theme.eye }),
    createElement('circle', { cx: 18.9, cy: 17.6, r: 1.4, fill: theme.eye }),
    createElement('path', {
      d: 'M12.9 20.8C14.1 21.8 17.9 21.8 19.1 20.8',
      stroke: theme.eye,
      strokeWidth: 1.45,
      strokeLinecap: 'round',
    })
  );
}

export function getCommenterAvatar(authorName?: string | null): string | null {
  if (!authorName) return null;
  const trimmed = authorName.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  for (const [fragment, src] of COMMENTER_EXACT_OR_PHRASE_MAP) {
    if (lower === fragment || lower.includes(fragment)) {
      return src;
    }
  }

  const firstToken = lower.split(/[\s.,_-]+/).filter(Boolean)[0];
  if (firstToken && COMMENTER_FIRST_NAME_MAP[firstToken]) {
    return COMMENTER_FIRST_NAME_MAP[firstToken];
  }

  return getCandidateAvatar(trimmed);
}

export function getCandidateAvatar(idOrName?: string | null): string | null {
  if (!idOrName) return null;
  const trimmed = idOrName.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (AVATAR_BY_ID[lower]) {
    return AVATAR_BY_ID[lower];
  }

  for (const [fragment, src] of AVATAR_BY_NAME_FRAGMENT) {
    if (lower.includes(fragment)) {
      return src;
    }
  }

  return null;
}

export function getNameInitials(name: string): string {
  const cleaned = name.replace(/\(.*?\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
