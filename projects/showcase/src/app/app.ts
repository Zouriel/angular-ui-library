import { Location } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import Menu01Icon from '@hugeicons/core-free-icons/Menu01Icon';
import File01Icon from '@hugeicons/core-free-icons/File01Icon';
import HashtagIcon from '@hugeicons/core-free-icons/HashtagIcon';
import Search01Icon from '@hugeicons/core-free-icons/Search01Icon';
import Cancel01Icon from '@hugeicons/core-free-icons/Cancel01Icon';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { UiText } from '@zouriel/ui/text';
import { UI_LEGACY_THEMES, UiThemeService } from '@zouriel/ui/theme';
import { UiButton, UiIconButton, UiToggleButton } from '@zouriel/ui/button';
import { UiSideNav, type UiSideNavGroup } from '@zouriel/ui/navigation';
import { UiSelect } from '@zouriel/ui/form';
// Used only inside @defer blocks below (UiSelect and FormsModule too), so each loads in its own chunk instead of the initial bundle.
// (A library entry point the shell imports eagerly lands in the initial chunk with everything any page
// uses from it, so the shell keeps its eager imports to what the first paint needs.)
import { UiDrawer, UiToastHost, UiSnackbarHost } from '@zouriel/ui/dialog';
import { UiScrollProgress, UiCursor, UiGrain, UiWaveFooter, UiLiquidBackdrop } from '@zouriel/ui/fx';
import { UiCommandPalette } from '@zouriel/ui/command-palette';
import type { UiCommand } from '@zouriel/ui/command-palette';
import { UiKbd } from '@zouriel/ui/link';
import { NAV } from './app.routes';
import { ShowcaseDensity } from './docs/density';
import { ShowcaseLanguageService } from './docs/language';

/** Display names of the legacy themes in the picker. */
const LEGACY_LABELS: Record<(typeof UI_LEGACY_THEMES)[number], string> = {
  winterDark: 'Winter Dark (Navy alias)',
  winterLight: 'Winter Light (Navy alias)',
  lightOrange: 'Light Orange',
  lightPink: 'Light Pink',
  darkPink: 'Dark Pink',
  goldBlack: 'Gold Black',
  goldRed: 'Gold Red',
  lightTeal: 'Light Teal',
  darkTeal: 'Dark Teal',
  lightPurple: 'Light Purple',
  darkPurple: 'Dark Purple',
  lightPurpleGold: 'Light Purple Gold',
};

