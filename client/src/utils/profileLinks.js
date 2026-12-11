const platforms = [
  { id: 'github', label: 'GitHub' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'x', label: 'X' },
  { id: 'discord', label: 'Discord' },
  { id: 'website', label: 'Website' },
];

export function getProfileLinks(identity) {
  return platforms.map(({ id, label }) => {
    const href = identity?.links?.[id];
    const url = typeof href === 'string' && URL.canParse(href) ? new URL(href) : null;
    return {
      id,
      label,
      href: url && ['https:', 'http:'].includes(url.protocol) ? url.href : null,
    };
  });
}
