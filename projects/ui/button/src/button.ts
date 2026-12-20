import { NgTemplateOutlet } from '@angular/common';
import { Component, HostAttributeToken, computed, inject, input } from '@angular/core';
import { UI_CONFIG, injectUiLinkNavigator, uiFollowLink, type UiSize, type UiButtonSize, type UiTier } from '@zouriel/ui';
import { UiShutterLoader } from '@zouriel/ui/shutter-loader';

export type UiButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'link' | 'destructive' | 'brand' | 'accent' | 'portal';

/**
 * `ui-button` — the action primitive. Wires `glass`/`radius` to the global
 * UiConfig defaults (overridable per instance) and uses only design tokens.
 */
@Component({
  selector: 'ui-button',
  imports: [UiShutterLoader, NgTemplateOutlet],
  template: `
    <ng-template #inner>
      @if (fill() !== null) {
        <span class="fill" aria-hidden="true" [style.width.%]="fill()! * 100" [style.transition-duration.ms]="fillDuration()"></span>
      }
      @if (loading()) {
        @if (config.spinner === 'shutter') { <ui-shutter-loader class="shutter" decorative /> }
        @else { <span class="spin" aria-hidden="true"></span> }
      }
      <ng-content />
      @if (badge() !== null) {
        <span class="ui-badge" aria-hidden="true" [attr.data-tone]="badgeTone()">{{ badge() }}</span>
        @if (!(ariaLabel() ?? staticLabel)) { <span class="sr-only">, {{ badgeLabel() ?? badge() }}</span> }
      }
    </ng-template>
    @if (href() !== null) {
      <!-- A button that goes somewhere is a link (0.87.0): same look, the link's semantics. Off, it has no href. -->
      <a
        class="ui-btn"
        [class.glass]="glass()"
        [class.no-radius]="!radius()"
        [class.block]="block()"
        [class.pill]="shape() === 'pill'"
        [class.circle]="shape() === 'circle'"
        [attr.href]="disabled() ? null : href()"
        [attr.target]="target()"
        [attr.rel]="target() === '_blank' ? 'noopener noreferrer' : null"
        [attr.aria-disabled]="disabled() || null"
        [attr.aria-current]="isCurrent() ? 'page' : null"
        [attr.data-variant]="tier() ? null : variant()"
        [attr.data-tier]="tier()"
        [attr.data-size]="size()"
        [attr.aria-label]="name()"
        [attr.aria-describedby]="ariaDescribedby() ?? null"
        [class.filling]="fill() !== null" [class.badged]="badge() !== null"
        (click)="follow($event)">
        <ng-container [ngTemplateOutlet]="inner" />
      </a>
    } @else {
    <button
      class="ui-btn"
      [class.glass]="glass()"
      [class.no-radius]="!radius()"
      [class.block]="block()"
        [class.pill]="shape() === 'pill'"
        [class.circle]="shape() === 'circle'"
      [attr.type]="type()"
      [attr.data-variant]="tier() ? null : variant()"
      [attr.data-tier]="tier()"
      [attr.data-size]="size()"
      [attr.aria-label]="name()"
      [attr.aria-describedby]="ariaDescribedby() ?? null"
      [class.filling]="fill() !== null" [class.badged]="badge() !== null"
      [disabled]="disabled() || loading()"
      [attr.aria-busy]="loading() || null">
      <ng-container [ngTemplateOutlet]="inner" />
    </button>
    }
  `,
  styles: `
    :host { display: inline-flex; }
    :host(.block-host), .ui-btn.block { width: 100%; }
    .ui-btn {
      display: inline-flex; align-items: center; justify-content: center;
      gap: var(--ui-space-2);
      height: var(--ui-size-md);
      padding: 0 var(--ui-space-4);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-button-radius);
      background: var(--ui-color-surface);
      color: var(--ui-color-text);
      font-family: var(--ui-font-default);
      font-size: calc(14px * var(--ui-font-scale));
      font-weight: var(--ui-font-weight-control, 500);
      letter-spacing: var(--ui-tracking-tight);
      cursor: pointer;
      white-space: nowrap;
      transition: background var(--ui-motion-base) var(--ui-ease-standard),
                  border-color var(--ui-motion-base) var(--ui-ease-standard),
                  transform var(--ui-motion-fast) var(--ui-ease-standard),
                  opacity var(--ui-motion-base) var(--ui-ease-standard);
    }
    .ui-btn:hover:not(:disabled) { background: var(--ui-color-surface-hover); }
    .ui-btn:active:not(:disabled) { transform: scale(var(--ui-scale-press)); }
    .ui-btn:focus-visible:not(:disabled) { outline: none; box-shadow: var(--ui-focus-ring); }
    .ui-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    a.ui-btn[aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; }
    /* A link button: no underline (variant link keeps its own), and no hover or press while off. */
    a.ui-btn { box-sizing: border-box; text-decoration: none; }
    a.ui-btn[data-variant="link"] { text-decoration: underline; }
    a.ui-btn[aria-disabled="true"] { pointer-events: none; }
    /* The page that is open (0.87.0): a selected item's look on quiet buttons, a heavier label on filled ones. */
    .ui-btn[aria-current="page"] { font-weight: 600; }
    .ui-btn[aria-current="page"]:is([data-variant="ghost"], [data-variant="outline"]) { background: var(--ui-color-selected); color: var(--ui-color-primary); }
    .ui-btn[aria-current="page"][data-variant="link"] { color: var(--ui-color-text); text-decoration-thickness: 2px; }
    /* Loading is disabled too, but keeps its full colour: the spinner says "busy", the dimming "off". */
    .ui-btn[aria-busy="true"] { opacity: 1; cursor: progress; }
    .ui-btn.no-radius { border-radius: 0; }
    /* shape="pill" (0.118.0): fully rounded whatever the theme's button radius, e.g. a row of link pills. */
    .ui-btn.pill, .ui-btn.pill.no-radius { border-radius: var(--ui-radius-pill); }
    /* shape="circle" (0.128.8): round, as wide as it is tall, for an icon or a short word (header search and
       language buttons); longer content stretches it into a pill rather than spilling out. */
    .ui-btn.circle, .ui-btn.circle.no-radius { border-radius: var(--ui-radius-pill); padding: 0 var(--ui-space-2); min-width: var(--ui-size-md); justify-content: center; }
    .ui-btn.circle[data-size="sm"] { min-width: var(--ui-size-sm); }
    .ui-btn.circle[data-size="lg"] { min-width: var(--ui-size-lg); }
    .ui-btn.circle[data-size="xl"] { min-width: var(--ui-size-xl); }
    /* Icons follow the label on filled and link buttons; on ghost and outline ones they take the
       theme's icon colour (--ui-color-icon, set by themes like maldives). */
    .ui-btn:not([data-variant="ghost"]):not([data-variant="outline"]) { --ui-color-icon: currentColor; }
    .ui-btn.glass {
      background: var(--ui-glass-bg);
      backdrop-filter: blur(var(--ui-glass-blur));
      border-color: var(--ui-glass-border);
      box-shadow: var(--ui-glass-highlight);
    }
    .ui-btn[data-size="sm"] { height: var(--ui-size-sm); font-size: calc(13px * var(--ui-font-scale)); padding: 0 var(--ui-space-3); }
    .ui-btn[data-size="lg"] { height: var(--ui-size-lg); font-size: calc(15px * var(--ui-font-scale)); padding: 0 var(--ui-space-6); }
    .ui-btn[data-size="xl"] { height: var(--ui-size-xl); font-size: calc(17px * var(--ui-font-scale)); font-weight: 600; padding: 0 var(--ui-space-8); gap: var(--ui-space-3); border-radius: var(--ui-radius-lg); }
    .ui-btn[data-size="xl"].no-radius { border-radius: 0; }
    .ui-btn[data-variant="primary"] { background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); border-color: transparent; }
    .ui-btn[data-variant="primary"]:hover:not(:disabled) { background: var(--ui-color-primary-hover); }
    .ui-btn[data-variant="primary"]:active:not(:disabled) { background: var(--ui-color-primary-active); }
    .ui-btn[data-variant="secondary"] { background: var(--ui-color-secondary); color: var(--ui-color-secondary-contrast); border-color: transparent; }
    .ui-btn[data-variant="secondary"]:hover:not(:disabled) { background: var(--ui-color-secondary-hover); }
    /* The theme's accent (maldives: the coral CTA). Falls back to secondary in themes without one. */
    .ui-btn[data-variant="accent"] { background: var(--ui-color-accent); color: var(--ui-color-accent-contrast); border-color: transparent; }
    .ui-btn[data-variant="accent"]:hover:not(:disabled) { background: color-mix(in srgb, var(--ui-color-accent) 88%, var(--ui-color-accent-contrast)); }
    /* The colour of the part of the site it sits in (0.129.0): --ui-portal-color, which a theme sets per [data-portal]
       (the primary colour elsewhere), with --ui-portal-color-contrast for the words. */
    .ui-btn[data-variant="portal"] { background: var(--ui-portal-color); color: var(--ui-portal-color-contrast); border-color: transparent; }
    .ui-btn[data-variant="portal"]:hover:not(:disabled) { background: color-mix(in srgb, var(--ui-portal-color) 88%, var(--ui-portal-color-contrast)); }
    .ui-btn[data-variant="portal"]:active:not(:disabled) { background: color-mix(in srgb, var(--ui-portal-color) 80%, var(--ui-portal-color-contrast)); }
    .ui-btn[data-variant="outline"] { background: transparent; }
    .ui-btn[data-variant="destructive"] { background: var(--ui-color-danger); color: var(--ui-color-danger-contrast); border-color: transparent; }
    .ui-btn[data-variant="destructive"]:hover:not(:disabled) { background: var(--ui-color-danger-hover); }
    .ui-btn[data-variant="ghost"] { background: transparent; border-color: transparent; }
    /* Text-sized, but never a box under 24x24 (WCAG 2.5.8 target size). */
    .ui-btn[data-variant="link"] { background: transparent; border-color: transparent; color: var(--ui-color-primary); text-decoration: underline; padding: 0; height: auto;
      min-height: 24px; min-width: 24px; }
    .ui-btn[data-variant="link"]:hover:not(:disabled) { background: transparent; color: var(--ui-color-primary-hover); }
    /* On media (inside a [data-on-media] scope, e.g. ui-cover-hero): ghost and link read as light ink over the picture. */
    :host-context([data-on-media]) .ui-btn:is([data-variant="ghost"], [data-variant="link"]):not([aria-current="page"]) {
      color: var(--ui-media-on-scrim); --ui-color-icon: var(--ui-media-on-scrim);
      text-shadow: 0 1px 4px color-mix(in srgb, var(--ui-media-scrim) 55%, transparent); }
    :host-context([data-on-media]) .ui-btn:is([data-variant="ghost"], [data-variant="link"]):not([aria-current="page"]) ::ng-deep svg {
      filter: drop-shadow(0 1px 3px color-mix(in srgb, var(--ui-media-scrim) 45%, transparent)); }
    :host-context([data-on-media]) .ui-btn[data-variant="ghost"]:not([aria-current="page"]):hover:not(:disabled) { background: color-mix(in srgb, var(--ui-media-on-scrim) 16%, transparent); }
    :host-context([data-on-media]) .ui-btn[data-variant="link"]:not([aria-current="page"]):hover:not(:disabled) { background: transparent; color: color-mix(in srgb, var(--ui-media-on-scrim) 82%, transparent); }
    /* Signature CTA — the theme's own purple→gold sweep (falls back to a primary→hover gradient
       on themes that don't define one), pill-shaped so it reads as a distinct "hero action" rather
       than a bigger version of the ordinary primary button. Reserve it for the one action per view
       that should pull focus (hero CTA, final CTA) — not a default. */
    .ui-btn[data-variant="brand"] {
      background: var(--ui-gradient-brand, linear-gradient(90deg, var(--ui-color-primary), var(--ui-color-primary-hover)));
      /* The label colour a theme pairs with its brand gradient (the liquid themes), else primary-contrast. */
      color: var(--ui-gradient-brand-contrast, var(--ui-color-primary-contrast));
      /* border: none rather than border-color: transparent — a 1px transparent border on top
         of a gradient fill with this much border-radius renders as a visible dark seam at the
         curved edge in Chrome/Firefox (the border box anti-aliases separately from the
         background). Every other filled variant keeps border-color: transparent since their
         radius is small enough that the seam isn't visible, but on a pill it is. */
      border: none;
      border-radius: var(--ui-radius-pill);
      font-weight: 600;
      box-shadow: var(--ui-glow-amber, none);
      transition: box-shadow var(--ui-motion-base) var(--ui-ease-standard),
                  transform var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .ui-btn[data-variant="brand"]:hover:not(:disabled) {
      /* Redeclared, not inherited — the base .ui-btn:hover:not(:disabled) rule above has
         higher specificity than the bare [data-variant="brand"] rule (two pseudo-classes vs.
         one attribute selector), so without this the generic white hover background wins and
         the gradient disappears on hover/press. Same background value as the non-hover rule. */
      background: var(--ui-gradient-brand, linear-gradient(90deg, var(--ui-color-primary), var(--ui-color-primary-hover)));
      /* Hover lifts the gradient with a contrast-colour wash rather than filter: brightness, so it
         follows each theme's own contrast colour (a dark wash on light gradients, light on dark). */
      box-shadow: inset 0 0 0 999px color-mix(in srgb, var(--ui-gradient-brand-contrast, var(--ui-color-primary-contrast)) 12%, transparent), var(--ui-glow-amber, 0 0 transparent);
    }
    .ui-btn[data-variant="brand"]:focus-visible:not(:disabled) { box-shadow: var(--ui-focus-ring); }
    .ui-btn[data-variant="brand"].no-radius { border-radius: 0; }
    /* A plan tier's metal (tier, wins over variant): the sheen, its contrast label and its edge. Hover
       washes the light stop over it (brighter), press the base (darker); every point between the two
       stops holds AA, so neither state can lose it. The focus ring is the tier's edge colour. */
    .ui-btn[data-tier="gold"] { --_tier: var(--ui-tier-gold); --_tier-light: var(--ui-tier-gold-light); --_tier-edge: var(--ui-tier-gold-border); --_tier-on: var(--ui-tier-gold-contrast); --_tier-sheen: var(--ui-gradient-tier-gold); }
    .ui-btn[data-tier="platinum"] { --_tier: var(--ui-tier-platinum); --_tier-light: var(--ui-tier-platinum-light); --_tier-edge: var(--ui-tier-platinum-border); --_tier-on: var(--ui-tier-platinum-contrast); --_tier-sheen: var(--ui-gradient-tier-platinum); }
    .ui-btn[data-tier="premium"] { --_tier: var(--ui-tier-premium); --_tier-light: var(--ui-tier-premium-light); --_tier-edge: var(--ui-tier-premium-border); --_tier-on: var(--ui-tier-premium-contrast); --_tier-sheen: var(--ui-gradient-tier-premium); }
    .ui-btn[data-tier] {
      --_tier-hover: color-mix(in srgb, var(--_tier-light) 35%, transparent);
      --_tier-press: color-mix(in srgb, var(--_tier) 45%, transparent);
      background: var(--_tier-sheen); color: var(--_tier-on); border-color: var(--_tier-edge); font-weight: 600;
    }
    .ui-btn[data-tier]:hover:not(:disabled) { background: linear-gradient(var(--_tier-hover), var(--_tier-hover)), var(--_tier-sheen); }
    .ui-btn[data-tier]:active:not(:disabled) { background: linear-gradient(var(--_tier-press), var(--_tier-press)), var(--_tier-sheen); }
    .ui-btn[data-tier]:focus-visible:not(:disabled) { box-shadow: 0 0 0 2px var(--ui-color-bg), 0 0 0 4px var(--_tier-edge); }
    /* Platinum: a soft band of light crosses the metal once as the pointer arrives (it waits off the
       start edge, sweeps to past the end on hover and jumps back unseen on leave). */
    .ui-btn[data-tier="platinum"] {
      --_tier-band: linear-gradient(105deg, transparent 40%, color-mix(in srgb, var(--ui-tier-platinum-light) 85%, transparent) 50%, transparent 60%);
      background: var(--_tier-band) 100% 0 / 250% 100% no-repeat, var(--_tier-sheen);
      transition: border-color var(--ui-motion-base) var(--ui-ease-standard), transform var(--ui-motion-fast) var(--ui-ease-standard),
                  opacity var(--ui-motion-base) var(--ui-ease-standard);
    }
    .ui-btn[data-tier="platinum"]:hover:not(:disabled) {
      background: var(--_tier-band) 0% 0 / 250% 100% no-repeat, linear-gradient(var(--_tier-hover), var(--_tier-hover)), var(--_tier-sheen);
      transition: background-position calc(var(--ui-motion-slow) * 2) var(--ui-ease-standard), transform var(--ui-motion-fast) var(--ui-ease-standard);
    }
    .ui-btn[data-tier="platinum"]:active:not(:disabled) { background: linear-gradient(var(--_tier-press), var(--_tier-press)), var(--_tier-sheen); }
    @media (prefers-reduced-motion: reduce) {
      .ui-btn[data-tier="platinum"]:hover:not(:disabled) { background: linear-gradient(var(--_tier-hover), var(--_tier-hover)), var(--_tier-sheen); transition: none; }
    }
    .spin {
      width: 1em; height: 1em; border-radius: 50%;
      border: 2px solid currentColor; border-right-color: transparent;
      animation: ui-btn-spin var(--ui-motion-slow) linear infinite;
    }
    /* Touch: grow the hit area vertically to 44px on coarse pointers only, never sideways
       (so it can't overlap a neighbour in a row); desktop keeps the compact box. */
    @media (pointer: coarse) {
      .ui-btn { position: relative; }
      .ui-btn::before { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: var(--ui-size-touch); transform: translateY(-50%); }
    }
    @keyframes ui-btn-spin { to { transform: rotate(360deg); } }
    /* The shutter busy mark (spinner: 'shutter') sits in the ring's 1em box, in the label colour. */
    .shutter { width: 1em; height: 1em; }
    .ui-btn.badged { position: relative; overflow: visible; }
    /* badge (0.44.0): a count bubble at the top-end corner, the bottom nav's badge look. Hidden from
       screen readers: the button's name carries it ("Chat, 2 unread"). */
    .ui-badge { position: absolute; top: -6px; inset-inline-end: -6px; z-index: 1; min-width: 16px; height: 16px; padding: 0 var(--ui-space-1);
      box-sizing: border-box; border-radius: var(--ui-radius-pill); pointer-events: none; white-space: nowrap;
      background: var(--ui-color-danger); color: var(--ui-color-danger-contrast);
      font-family: var(--ui-font-default); font-size: 11px; font-weight: 600; line-height: 16px; text-align: center; font-variant-numeric: tabular-nums; letter-spacing: 0; }
    .ui-badge[data-tone="primary"] { background: var(--ui-color-primary); color: var(--ui-color-primary-contrast); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    /* A fill growing from the inline start under the label: hold-to-confirm progress. */
    .ui-btn.filling { position: relative; overflow: hidden; isolation: isolate; }
    .fill { position: absolute; inset-block: 0; inset-inline-start: 0; z-index: -1; pointer-events: none;
      background: color-mix(in srgb, currentColor 22%, transparent); transition-property: width; transition-timing-function: linear; }
  `,
  // The name belongs on the inner button, not on this wrapper.
  host: { '[class.block-host]': 'block()', '[attr.aria-label]': 'null' },
})
export class UiButton {
  protected readonly config = inject(UI_CONFIG);
  /** Accessible name for the inner native control, when its visible text doesn't say enough
   *  ("View" in a row of doctors: "View Dr Aminath"). A plain `aria-label="…"` on the element works too. */
  ariaLabel = input<string | undefined>(undefined);
  protected readonly staticLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  /** Ids of elements describing the inner button (a hint such as "Hold to confirm"). */
  ariaDescribedby = input<string | undefined>(undefined);
  /** A progress fill under the label, 0 to 1 (null: none). Used by ui-hold-button. */
  fill = input<number | null>(null);
  /** How long the fill takes to reach a new value, in ms. */
  fillDuration = input(0);
  variant = input<UiButtonVariant>('primary');
  /** A plan tier's metal: gold, platinum or premium (sheen, contrast label, edge, its own focus ring;
   *  platinum catches a sweep of light on hover). Wins over `variant`; null for none. */
  tier = input<UiTier | null>(null);
  /** `xl` (56px) is for the one big action on a phone screen. */
  size = input<UiButtonSize>('md');
  type = input<'button' | 'submit' | 'reset'>('button');
  disabled = input(false);
  loading = input(false);
  block = input(false);
  /** `pill`: fully rounded, whatever the theme's `--ui-button-radius` (0.118.0). `circle`: round, as wide as tall (0.128.8). */
  shape = input<'default' | 'pill' | 'circle'>('default');
  /** Opt-in glass treatment. Buttons are solid by default (not driven by the
   *  global glass config, which targets surface components only). */
  glass = input(false);
  radius = input<boolean>(this.config.radius);
  /** A count bubble at the top-end corner ("2", "9+": see uiBadgeCount); null for none (0.44.0). */
  badge = input<string | null>(null);
  badgeTone = input<'danger' | 'primary'>('danger');
  /** What screen readers hear for the badge ("2 unread"); null: the badge text. Added to the name. */
  badgeLabel = input<string | null>(null);
  /**
   * Makes the button a link to `href` (0.87.0): an `<a>` with the same look. A plain click on an
   * app-internal href goes through the app's link navigator (`provideUiLinkNavigator` /
   * `provideUiRouterLinks()`); off (`disabled`), it has no href. Null: a real `<button>`.
   */
  href = input<string | null>(null);
  /** Link target with `href` (`_blank` adds a safe `rel`). */
  target = input<string | null>(null);
  /** With `href`: the page it opens is the one shown (`aria-current="page"`, a selected look). Null: ask the link navigator. */
  current = input<boolean | null>(null);
  private readonly navigator = injectUiLinkNavigator();
  protected readonly isCurrent = computed(() => {
    const own = this.current();
    if (own !== null) return own;
    const href = this.href();
    return href !== null && !!this.navigator?.isCurrent?.(href);
  });
  protected follow(event: MouseEvent): void {
    if (this.disabled()) { event.preventDefault(); return; }
    uiFollowLink(this.navigator, this.href(), event, this.target());
  }
  /** The aria-label: the given one, with the badge after it ("Chat, 2 unread"). Without a given one
   *  the visible text names the button and a hidden ", 2 unread" follows it. */
  protected readonly name = computed(() => {
    const label = this.ariaLabel() ?? this.staticLabel;
    const badge = this.badge();
    if (!label) return null;
    return badge === null ? label : `${label}, ${this.badgeLabel() ?? badge}`;
  });
}
