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
