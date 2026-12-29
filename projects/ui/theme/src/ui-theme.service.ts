import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

/**
 * Built-in theme names.
 *
 * Current themes (use these for new work):
 *
 * - `dark` (default) and `light` are the Navy colour system (defined in
 *   `@zouriel/ui/styles/tokens.css`), also reachable by their explicit names
 *   `navy-dark` and `navy`: Midnight Navy, Powder Blue and Sunflower. See
 *   `@zouriel/ui/styles/COLOR-SYSTEM.md`.
 * - `darkOrange` is the cinematic ink/ember skin (grain, FX cursor, web fonts,
 *   glow) and requires `@zouriel/ui/styles/theme-dark-orange.css`. It was formerly
 *   named `dramatic`.
 * - `maldives` is the calm, light sea skin (Find Doctor brand: Ocean Deep, Lagoon, Coral, Sand,
 *   Mist; Poppins) with its own sea backdrops in `@zouriel/ui/fx`, and requires
 *   `@zouriel/ui/styles/theme-maldives.css`.
 * - `maldives-dark` is its night variant (deep ocean canvas, Foam ink, Lagoon primary, Coral
 *   accent), in the same stylesheet; toggle day/night by switching between the two names.
 * - `addu-tourism-branding` is the Addu City Digital Hub light theme (Figtree, Lexend; Mist canvas, Ink text,
 *   Blue primary, Lime accent) with portal colour overrides via `data-portal`, and requires
 *   `@zouriel/ui/styles/theme-addu-tourism-branding.css`. `addu-tourism-branding-ink` is its dark theme island for use inside
 *   `ui-theme-provider` (sidebar, footer, dark callouts); neither is a day/night pair.
 * - `addu-hub` is the Addu City Council main website's light theme (white canvas, grey bands, square-ish
 *   corners, 48px controls, uppercase navigation; same fonts) in `@zouriel/ui/styles/theme-addu-hub.css`;
 *   `addu-hub-ink` is its dark island (footer, dark callouts). Neither is a day/night pair.
 * - `atoll` is a calm civic light theme (white canvas, mist bands, Harbour Navy actions and headings, Forest
 *   Green links, a lagoon accent and a four-colour feather stripe; pill buttons, 12px fields, 20px cards; Lexend
 *   and Figtree) in `@zouriel/ui/styles/theme-atoll.css`. `atoll-dark` is the same design for navy sections,
 *   usable for a whole page or as a `ui-theme-provider` island (dark bands, footer).
 * - The liquid themes, seven day/night pairs in `@zouriel/ui/styles/theme-liquid.css`, made for
 *   glass surfaces over `ui-liquid-backdrop` (`@zouriel/ui/fx`): `rugged` / `rugged-dark`
 *   (Desert Sand, Olive Drab, Signal Yellow), `glacier` / `glacier-dark` (Ice White, Glacier Blue,
 *   Signal Red), `oxblood` / `oxblood-dark` (Bone, Charcoal, Oxblood) and `graphite` /
 *   `graphite-dark` (Light Grey, Slate, Safety Orange), `cocoa` / `cocoa-dark` (Cream, Cocoa,
 *   Raspberry), `violet` / `violet-dark` (Mist, Ink, Electric Violet) and `harbour` /
 *   `harbour-dark` (Mist, Navy, Crest Gold: navy primary, distinct semantic colours with its own info blue).
 * - `artsies` / `artsies-dark`, a day/night pair for a catalogue of stories and art (violet ink on pale
 *   lavender, pink accent; deep aubergine at night; Figtree and Unbounded; soft corners, pill buttons), in
 *   `@zouriel/ui/styles/theme-artsies.css`.
 *
 * Legacy themes (still supported, but new work should use a current theme; see
 * {@link UI_LEGACY_THEMES} and {@link isLegacyTheme}):
 *
 * - `winterDark` and `winterLight`: the retired Winter palette's names, kept as aliases that now
 *   resolve to the Navy tokens (the same as `navy-dark` and `navy`), so apps that set them keep working.
 * - The accent palettes `lightOrange`, `lightPink`, `darkPink`, `goldBlack`, `goldRed`,
 *   `lightTeal`, `darkTeal`, `lightPurple`, `darkPurple` and `lightPurpleGold`: colours-only skins
 *   in `@zouriel/ui/styles/theme-palettes.css`, with optional signature motion in
 *   `@zouriel/ui/styles/theme-animations.css`. They look exactly as before.
 *
 * Consumers may register their own theme names too — any string is accepted by
 * {@link UiThemeService.set}.
 */
