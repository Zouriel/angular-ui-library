/** The gradient shown where a picture is missing: ui-poster-grid, ui-poster-view and ui-cover-card agree on it. */
export function uiPosterFallback(colors?: string[] | null): string {
  const c = (colors ?? []).filter(Boolean);
  if (c.length >= 2) return `linear-gradient(160deg, ${c.join(', ')})`;
  if (c.length === 1) return `linear-gradient(160deg, ${c[0]}, color-mix(in srgb, ${c[0]} 55%, var(--ui-color-bg)))`;
  return 'linear-gradient(160deg, color-mix(in srgb, var(--ui-color-primary) 70%, var(--ui-color-bg)), color-mix(in srgb, var(--ui-color-accent) 60%, var(--ui-color-bg)))';
}