@Component({
  selector: 'app-root',
  imports: [
    HugeiconsIconComponent, FormsModule, RouterLink, RouterOutlet, UiText, UiButton, UiIconButton, UiToggleButton, UiSideNav, UiSelect, UiDrawer,
    UiScrollProgress, UiCursor, UiGrain, UiWaveFooter, UiLiquidBackdrop, UiCommandPalette, UiToastHost, UiSnackbarHost, UiKbd,
  ],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    <a class="skip" href="#main" (click)="skipToMain($event)">Skip to content</a>
    <div class="shell" [class.liquid]="liquidTheme()">
      <aside class="sidebar" aria-label="Documentation">
        <a class="brand" routerLink="/">
          <img class="logo" src="favicon.svg" alt="" width="24" height="24" /><ui-text variant="label">UI Library</ui-text>
        </a>
        <!-- A plain search box with its own clear button (the browser's search-cancel glyph ignores the theme). -->
        <div class="filter">
          <hugeicons-icon class="filter-icon" aria-hidden="true" [icon]="icons.search" [size]="16" [strokeWidth]="1.8" />
          <input type="search" placeholder="Filter pages" aria-label="Filter pages" [value]="query()" (input)="onFilter($event)" (keydown.escape)="query.set('')" />
          @if (query()) {
            <button type="button" class="filter-clear" aria-label="Clear filter" (click)="clearFilter($event)">
              <hugeicons-icon aria-hidden="true" [icon]="icons.clear" [size]="14" [strokeWidth]="1.8" />
            </button>
          }
        </div>
        <div class="nav-scroll">
          <ui-side-nav label="Documentation" [groups]="filtered()" [active]="active()" (navigate)="go($event.value)" />
          @if (!filtered().length) { <ui-text variant="caption" class="no-match">No pages match “{{ query().trim() }}”.</ui-text> }
        </div>
        <div class="side-foot">
          <ui-text variant="caption">49 entry points · {{ themeLabel() }}</ui-text>
        </div>
      </aside>

      <div class="main-col">
        <header class="topbar">
          <ui-icon-button class="menu-btn" label="Menu" variant="ghost" (click)="openNav()"><hugeicons-icon aria-hidden="true" [icon]="icons.menu" [size]="18" [strokeWidth]="1.8" /></ui-icon-button>
          <ui-button variant="ghost" size="sm" (click)="openSearch()" class="cmd" aria-keyshortcuts="Control+K Meta+K"><hugeicons-icon class="cmd-icon" aria-hidden="true" [icon]="icons.search" [size]="16" [strokeWidth]="1.8" /><span class="cmd-label">Search docs</span> <ui-kbd class="hint">{{ shortcut }}</ui-kbd></ui-button>
          <span class="grow"></span>
          <!-- 0.46.0: every page mirrored right to left with the library's Dhivehi words, switched live. -->
          <ui-toggle-button class="lang-toggle" size="sm" [pressed]="language.language() === 'dv'" (pressedChange)="language.set($event ? 'dv' : 'en')"
            ariaLabel="Right to left and Dhivehi"><span class="lang-x">RTL · </span><span lang="dv">ދިވެހި</span></ui-toggle-button>
          <!-- The library select, loaded once the page is idle so the form entry point stays out of the first load;
               until then a box of the same size shows the current theme. -->
          @defer (on idle) {
            <ui-select class="density-picker" size="sm" label="Density" [options]="density.options" [ngModel]="density.density()" (ngModelChange)="density.set($event)" />
            <ui-select class="theme-picker" size="sm" label="Theme" [options]="THEMES" [ngModel]="theme.theme()" (ngModelChange)="theme.set($event)" />
          } @placeholder {
            <span class="density-picker theme-ph" aria-hidden="true">{{ densityLabel() }}</span>
            <span class="theme-picker theme-ph" aria-hidden="true">{{ themeLabel() }}</span>
          }
        </header>
        <main id="main" tabindex="-1" class="content" [class.full]="fullWidth.has(active() ?? '')"><router-outlet /></main>
      </div>
    </div>

    <!-- Mobile sidebar: loaded the first time the menu is opened (and fetched early when idle). -->
    @defer (when navWanted(); prefetch on idle) {
      <ui-drawer [(open)]="navOpen" side="start" title="UI Library">
        <ui-side-nav label="Documentation" [groups]="nav" [active]="active()" (navigate)="go($event.value)" />
      </ui-drawer>
    }

    <!-- Search: loaded on first open (button or Ctrl/Cmd+K), together with the section index. -->
    @defer (when commands().length; prefetch on idle) {
      <ui-command-palette [(open)]="cmdOpen" [commands]="commands()" placeholder="Search pages and components…" (run)="go($event.value)" />
    }

    @defer (on idle) {
      <ui-scroll-progress />
      @if (fxTheme()) { <ui-grain /> <ui-cursor /> }
      @if (seaTheme()) { <ui-wave-footer class="page-waves" [layers]="3" [height]="96" [opacity]="0.35" /> }
      @if (liquidTheme()) { <ui-liquid-backdrop class="page-liquid" fixed /> }
      <ui-toast-host position="bottom-end" />
      <ui-snackbar-host />
    }
  `,
  styles: `
    :host { display: block; }
    .content:focus { outline: none; }
    /* Fixed along the window's bottom edge, behind the page (the canvas background still shows under it). */
    .page-waves { position: fixed; z-index: -1; }
    /* The liquid themes' backdrop fills the window behind everything; the sidebar turns to glass over it. */
    .page-liquid { z-index: -1; }
    .shell.liquid .sidebar { background: var(--ui-glass-bg); -webkit-backdrop-filter: blur(var(--ui-glass-blur)); backdrop-filter: blur(var(--ui-glass-blur));
      border-inline-end-color: var(--ui-glass-border); box-shadow: var(--ui-glass-highlight); }
    .hint { margin-inline-start: var(--ui-space-1); }
    .shell { display: flex; min-height: 100vh; }
    .sidebar { position: sticky; top: 0; align-self: flex-start; height: 100vh; width: 264px; flex: none; box-sizing: border-box;
      display: flex; flex-direction: column; gap: var(--ui-space-3); padding: var(--ui-space-4);
      border-inline-end: 1px solid var(--ui-color-border); background: var(--ui-color-surface); }
    .brand { display: flex; align-items: center; gap: var(--ui-space-2); text-decoration: none; color: var(--ui-color-text); }
    .logo { display: block; flex: none; width: 24px; height: 24px; border-radius: 6px; }
    .filter { position: relative; display: flex; align-items: center; }
    .filter-icon { position: absolute; inset-inline-start: var(--ui-space-3); color: var(--ui-color-text-muted); pointer-events: none; }
    .filter input { width: 100%; box-sizing: border-box; height: var(--ui-size-md); padding: 0; padding-inline: calc(var(--ui-space-3) + 16px + var(--ui-space-2)) var(--ui-space-3);
      border: 1px solid var(--ui-control-border); border-radius: var(--ui-radius-pill); background: var(--ui-color-surface); color: var(--ui-color-text);
      font-family: var(--ui-font-default); font-size: var(--ui-font-size-md);
      transition: border-color var(--ui-motion-base) var(--ui-ease-standard), box-shadow var(--ui-motion-base) var(--ui-ease-standard); }
    .filter input::placeholder { color: var(--ui-color-text-muted); }
    .filter input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
    .filter:has(.filter-clear) input { padding-inline-end: calc(var(--ui-space-1) + 22px + var(--ui-space-1)); }
    .filter-clear { position: absolute; inset-inline-end: var(--ui-space-1); display: grid; place-items: center; width: 22px; height: 22px; padding: 0;
      border: none; border-radius: var(--ui-radius-pill); background: transparent; color: var(--ui-color-text-muted); cursor: pointer; }
    .filter-clear:hover { background: var(--ui-color-surface-hover); color: var(--ui-color-text); }
    .filter-clear:focus-visible { outline: none; box-shadow: var(--ui-focus-ring); }
    .no-match { display: block; padding: var(--ui-space-2) var(--ui-space-3); color: var(--ui-color-text-muted); }
    .filter input:focus-visible { outline: none; border-color: var(--ui-color-primary); box-shadow: var(--ui-focus-ring); }
    .nav-scroll { flex: 1; overflow: auto; margin: 0 calc(-1 * var(--ui-space-2)); padding: 0 var(--ui-space-2); }
    .side-foot { border-top: 1px solid var(--ui-color-border); padding-top: var(--ui-space-2); }
    .main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: var(--ui-space-2);
      height: 52px; padding: 0 var(--ui-space-4); border-bottom: 1px solid var(--ui-color-border);
      background: color-mix(in srgb, var(--ui-color-bg) 80%, transparent); backdrop-filter: blur(8px); }
    .grow { flex: 1; }
    .theme-picker { width: 168px; }
    .theme-ph { display: flex; align-items: center; box-sizing: border-box; height: var(--ui-size-sm); padding: 0 var(--ui-space-3);
      border: 1px solid var(--ui-control-border); border-radius: var(--ui-radius); background: var(--ui-color-surface);
      font-family: var(--ui-font-default); font-size: var(--ui-font-size-sm); color: var(--ui-color-text); white-space: nowrap; overflow: hidden; }
    .menu-btn { display: none; }
    /* App-like pages (the form studio) use the whole area under the top bar. */
    .content.full { max-width: none; padding: 0; }
    .content { padding: var(--ui-space-6); max-width: 1000px; margin: 0 auto; width: 100%; box-sizing: border-box; }
    @media (max-width: 900px) {
      .sidebar { display: none; }
      .menu-btn { display: inline-flex; }
      .content { padding: var(--ui-space-4); }
      .content.full { padding: 0; }
      /* Phones: the theme picker shrinks (and the search button drops its shortcut hint) so the bar fits 320px. */
      .theme-picker { width: 136px; min-width: 0; }
      .topbar { gap: var(--ui-space-1); padding: 0 var(--ui-space-3); }
      .hint { display: none; }
    }
  `,
})
export class App {
  /** Pages that use the whole width beside the sidebar (apps rather than documentation). */
  protected readonly fullWidth = new Set(['form-studio', 'workflow-studio']);
  protected readonly icons = { menu: Menu01Icon, search: Search01Icon, clear: Cancel01Icon };
  protected readonly theme = inject(UiThemeService);
  /** Comfortable / compact / auto (0.45.0), from the top bar. */
  protected readonly density = inject(ShowcaseDensity);
  /** RTL / Dhivehi (0.46.0), from the top bar. */
  protected readonly language = inject(ShowcaseLanguageService);
  protected readonly densityLabel = computed(() => this.density.options.find((o) => o.value === this.density.density())?.label ?? '');
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  /** The sidebar, with real hrefs so pages can be opened in a new tab (a plain click still routes). */
  protected readonly nav: UiSideNavGroup[] = NAV.map((g) => ({
    ...g,
    items: g.items.map((i) => ({ ...i, href: this.location.prepareExternalUrl('/' + i.value) })),
  }));

  protected readonly active = signal('');
  protected readonly navOpen = signal(false);
  /** Set the first time the menu opens; until then the drawer isn't loaded. */
  protected readonly navWanted = signal(false);
  protected readonly cmdOpen = signal(false);
  protected readonly query = signal('');
  protected readonly themeLabel = computed(() => this.THEMES.find((t) => t.value === this.theme.theme())?.label ?? this.theme.theme());
  /** The shortcut that opens search, written the way this platform's keyboard labels it. */
  protected readonly shortcut = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '') ? '⌘ K' : 'Ctrl K';
  /** Themes that ship the cinematic FX layer (grain + custom cursor). */
  protected readonly fxTheme = computed(() => this.theme.theme() === 'darkOrange');
  /** The maldives themes' fx layer (day and night): the tide along the bottom of the window. */
  protected readonly seaTheme = computed(() => this.theme.theme() === 'maldives' || this.theme.theme() === 'maldives-dark');
  /** The liquid themes (theme-liquid.css): the flowing backdrop behind the whole window. */
  protected readonly liquidTheme = computed(() => /^(rugged|glacier|oxblood|graphite|cocoa|violet|harbour)(-dark)?$/.test(this.theme.theme()));

  /** Theme roster for the top-bar picker (value = data-theme key). */
  protected readonly THEMES: { value: string; label: string; disabled?: boolean }[] = [
    { value: 'dark', label: 'Navy Dark' },
    { value: 'light', label: 'Navy Light' },
    { value: 'darkOrange', label: 'Dark Orange' },
    { value: 'maldives', label: 'Maldives' },
    { value: 'maldives-dark', label: 'Maldives Dark' },
    { value: 'addu-tourism-branding', label: 'Addu Tourism Branding' },
    { value: 'addu-tourism-branding-ink', label: 'Addu Tourism Branding Ink (island)' },
    { value: 'addu-hub', label: 'Addu Hub' },
    { value: 'addu-hub-ink', label: 'Addu Hub Ink (island)' },
    { value: 'atoll', label: 'Atoll' },
    { value: 'atoll-dark', label: 'Atoll Dark' },
    { value: 'rugged', label: 'Rugged' },
    { value: 'rugged-dark', label: 'Rugged Dark' },
    { value: 'glacier', label: 'Glacier' },
    { value: 'glacier-dark', label: 'Glacier Dark' },
    { value: 'oxblood', label: 'Oxblood' },
    { value: 'oxblood-dark', label: 'Oxblood Dark' },
    { value: 'graphite', label: 'Graphite' },
    { value: 'graphite-dark', label: 'Graphite Dark' },
    { value: 'cocoa', label: 'Cocoa' },
    { value: 'cocoa-dark', label: 'Cocoa Dark' },
    { value: 'violet', label: 'Violet' },
    { value: 'violet-dark', label: 'Violet Dark' },
    { value: 'harbour', label: 'Harbour' },
    { value: 'harbour-dark', label: 'Harbour Dark' },
    { value: 'artsies', label: 'Artsies' },
    { value: 'artsies-dark', label: 'Artsies Dark' },
    // Legacy themes last, behind a divider (ui-select has no option groups): still supported, not for new work.
    { value: '', label: '── Legacy ──', disabled: true },
    ...UI_LEGACY_THEMES.map((t) => ({ value: t, label: `${LEGACY_LABELS[t]} (legacy)` })),
  ];

  /**
   * Search covers every page, then every documented section (value is the route plus its anchor).
   * Empty until search is first opened: the section index and the palette load then.
   */
  protected readonly commands = signal<UiCommand[]>([]);
  private commandsLoading: Promise<void> | null = null;

  /** Opens search, loading the section index first the first time (the palette chunk follows it). */
  protected openSearch(): void {
    this.commandsLoading ??= import('./docs/doc-index').then(({ DOC_SECTIONS }) => {
      this.commands.set([
        ...NAV.flatMap((g) => g.items.map((i) => ({ label: i.label, value: i.value, group: 'Page', keywords: g.label, icon: File01Icon }))),
        ...NAV.flatMap((g) => g.items.flatMap((i) =>
          (DOC_SECTIONS[i.value] ?? []).map((s) => ({ label: s.name, value: `${i.value}#${s.anchor}`, group: i.label, icon: HashtagIcon })),
        )),
      ]);
    }).catch((err: unknown) => {
      this.commandsLoading = null; // let the next press retry
      console.error('Search index failed to load', err);
    });
    void this.commandsLoading.then(() => { if (this.commands().length) this.cmdOpen.set(true); });
  }

  protected openNav(): void {
    this.navWanted.set(true);
    this.navOpen.set(true);
  }

  protected readonly filtered = computed<UiSideNavGroup[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.nav;
    return this.nav.map((g) => ({ ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
  });

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.active.set((e as NavigationEnd).urlAfterRedirects.replace(/^\//, '').split(/[?#]/)[0]);
    });
  }

  /** Routes to a page, or to `page#anchor` and scrolls that section into view. */
  protected go(value: string): void {
    const [page, anchor] = value.split('#');
    this.navOpen.set(false);
    this.router.navigateByUrl('/' + page + (anchor ? '#' + anchor : '')).then(() => {
      // The router scrolls to a new fragment itself, but not to the one already in the URL.
      if (anchor) requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
    });
  }
  protected skipToMain(e: Event): void {
    e.preventDefault();
    document.getElementById('main')?.focus();
  }
  protected onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.openSearch();
    }
  }
  protected onFilter(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
  }
  protected clearFilter(e: Event): void {
    this.query.set('');
    ((e.currentTarget as HTMLElement).previousElementSibling as HTMLInputElement | null)?.focus();
  }
}