export type UiTheme =
  | 'dark'
  | 'light'
  | 'navy'
  | 'navy-dark'
  | 'darkOrange'
  | 'maldives'
  | 'maldives-dark'
  | 'addu-tourism-branding'
  | 'addu-tourism-branding-ink'
  | 'addu-hub'
  | 'addu-hub-ink'
  | 'atoll'
  | 'atoll-dark'
  | 'rugged'
  | 'rugged-dark'
  | 'glacier'
  | 'glacier-dark'
  | 'oxblood'
  | 'oxblood-dark'
  | 'graphite'
  | 'graphite-dark'
  | 'cocoa'
  | 'cocoa-dark'
  | 'violet'
  | 'violet-dark'
  | 'harbour'
  | 'harbour-dark'
  | 'artsies'
  | 'artsies-dark'
  /** @deprecated The retired Winter name: an alias of `navy-dark` (use `dark` or `navy-dark`). */
  | 'winterDark'
  /** @deprecated The retired Winter name: an alias of `navy` (use `light` or `navy`). */
  | 'winterLight'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'lightOrange'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'lightPink'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'darkPink'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'goldBlack'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'goldRed'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'lightTeal'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'darkTeal'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'lightPurple'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'darkPurple'
  /** @deprecated Legacy theme: still supported, but new work should use a current theme. */
  | 'lightPurpleGold'
  | (string & {});

/** The current built-in themes, in the order a theme picker lists them. */
export const UI_CURRENT_THEMES = [
  'dark',
  'light',
  'navy',
  'navy-dark',
  'darkOrange',
  'maldives',
  'maldives-dark',
  'addu-tourism-branding',
  'addu-tourism-branding-ink',
  'addu-hub',
  'addu-hub-ink',
  'atoll',
  'atoll-dark',
  'rugged',
  'rugged-dark',
  'glacier',
  'glacier-dark',
  'oxblood',
  'oxblood-dark',
  'graphite',
  'graphite-dark',
  'cocoa',
  'cocoa-dark',
  'violet',
  'violet-dark',
  'harbour',
  'harbour-dark',
  'artsies',
  'artsies-dark',
] as const;

/**
 * The legacy built-in themes: still supported (the ten palette skins unchanged; the two Winter names
 * as aliases of the Navy themes), but new work should use one of {@link UI_CURRENT_THEMES}. Pickers
 * list them in a separate "Legacy" group.
 */
export const UI_LEGACY_THEMES = [
  'winterDark',
  'winterLight',
  'lightOrange',
  'lightPink',
  'darkPink',
  'goldBlack',
  'goldRed',
  'lightTeal',
  'darkTeal',
  'lightPurple',
  'darkPurple',
  'lightPurpleGold',
] as const;

/** A current built-in theme name. */
export type UiCurrentTheme = (typeof UI_CURRENT_THEMES)[number];
/** A legacy built-in theme name. */
export type UiLegacyTheme = (typeof UI_LEGACY_THEMES)[number];

/** Whether `name` is one of the legacy built-in themes ({@link UI_LEGACY_THEMES}). */
export function isLegacyTheme(name: string): name is UiLegacyTheme {
  return (UI_LEGACY_THEMES as readonly string[]).includes(name);
}

/** Built-in themes that come as a day/night pair named `x` and `x-dark`. */
const UI_DAY_NIGHT_PAIRS: readonly string[] = ['navy', 'maldives', 'rugged', 'glacier', 'oxblood', 'graphite', 'cocoa', 'violet', 'harbour', 'artsies'];

/**
 * Global theme controller. Drives `data-theme` on the document root so the
 * token overrides in `@zouriel/ui/styles/tokens.css` take effect app-wide. For scoped
 * theming of a subtree, use {@link UiThemeProvider} instead.
 */
@Injectable({ providedIn: 'root' })
export class UiThemeService {
  private readonly doc = inject(DOCUMENT);

  /** Current global theme. Defaults to dark (Navy Dark, the library's base palette). */
  readonly theme = signal<UiTheme>('dark');

  constructor() {
    effect(() => {
      const root = this.doc.documentElement;
      if (root) {
        // setAttribute rather than dataset: a server-side DOM (prerendering) has no dataset.
        root.setAttribute('data-theme', this.theme());
      }
    });
  }

  set(theme: UiTheme): void {
    this.theme.set(theme);
  }

  /**
   * Flips day and night: `dark` <-> `light`, a built-in `x` / `x-dark` pair (`navy`, `maldives`,
   * `rugged`, `glacier`, `oxblood`, `graphite`, `cocoa`, `violet`, `harbour`, `artsies`) to its other half, and the
   * deprecated `winterDark` <-> `winterLight`; from any other theme it goes to `dark`.
   */
  toggle(): void {
    this.theme.update((t) => {
      const day = t.endsWith('-dark') ? t.slice(0, -'-dark'.length) : t;
      if (UI_DAY_NIGHT_PAIRS.includes(day)) return day === t ? `${t}-dark` : day;
      if (t === 'winterDark') return 'winterLight';
      if (t === 'winterLight') return 'winterDark';
      return t === 'dark' ? 'light' : 'dark';
    });
  }
}
