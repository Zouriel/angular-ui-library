import { Component, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { UiText } from '@zouriel/ui/text';
import { UiThemeProvider, UiThemeService, UiThemeSwatch, type UiThemeSwatchColors } from '@zouriel/ui/theme';
import { UiCard } from '@zouriel/ui/card';
import { UiButton, UiSegmented } from '@zouriel/ui/button';
import { UiBadge, UiChip, UiAvatar } from '@zouriel/ui/badge';
import { UiAlert } from '@zouriel/ui/alert';
import { UiLink } from '@zouriel/ui/link';
import { UiContainer } from '@zouriel/ui/layout';
import { UiInput, UiSwitch, UiCheckbox, UiChoiceGrid, type UiChoice } from '@zouriel/ui/form';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import Notification01Icon from '@hugeicons/core-free-icons/Notification01Icon';
import { ShowcaseDensity } from '../docs/density';
import { ShowcaseLanguageService } from '../docs/language';
import { FormsModule } from '@angular/forms';
import { DocPage, DocSection, DocDemo, type ApiRow } from '../docs/docs-ui';

@Component({
  selector: 'page-foundation',
  imports: [UiText, UiLink, UiContainer, UiThemeProvider, UiCard, UiButton, UiSegmented, UiBadge, UiAlert, UiChip, UiAvatar, UiInput, UiSwitch, UiCheckbox, UiChoiceGrid, UiThemeSwatch, HugeiconsIconComponent, FormsModule, DocPage, DocSection, DocDemo],
  template: `
    <doc-page eyebrow="Getting started" title="Foundation"
      lead="Design tokens, the config provider, and the theme service. Everything else builds on these.">

      <doc-section name="Design tokens" selector="@zouriel/ui/styles/tokens.css"
        summary="Components read CSS custom properties, not hard-coded values, so overriding the tokens re-skins the whole library. Load tokens.css once at the app root. Colour comes in three layers: --ui-navy-* primitives (never read by components), semantic --ui-color-* roles that every theme sets, and component tokens that default to a semantic role. The swatches below show the current theme.">
        <div class="swatches">
          @for (c of colors; track c) {
            <div class="sw"><span class="chip" [style.background]="'var(--ui-color-' + c + ')'"></span><ui-text variant="caption">{{ c }}</ui-text></div>
          }
        </div>
        <doc-demo lang="css" code="/* styles.css (or angular.json &quot;styles&quot;) */
@import '@zouriel/ui/styles/tokens.css';
@import '@zouriel/ui/styles/theme-liquid.css';       /* the liquid themes (rugged, glacier, …) */
@import '@zouriel/ui/styles/theme-dark-orange.css';  /* darkOrange; loads web fonts */
@import '@zouriel/ui/styles/theme-maldives.css';     /* maldives; loads Poppins */
@import '@zouriel/ui/styles/theme-addu-tourism-branding.css';         /* addu-tourism-branding + addu-tourism-branding-ink island */
@import '@zouriel/ui/styles/theme-addu-hub.css';                      /* addu-hub + addu-hub-ink island */
@import '@zouriel/ui/styles/theme-atoll.css';                         /* atoll + atoll-dark */
@import '@zouriel/ui/styles/theme-palettes.css';     /* legacy accent palettes */"></doc-demo>
        <doc-demo lang="css" code="Colour roles (per theme)
--ui-color-bg / surface / surface-raised / surface-subtle / surface-hover / elevated-hover
--ui-color-text / text-secondary / text-muted / text-disabled / text-inverse
--ui-color-border-subtle / border / border-strong / border-focus
--ui-color-primary / primary-hover / primary-active / primary-contrast
--ui-color-secondary / secondary-hover / secondary-contrast
--ui-color-accent / accent-subtle / accent-strong / accent-contrast
--ui-color-success / warning / danger / info  (each + -contrast)   --ui-color-danger-hover
--ui-color-selected / track / overlay   --ui-focus-ring   --ui-gradient-hero / gradient-highlight
--ui-color-icon  (optional: icons on neutral surfaces; maldives sets Lagoon)
--ui-shadow-1 / 2 / 3   --ui-glass-bg / glass-blur / glass-border

Component tokens (default to a role)
--ui-control-border   --ui-switch-track / track-checked / thumb / thumb-checked
--ui-slider-thumb / slider-thumb-border   --ui-skeleton-base / skeleton-highlight
--ui-media-bg / media-scrim / media-on-scrim / media-danger   --ui-pdf-page-bg   --ui-scroll-progress-track
--ui-rating-fill"></doc-demo>
        <doc-demo lang="css" code="Fixed scales (same in every theme; darkOrange swaps the fonts)
--ui-size-sm 26px   --ui-size-md 30px   --ui-size-lg 38px   --ui-size-xl 56px   --ui-size-touch 44px
--ui-space-1 4px   -2 8px   -3 12px   -4 16px   -6 24px   -8 32px   -12 48px   -20 80px
--ui-radius 7px   --ui-radius-xs 5px   -sm 8px   -lg 18px   -pill 9999px
--ui-font-size-sm 13px   -md 15px   -lg 18px   -h1 2.5rem   -h2 1.875rem   -h3 1.375rem   -h5 1rem   -h6 0.9rem
--ui-font-scale 1   --ui-density-scale 1   (compact density lowers sizes and scales: see Density)
--ui-tracking-tight -0.02em   -tighter -0.03em
--ui-font-default (system-ui stack)   --ui-font-mono (ui-monospace stack)   --ui-font-display (= default)
--ui-motion-fast 120ms   -base 200ms   -slow 320ms   --ui-scale-press 0.96
--ui-ease-standard / decelerate / accelerate / spring
--ui-z-base 0   -docked 10   -overlay 1000   -window 1100   -toast 1200"></doc-demo>
      </doc-section>

      <doc-section name="provideUiConfig()" selector="provideUiConfig" [api]="configApi"
        summary="Set library-wide defaults once. Components that support a key read it as their input's default, and their own input still wins per instance. Unset keys keep their defaults.">
        <doc-demo lang="ts" code="import { provideUiConfig } from '@zouriel/ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideUiConfig({ glass: true, radius: false }),
  ],
};"></doc-demo>
      </doc-section>

      <doc-section name="Density" selector="data-density" [api]="densityApi"
        summary="How big things are drawn (0.45.0). Comfortable, the default, is the library as it always was. Compact makes things smaller, not tighter: body text 14px instead of 15 (small 12, large 16), headings about 10% smaller, controls lower (md 26 and lg 34, 4px less; sm 24, 2px less, so it stays a 24px target with a mouse), icons and the switch, checkbox and radio marks 10% smaller (a 20px icon is drawn at 18). Spacing, corner radii and touch targets do not change: on touch screens every control still has its 44px tap area. Auto is compact below 600px wide and comfortable above, and follows resizes and rotation. Set it once with provideUiConfig({ density }), switch it at runtime with applyUiDensity(), or put data-density on any element for just its subtree. On iPhone and iPad, text typed into fields stays 16px in compact, because Safari zooms the page into any field under 16px; comfortable keeps its 15px. Try it here, or with the Density picker in the top bar.">
        <doc-demo lang="ts" code="import { provideUiConfig, applyUiDensity } from '@zouriel/ui';

providers: [provideUiConfig({ density: 'auto' })]   // compact on phones

applyUiDensity('compact');                 // runtime: sets data-density on &lt;html&gt;
applyUiDensity('comfortable');             // removes it
// or in HTML, for one subtree:  &lt;section data-density=&quot;compact&quot;&gt; … &lt;/section&gt;">
          <div class="density-demo">
            <ui-segmented label="Density" [options]="density.options" [value]="density.density()" (valueChange)="density.set($any($event))" />
            <div class="density-sample">
              <ui-text variant="h3">Find a nurse</ui-text>
              <ui-text variant="body">Body text, inputs, chips and buttons follow the density tokens.</ui-text>
              <ui-input aria-label="Area" placeholder="Search an island" />
              <div class="density-row">
                <ui-chip>Home visit</ui-chip><ui-chip>Today</ui-chip>
                <ui-avatar name="Aisha Rasheed" />
                <hugeicons-icon aria-hidden="true" [icon]="bell" [size]="20" [strokeWidth]="1.8" />
              </div>
              <div class="density-row">
                <ui-switch [ngModel]="true">Notify me</ui-switch><ui-checkbox [ngModel]="true">Remember</ui-checkbox>
              </div>
              <div class="density-row"><ui-button variant="primary">Book</ui-button><ui-button variant="outline">Later</ui-button></div>
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Built-in strings" anchor="built-in-strings" selector="provideUiStrings" [api]="stringsApi"
        summary="The library's own words: the names of icon-only buttons (Close, Dismiss, Clear, Previous page…), default labels and placeholders (Search…, Select a date, Nothing here yet) and the date picker's month and day names. English by default. Give your app's language with provideUiStrings, partly or whole (the rest stay English), or the complete Dhivehi set uiStringsDv. Switch at runtime with UiStringsService.set(): every component reads the words live, so a language toggle needs no reload. Components with their own input for a word (a placeholder, ui-file-upload label and hint, ui-split-button menuLabel) use that first. The form builder's and workflow editor's interface text is still English (README, Built-in strings).">
        <doc-demo lang="ts" code="import { provideUiStrings, uiStringsDv, UiStringsService } from '@zouriel/ui';

providers: [provideUiStrings(uiStringsDv)]          // start in Dhivehi
// or a few words:  provideUiStrings({ close: 'ބަންދުކުރޭ', previousPage: 'ކުރީ ޞަފްޙާ' })

inject(UiStringsService).set(uiStringsDv);        // switch at runtime
inject(UiStringsService).set({});                 // back to English
uiFormatString(strings.remove, { label: 'Tea' })  // fills {placeholders}"></doc-demo>
      </doc-section>

      <doc-section name="Right to left and Dhivehi" anchor="rtl" selector="UiDirectionService" [api]="rtlApi"
        summary="Every component mirrors under dir=&quot;rtl&quot; (0.46.0): logical insets and paddings, drawers and toasts on the start or end side slide in from there, chevrons that mean back and forward point the other way (play, check, search and logos don't), arrow keys move the way a row reads, the chat bubble's own messages sit at the inline end, the switch turns on toward the end. The map itself doesn't mirror; its zoom buttons move to the inline start, the locate and app buttons and the credits to the end. A one-time code stays left to right. An app with a language toggle calls UiDirectionService.set('rtl', 'dv') with UiStringsService.set(uiStringsDv): the direction-dependent parts that a script places (map controls, CDK overlays) follow without a reload. Thaana draws in the app's font: put it first in --ui-font-default (Faruma, then the theme's font for Latin). Try it with the RTL · ދިވެހި switch in the top bar, which mirrors every page.">
        <doc-demo lang="ts" code="import { UiDirectionService, UiStringsService, uiStringsDv } from '@zouriel/ui';

const dir = inject(UiDirectionService);
const strings = inject(UiStringsService);
function setLanguage(lang: 'en' | 'dv') {
  dir.set(lang === 'dv' ? 'rtl' : 'ltr', lang);     // &lt;html dir lang&gt;, CDK Directionality kept in step
  strings.set(lang === 'dv' ? uiStringsDv : {});
}
// styles.css:  :root { --ui-font-default: Faruma, 'Poppins', system-ui, sans-serif; }">
          <div class="density-demo">
            <ui-segmented label="Language" [options]="languages" [value]="language.language()" (valueChange)="language.set($any($event))" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Theme service" selector="UiThemeService" [api]="themeApi"
        summary="Sets data-theme on the html element; read the current theme from the theme signal. The default is dark. Any string is accepted, so you can add your own themes in CSS under [data-theme=&quot;name&quot;]. toggle() flips dark and light, and any built-in day/night pair (navy and navy-dark, maldives, the liquid themes); from any other theme it goes to dark. UI_CURRENT_THEMES, UI_LEGACY_THEMES and isLegacyTheme() let a picker group the legacy themes. The service does not remember the choice between visits; store it yourself if you need to."
        [shapes]="THEME_TYPE">
        <doc-demo lang="ts" code="import { UiThemeService } from '@zouriel/ui/theme';

theme = inject(UiThemeService);
this.theme.set('glacier');
this.theme.toggle();   // glacier <-> glacier-dark, dark <-> light
this.theme.theme();    // current theme (signal)"></doc-demo>
      </doc-section>

      <doc-section name="Themes" selector="data-theme"
        summary="Twenty-nine current themes. dark and light are the Navy colour system in tokens.css (also navy-dark and navy): Midnight Navy, Powder Blue and Sunflower. darkOrange (theme-dark-orange.css) also changes the fonts; maldives and maldives-dark (theme-maldives.css) set Poppins and have their own sea backdrops. addu-tourism-branding (theme-addu-tourism-branding.css) is the Addu City Digital Hub light theme with portal overrides via data-portal, and addu-tourism-branding-ink is its dark surface island for ui-theme-provider. addu-hub (theme-addu-hub.css) is the Council main site's theme (white canvas, grey bands, 8/10/14 corners, 48px controls, uppercase navigation, the same fonts) with the addu-hub-ink island for its footer. The fourteen liquid themes in theme-liquid.css (rugged, glacier, oxblood, graphite, cocoa, violet and harbour, each with a -dark night twin) are made for glass surfaces over ui-liquid-backdrop; harbour (Mist, Navy, Crest Gold) is a navy for public services, with its own info blue so every status colour differs. artsies and artsies-dark (theme-artsies.css, 0.149.0) are for a place for stories and art: violet and pink on lavender or aubergine, wide Unbounded headings, pill buttons. The legacy themes below still work unchanged but are not for new work. Each tile is a ui-theme-provider island; Use sets it for the whole page.">
        <div class="themes">
          @for (t of themes; track t.name) {
            <ui-theme-provider [theme]="t.name" class="ui-surface tile">
              <div class="tile-head">
                <ui-text variant="label" class="tile-name">{{ t.name }}</ui-text>
                <ui-button size="sm" variant="outline" (click)="theme.set(t.name)">Use<span class="sr-only"> {{ t.name }}</span></ui-button>
                <ui-text variant="caption" class="tile-file">{{ t.file }}</ui-text>
              </div>
              <div class="dots" aria-hidden="true">
                @for (c of tileColors; track c) { <span class="dot" [style.background]="'var(--ui-color-' + c + ')'"></span> }
              </div>
            </ui-theme-provider>
          }
        </div>
        <ui-text variant="h4" class="legacy-head">Legacy themes</ui-text>
        <ui-text variant="body" class="legacy-note">Still supported and unchanged, but new work should use a current theme. winterDark and winterLight are the retired Winter names, now aliases of the Navy themes.</ui-text>
        <div class="themes">
          @for (t of legacyThemes; track t.name) {
            <ui-theme-provider [theme]="t.name" class="ui-surface tile">
              <div class="tile-head">
                <ui-text variant="label" class="tile-name">{{ t.name }} (legacy)</ui-text>
                <ui-button size="sm" variant="outline" (click)="theme.set(t.name)">Use<span class="sr-only"> {{ t.name }}</span></ui-button>
                <ui-text variant="caption" class="tile-file">{{ t.file }}</ui-text>
              </div>
              <div class="dots" aria-hidden="true">
                @for (c of tileColors; track c) { <span class="dot" [style.background]="'var(--ui-color-' + c + ')'"></span> }
              </div>
            </ui-theme-provider>
          }
        </div>
      </doc-section>

      <doc-section name="Addu portals, type scale & soft status" selector="data-portal"
        summary="Addu supports portal colour overrides via data-portal on the same element as data-theme, new display/title/stat variants on ui-text, and appearance='soft' on badges, alerts and results.">
        <div class="density-demo">
          <div class="density-row">
            <ui-button size="sm" variant="outline" (click)="theme.set('addu-tourism-branding')">Use addu-tourism-branding theme</ui-button>
            <ui-segmented label="Portal" [options]="portalOptions" [value]="portal()" (valueChange)="setPortal($any($event))" />
          </div>
          <ui-theme-provider theme="addu-tourism-branding" [attr.data-portal]="portal() || null" class="ui-surface tile">
            <div class="density-demo">
              <ui-text variant="display">Display</ui-text>
              <ui-text variant="title">Title</ui-text>
              <ui-text variant="subtitle">Subtitle</ui-text>
              <ui-text variant="stat">56</ui-text>
              <div class="density-row">
                <ui-badge appearance="soft" tone="neutral">Neutral</ui-badge>
                <ui-badge appearance="soft" tone="primary">Primary</ui-badge>
                <ui-badge appearance="soft" tone="success">Valid</ui-badge>
                <ui-badge appearance="soft" tone="warning">Expired</ui-badge>
                <ui-badge appearance="soft" tone="danger">Revoked</ui-badge>
              </div>
              <ui-alert appearance="soft" tone="success" heading="Verified">Document is valid.</ui-alert>
              <ui-alert appearance="soft" tone="warning" heading="Expiring">Expires in 4 days.</ui-alert>
            </div>
          </ui-theme-provider>
        </div>
      </doc-section>

      <doc-section name="Addu hub theme" selector="addu-hub"
        summary="The Council main site theme in theme-addu-hub.css: white page and grey bands, cool grey text, Council blue, buttons 8px, cards and fields 10px, panels 14px, 48px controls, Lexend headings in Regular with tight tracking and Figtree text at 16.5px (Dhivehi: MV Waheed and MV Faseyha at 18px, line height 1.85, no tracking). It also sets the page tokens (--ui-page-max-width 1240, --ui-page-gutter 20/32/48, --ui-section-pad-block 48/72), uppercase navigation tokens, the brand stripe and the photo scrims. addu-hub-ink is the dark island for the footer and dark callouts.">
        <doc-demo code='<html data-theme="addu-hub">
<ui-container size="page"> … </ui-container>
<ui-theme-provider theme="addu-hub-ink" class="ui-surface"> … footer … </ui-theme-provider>'>
          <div class="density-demo">
            <div class="density-row">
              <ui-button size="sm" variant="outline" (click)="theme.set('addu-hub')">Use addu-hub theme</ui-button>
            </div>
            <ui-theme-provider theme="addu-hub" class="ui-surface tile">
              <ui-container size="page"><div class="density-demo">
                <ui-text variant="display">Services for residents</ui-text>
                <ui-text variant="h1">Track an application</ui-text>
                <ui-text variant="lead">The page head: heading and lede (variant "lead"), 30 / 17.5 on phones and 48 / 19 from 1024px.</ui-text>
                <ui-text variant="title">Pay, apply and report online</ui-text>
                <ui-text variant="body">Reading text at the hub size, in the muted and the main text colours.</ui-text>
                <div class="density-row">
                  <ui-button>Start now</ui-button>
                  <ui-button variant="outline">Find a service</ui-button>
                  <ui-badge appearance="soft" tone="primary">In review</ui-badge>
                  <ui-badge appearance="soft" tone="success">Done</ui-badge>
                  <ui-badge appearance="soft" tone="warning">Action needed</ui-badge>
                  <ui-badge appearance="soft" tone="danger">Failed</ui-badge>
                </div>
                <div class="hub-stripe" aria-hidden="true"></div>
                <div class="hub-scrim"><ui-text variant="subtitle" tone="on-media">White text on the hero scrim</ui-text></div>
                <ui-text variant="body" lang="dv" dir="rtl">ދިވެހި ބަހުން ލިޔެފައިވާ ޖުމްލައެއް</ui-text>
              </div></ui-container>
            </ui-theme-provider>
            <ui-theme-provider theme="addu-hub-ink" class="ui-surface tile">
              <div class="density-demo">
                <ui-text variant="subtitle">addu-hub-ink island</ui-text>
                <ui-text variant="body" tone="muted">Footer text on the dark footer.</ui-text>
                <ui-link href="#">A footer link</ui-link>
                <div class="hub-stripe" aria-hidden="true"></div>
              </div>
            </ui-theme-provider>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Atoll theme" selector="atoll"
        summary="A calm civic theme in theme-atoll.css: white page and mist bands, Harbour Navy for headings and the main action, Forest Green for links and the current item, Charcoal text and Slate help text, a lagoon accent and a four-colour feather stripe. Soft but not bubbly: pill buttons, chips and badges, fields 12px, cards 20px, big panels 32px; shadows tinted navy; focus is a 3px navy ring with a 2px white gap. Lexend Medium headings and Figtree text at 16px, phone sizes first and desktop sizes from 1024px (Dhivehi: MV Waheed and MV Faseyha at 18px, no tracking). Content is 1200px wide with 20/40px gutters; sections sit 64/96px apart. atoll-dark is the same design for navy sections: a whole page, or an island for a dark band or footer. Every token of the design is also available by its own name as --ui-atoll-* (colours, colour roles in both modes, space, radii, sizes, the 24 text styles, effects and grids). Links and headings take their own colours through the new --ui-link-color and --ui-heading-color tokens (in every other theme links stay the primary colour and headings keep their inherited colour).">
        <doc-demo code='<html data-theme="atoll">
<ui-container size="page"> … </ui-container>
<ui-theme-provider theme="atoll-dark" class="ui-surface"> … dark band or footer … </ui-theme-provider>'>
          <div class="density-demo">
            <div class="density-row">
              <ui-button size="sm" variant="outline" (click)="theme.set('atoll')">Use atoll theme</ui-button>
              <ui-button size="sm" variant="outline" (click)="theme.set('atoll-dark')">Use atoll-dark theme</ui-button>
            </div>
            @for (t of atollSets; track t) {
              <ui-theme-provider [theme]="t" class="ui-surface tile">
                <ui-container size="page"><div class="density-demo">
                  <ui-text variant="h6">{{ t }}</ui-text>
                  <ui-text variant="display">Six islands, one city</ui-text>
                  <ui-text variant="h1">Report a streetlight fault</ui-text>
                  <ui-text variant="lead">Tell us where the streetlight is so the maintenance team can find it.</ui-text>
                  <ui-text variant="title">Fix a pothole or a blocked drain</ui-text>
                  <ui-text variant="body">Reading text in the main colour, with <ui-link href="#">a link</ui-link> in the link colour.</ui-text>
                  <ui-text variant="body" tone="muted">Help text: the team usually replies within two working days.</ui-text>
                  <div class="density-row">
                    <ui-button>Send report</ui-button>
                    <ui-button variant="secondary">Save for later</ui-button>
                    <ui-button variant="ghost">Cancel</ui-button>
                    <ui-button [disabled]="true">Not available</ui-button>
                  </div>
                  <div class="density-row">
                    <ui-badge appearance="soft" tone="primary">In review</ui-badge>
                    <ui-badge appearance="soft" tone="success">Done</ui-badge>
                    <ui-badge appearance="soft" tone="warning">Action needed</ui-badge>
                    <ui-badge appearance="soft" tone="danger">Failed</ui-badge>
                  </div>
                  <ui-input aria-label="Street" placeholder="Medhehaari Magu, Hithadhoo" />
                  <ui-card><ui-text variant="title">A card</ui-text><ui-text variant="body" tone="muted">Cards sit flat with a thin line and the resting shadow.</ui-text></ui-card>
                  <div class="hub-stripe" aria-hidden="true"></div>
                  <ui-text variant="body" lang="dv" dir="rtl">ދިވެހި ބަހުން ލިޔެފައިވާ ޖުމްލައެއް</ui-text>
                </div></ui-container>
              </ui-theme-provider>
            }
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Scoped theme" selector="ui-theme-provider" [api]="providerApi"
        summary="Theme just a subtree. It sets data-theme on its own element, and the tokens cascade to everything inside. It uses display:contents, so it adds no layout of its own; add class=ui-surface to make it a block painted with its theme's background and text colour.">
        <doc-demo code="<ui-theme-provider theme=&quot;light&quot;> … </ui-theme-provider>
<ui-theme-provider theme=&quot;dark&quot; class=&quot;ui-surface&quot;> … </ui-theme-provider>">
          <div class="islands">
            <ui-theme-provider theme="light">
              <ui-card [glass]="false"><ui-text variant="body">A light-theme card, whatever the page theme.</ui-text></ui-card>
            </ui-theme-provider>
            <ui-theme-provider theme="dark" class="ui-surface">
              <ui-card [glass]="false"><ui-text variant="body">A dark-theme card, whatever the page theme.</ui-text></ui-card>
            </ui-theme-provider>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section name="Theme swatch" selector="ui-theme-swatch" [api]="swatchApi" shapes="interface UiThemeSwatchColors { bg: string; surface: string; text: string; muted: string; accent: string; }   // CSS colours"
        summary="A small picture of a theme for a theme picker: the page colour, a card with two lines of text and a button, at 4:3, as wide as its box. It takes the colours themselves (a server can send them), so it shows a theme the app hasn't loaded; accent replaces the button colour, for a custom brand colour. Put it in a ui-choice-grid #tile, where the tile carries the name: the swatch is hidden from screen readers unless it has a label.">
        <doc-demo [code]="swatchCode">
          <ui-choice-grid [options]="swatchChoices" [(value)]="swatchPick" label="Theme" minTile="120px">
            <ng-template #tile let-item><ui-theme-swatch [colors]="swatchColors[item.value]" /></ng-template>
          </ui-choice-grid>
          <div class="single-swatch"><ui-theme-swatch [colors]="swatchColors['oxblood']" accent="#2f6f4f" label="Oxblood with a green button" /></div>
        </doc-demo>
      </doc-section>
    </doc-page>
  `,
  styles: `
    .swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: var(--ui-space-3); margin-bottom: var(--ui-space-3); }
    .sw { display: flex; flex-direction: column; gap: var(--ui-space-1); align-items: center; text-align: center; }
    .chip { width: 100%; height: 40px; border-radius: var(--ui-radius-sm); border: 1px solid var(--ui-color-border); }
    .themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--ui-space-3); }
    .tile { display: flex; flex-direction: column; gap: var(--ui-space-3);
      padding: var(--ui-space-3); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); }
    /* Name and Use share the first row; the file name gets the tile's full width below, so it never wraps. */
    .tile-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--ui-space-1) var(--ui-space-3); }
    .tile-name { min-width: 0; }
    .tile-file { grid-column: 1 / -1; white-space: nowrap; }
    .dots { display: flex; gap: var(--ui-space-1); }
    .legacy-head { display: block; margin: var(--ui-space-8) 0 var(--ui-space-1); }
    .legacy-note { display: block; margin-bottom: var(--ui-space-3); color: var(--ui-color-text-muted); }
    .dot { width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--ui-color-border); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    /* The hub theme's brand stripe and hero scrim tokens, drawn as plain blocks. */
    .hub-stripe { height: var(--ui-brand-stripe-height); background: var(--ui-brand-stripe); border-radius: var(--ui-radius-xs); }
    .hub-scrim { padding: var(--ui-space-8) var(--ui-space-5); background: var(--ui-scrim-hero), var(--ui-color-primary); border-radius: var(--ui-radius); color: var(--ui-color-text-inverse); }
    .islands { display: grid; grid-template-columns: 1fr 1fr; gap: var(--ui-space-3); }
    .islands .ui-surface { border-radius: var(--ui-radius-lg); }
    @media (max-width: 640px) { .islands { grid-template-columns: 1fr; } }
    .single-swatch { width: 160px; }
    .density-demo { display: flex; flex-direction: column; gap: var(--ui-space-4); }
    .density-sample { display: flex; flex-direction: column; gap: var(--ui-space-3); max-width: 420px; }
    .density-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-3); }
  `,
})
export class FoundationPage {
  protected readonly swatchColors: Record<string, UiThemeSwatchColors> = {
    oxblood: { bg: '#F2EADB', surface: '#F8F3EA', text: '#1C1C1F', muted: '#55504A', accent: '#7A0C1E' },
    'oxblood-dark': { bg: '#1C1C1F', surface: '#232326', text: '#F2EADB', muted: '#BDB4A6', accent: '#F58A99' },
    glacier: { bg: '#F1F3F4', surface: '#F8FBFC', text: '#0E1A24', muted: '#475867', accent: '#B30022' },
    harbour: { bg: '#F2F5FA', surface: '#F9FBFE', text: '#0F1E3D', muted: '#45526B', accent: '#1B3A6B' },
    'harbour-dark': { bg: '#0A1426', surface: '#101C33', text: '#E6ECF5', muted: '#A9B6CB', accent: '#8FB4FF' },
    maldives: { bg: '#f3f8fb', surface: '#ffffff', text: '#0b2d3a', muted: '#365f6e', accent: '#0b2d3a' },
    dark: { bg: '#0f1433', surface: '#151b3f', text: '#c9d6ff', muted: '#9daadc', accent: '#ffc93c' },
    light: { bg: '#eef2ff', surface: '#f7f9ff', text: '#0f1433', muted: '#46507e', accent: '#7a5800' },
  };
  protected readonly swatchChoices: UiChoice[] = [
    { value: 'oxblood', label: 'Oxblood' }, { value: 'oxblood-dark', label: 'Oxblood night' }, { value: 'glacier', label: 'Glacier' },
    { value: 'harbour', label: 'Harbour' }, { value: 'harbour-dark', label: 'Harbour night' },
    { value: 'maldives', label: 'Maldives' }, { value: 'dark', label: 'Navy dark' }, { value: 'light', label: 'Navy light' },
  ];
  protected swatchPick: string | null = 'oxblood';
  protected readonly swatchCode = `<ui-choice-grid [options]="themes" [(value)]="theme" label="Theme">
  <ng-template #tile let-item><ui-theme-swatch [colors]="previews[item.value]" [accent]="brandColour" /></ng-template>
</ui-choice-grid>

previews: Record<string, UiThemeSwatchColors> = {
  oxblood: { bg: '#F2EADB', surface: '#F8F3EA', text: '#1C1C1F', muted: '#55504A', accent: '#7A0C1E' },
};`;
  protected readonly swatchApi: ApiRow[] = [
    { name: 'colors', type: 'UiThemeSwatchColors (required)', default: '—', desc: 'The page, card, text, muted text and button colours (any CSS colours).' },
    { name: 'accent', type: 'string | null', default: 'null', desc: 'Replaces colors.accent for the button.' },
    { name: 'label', type: 'string | null', default: 'null', desc: 'Names the picture (role="img"); without it the swatch is hidden from screen readers.' },
  ];
  protected readonly theme = inject(UiThemeService);
  private readonly doc = inject(DOCUMENT);
  protected readonly portal = signal('');
  protected readonly portalOptions = [
    { value: '', label: 'Connect (default)' },
    { value: 'visit', label: 'Visit' },
    { value: 'referendum', label: 'Referendum' },
    { value: 'ready', label: 'Ready' },
    { value: 'admin', label: 'Admin' },
  ];
  protected setPortal(p: string): void {
    this.portal.set(p);
    if (this.theme.theme() === 'addu-tourism-branding') {
      if (p) this.doc.documentElement.setAttribute('data-portal', p);
      else this.doc.documentElement.removeAttribute('data-portal');
    }
  }
  protected readonly density = inject(ShowcaseDensity);
  protected readonly bell = Notification01Icon;
  protected readonly colors = ['bg', 'surface', 'surface-raised', 'surface-subtle', 'text', 'text-secondary', 'text-muted', 'border', 'border-strong', 'primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'info', 'selected', 'track'];
  protected readonly tileColors = ['surface', 'text', 'primary', 'secondary', 'success', 'warning', 'danger'];
  /** Current themes first; the legacy ones (still supported, not for new work) in their own group below. */
  protected readonly themes = [
    { name: 'dark', file: 'tokens.css (default, Navy Dark)' },
    { name: 'light', file: 'tokens.css (Navy Light)' },
    { name: 'darkOrange', file: 'theme-dark-orange.css' },
    { name: 'maldives', file: 'theme-maldives.css' },
    { name: 'maldives-dark', file: 'theme-maldives.css' },
    { name: 'addu-tourism-branding', file: 'theme-addu-tourism-branding.css' },
    { name: 'addu-tourism-branding-ink', file: 'theme-addu-tourism-branding.css (island)' },
    { name: 'addu-hub', file: 'theme-addu-hub.css' },
    { name: 'addu-hub-ink', file: 'theme-addu-hub.css (island)' },
    { name: 'atoll', file: 'theme-atoll.css' },
    { name: 'atoll-dark', file: 'theme-atoll.css' },
    { name: 'rugged', file: 'theme-liquid.css' },
    { name: 'rugged-dark', file: 'theme-liquid.css' },
    { name: 'glacier', file: 'theme-liquid.css' },
    { name: 'glacier-dark', file: 'theme-liquid.css' },
    { name: 'oxblood', file: 'theme-liquid.css' },
    { name: 'oxblood-dark', file: 'theme-liquid.css' },
    { name: 'graphite', file: 'theme-liquid.css' },
    { name: 'graphite-dark', file: 'theme-liquid.css' },
    { name: 'cocoa', file: 'theme-liquid.css' },
    { name: 'cocoa-dark', file: 'theme-liquid.css' },
    { name: 'violet', file: 'theme-liquid.css' },
    { name: 'violet-dark', file: 'theme-liquid.css' },
    { name: 'harbour', file: 'theme-liquid.css' },
    { name: 'harbour-dark', file: 'theme-liquid.css' },
    { name: 'artsies', file: 'theme-artsies.css' },
    { name: 'artsies-dark', file: 'theme-artsies.css' },
  ];
  protected readonly legacyThemes = [
    { name: 'winterDark', file: 'tokens.css (alias of navy-dark)' },
    { name: 'winterLight', file: 'tokens.css (alias of navy)' },
    { name: 'lightOrange', file: 'theme-palettes.css' },
    { name: 'lightPink', file: 'theme-palettes.css' },
    { name: 'darkPink', file: 'theme-palettes.css' },
    { name: 'goldBlack', file: 'theme-palettes.css' },
    { name: 'goldRed', file: 'theme-palettes.css' },
    { name: 'lightTeal', file: 'theme-palettes.css' },
    { name: 'darkTeal', file: 'theme-palettes.css' },
    { name: 'lightPurple', file: 'theme-palettes.css' },
    { name: 'darkPurple', file: 'theme-palettes.css' },
    { name: 'lightPurpleGold', file: 'theme-palettes.css' },
  ];
  protected readonly atollSets = ['atoll', 'atoll-dark'] as const;
  protected readonly THEME_TYPE = `type UiTheme =
  // current
  | 'dark' | 'light' | 'navy' | 'navy-dark' | 'darkOrange' | 'maldives' | 'maldives-dark' | 'addu-tourism-branding' | 'addu-tourism-branding-ink' | 'addu-hub' | 'addu-hub-ink' | 'atoll' | 'atoll-dark'
  | 'rugged' | 'rugged-dark' | 'glacier' | 'glacier-dark' | 'oxblood' | 'oxblood-dark'
  | 'graphite' | 'graphite-dark' | 'cocoa' | 'cocoa-dark' | 'violet' | 'violet-dark' | 'harbour' | 'harbour-dark'
  | 'artsies' | 'artsies-dark'
  // legacy (@deprecated): the Winter aliases and the palette skins
  | 'winterDark' | 'winterLight'
  | 'lightOrange' | 'lightPink' | 'darkPink' | 'goldBlack' | 'goldRed'
  | 'lightTeal' | 'darkTeal' | 'lightPurple' | 'darkPurple' | 'lightPurpleGold'
  | (string & {});

const UI_CURRENT_THEMES: readonly UiCurrentTheme[];  // in picker order
const UI_LEGACY_THEMES: readonly UiLegacyTheme[];
function isLegacyTheme(name: string): name is UiLegacyTheme;`;
  protected readonly stringsApi: ApiRow[] = [
    { name: 'close / dismiss', type: 'string', default: "'Close' / 'Dismiss'", desc: 'Modal, drawer and bottom sheet close; toast, alert and hint dismiss.' },
    { name: 'clear / clearAll / clearSearch', type: 'string', default: "'Clear' / 'Clear all' / 'Clear search'", desc: 'Combobox, multi-select and search input.' },
    { name: 'previousPage / nextPage', type: 'string', default: "'Previous page' / 'Next page'", desc: 'Pagination.' },
    { name: 'previousMonth / nextMonth / chooseDate', type: 'string', default: "'Previous month' / 'Next month' / 'Choose a date'", desc: 'Calendar, date range picker, date picker.' },
    { name: 'moreActions', type: 'string', default: "'More actions'", desc: 'Split button menu.' },
    { name: 'uploadLabel / uploadHint', type: 'string', default: "'Click to upload' / 'or drag & drop'", desc: 'File upload.' },
    { name: 'holdHint / confirmTitle / confirm / cancel', type: 'string', default: "'Press and hold to confirm' / 'Are you sure?' / 'Confirm' / 'Cancel'", desc: 'Hold button and its confirm dialog.' },
    { name: 'zoomIn / zoomOut / placePinAtCentre', type: 'string', default: "'Zoom in' / 'Zoom out' / 'Place the pin at the centre'", desc: 'Map.' },
    { name: 'mapLocate / mapLocationOff / mapYourLocation', type: 'string', default: "'Show my location' / 'Location is off' / 'Your location'", desc: 'Map: the my-location button, its off state, the you-are-here dot.' },
    { name: 'mapOpen', type: 'string', default: "'Open map'", desc: 'Map: the preview map\'s one button (0.43.0).' },
    { name: 'mapSearchArea / mapRadiusMeters / mapRadiusKilometers', type: 'string', default: "'Search area' / '{n} m' / '{n} km'", desc: 'Map: the search area\'s radius handle and the radius in words (0.44.0); {n} is the number.' },
    { name: 'googleSignIn / googleSignUp / googleContinue / googleSignInShort', type: 'string', default: "'Sign in with Google' / 'Sign up with Google' / 'Continue with Google' / 'Sign in'", desc: 'Google button (Google\'s approved wordings only).' },
    { name: 'appleSignIn / appleContinue / appleSignUp', type: 'string', default: "'Sign in with Apple' / 'Continue with Apple' / 'Sign up with Apple'", desc: 'Apple button (Apple\'s approved wordings only).' },
    { name: 'sidebarToggle / sidebarClose / sidebarLabel', type: 'string', default: "'Toggle navigation' / 'Close navigation' / 'Navigation'", desc: 'Sidebar layout: menu button, the drawer\'s close button, the drawer\'s name.' },
    { name: 'loading, previous, next, previousSlide, nextSlide, goToSlide, carousel, imageViewer, previousImage, nextImage, resetView, fit, fitPage, fitToView, play, pause, seek, volume, playbackSpeed, fullscreen, mediaSet, path, loadingPdf, pageControls, page, pageOf', type: 'string', default: "'Loading…', 'Previous', …", desc: 'Media, gallery, carousel, file and PDF viewers (0.46.0). {n}, {total} are numbers.' },
    { name: 'searchPlaceholder, selectPlaceholder, datePlaceholder, commandPlaceholder, addTag, empty, emptyHeading, noData, noResults', type: 'string', default: "'Search…', 'Select…', 'Select a date', …", desc: 'Default placeholders and empty texts; a component\'s own input wins (0.46.0).' },
    { name: 'remove, decrease, increase, adding, otpLabel, otpDigit, showPassword, hidePassword, pickColor, hexColor, selectAll, selectAllRows, selectRow, actions, options, tabs, progress, rating, pagination, meterWarn, meterDanger, resize, resizePanes, breadcrumb, onThisPage, commandPalette, rotate, playhead, dragToReorder, mapShowBoth', type: 'string', default: "'Remove {label}', …", desc: 'Names of controls across the library (0.46.0); {label}, {n} are filled in.' },
    { name: 'previousYear, nextYear, previousYears, nextYears, monthsOf, yearsRange, dateRange, chooseTime', type: 'string', default: "'Previous year', …", desc: 'Date picker views (0.46.0).' },
    { name: 'openImage, image, meter, slider; today, notSet, chooseMonth, chooseYear, opensCalendar, opensTimePicker, hours, minutes, seconds, cut, copy, paste, delete, lookUp, searchWeb, share, scanText, fieldRequired, thisField, sheetSmaller, sheetLarger, navigationOpen, currentStep, upcoming, chosenFiles, doubleTapToZoom, video, open, previewUnavailable, emptyFolder, hue, menu, showMenu, move, dragHint, mapLabel, mapChosenLocation', type: 'string', default: "'Open image', …", desc: 'The first four name web controls; the rest are used by the Flutter twin (its pickers, text selection menu, timeline, sheet grip), defined here too so both libraries share one key set (0.46.0).' },
    { name: 'locale, months, monthsShort, weekdays, weekdaysShort, firstDayOfWeek, dateFormat, dateFormatShort, monthYearFormat', type: 'string / string[] / number | null', default: "'' / [] / null", desc: 'Date names (0.46.0): empty takes them from Intl in locale or the app\'s LOCALE_ID (never the browser default); the grids start on firstDayOfWeek (else the locale\'s first day).' },
  ];
  protected readonly languages = [{ value: 'en', label: 'English' }, { value: 'dv', label: 'ދިވެހި (RTL)' }];
  protected readonly language = inject(ShowcaseLanguageService);
  protected readonly rtlApi: ApiRow[] = [
    { name: 'UiDirectionService', type: 'service', default: '—', desc: "dir() / rtl() signals, set(dir, lang?) writes <html dir lang>; follows the attribute when the app sets it itself and keeps the CDK Directionality in step." },
    { name: 'uiIsRtl(el)', type: 'function', default: '—', desc: 'Whether an element is laid out right to left (nearest dir attribute, else its computed direction).' },
    { name: 'uiLogicalKey(event)', type: 'function', default: '—', desc: 'The key with ArrowLeft / ArrowRight swapped under RTL, for handlers written for LTR.' },
    { name: 'UiStringsService', type: 'service', default: '—', desc: 'strings() signal; set(partial) over English, patch(partial) over the current words.' },
    { name: 'uiStringsDv', type: 'UiStrings', default: '—', desc: 'The complete Dhivehi set, with month and day names (Sunday first), firstDayOfWeek 0 and dateFormat {d} {month} {y}.' },
    { name: 'drawer side', type: "'start' | 'end'", default: '—', desc: 'Start is the left in LTR and the right in RTL; left and right stay put.' },
    { name: 'toast host position', type: "'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'", default: "'bottom-end'", desc: 'Logical corners; the default is the bottom right in LTR, the bottom left in RTL.' },
    { name: '--ui-inline-sign', type: 'number', default: '1 (-1 under dir="rtl")', desc: 'Multiplies horizontal travel in slides that follow the text direction (animations.css).' },
  ];
  protected readonly configApi: ApiRow[] = [
    { name: 'glass', type: 'boolean', default: 'false', desc: 'Default glass surface for card, stat-card, modal, drawer, popover, menu, context menu, command palette, navbar, bottom nav and window.' },
    { name: 'radius', type: 'boolean', default: 'true', desc: 'Default rounded corners for components with a radius input.' },
    { name: 'defaultFont', type: 'string', default: "'var(--ui-font-default)'", desc: 'Reserved: accepted, but no component reads it yet. Set --ui-font-default instead.' },
    { name: 'density', type: "'comfortable' | 'compact' | 'auto'", default: "'comfortable'", desc: 'How big things are drawn (0.45.0); compact and auto are written to data-density on the html element. See Density.' },
    { name: 'animations', type: 'boolean', default: 'true', desc: 'Reserved: accepted, but no component reads it yet. Components already slow or stop motion under prefers-reduced-motion.' },
  ];
  protected readonly densityApi: ApiRow[] = [
    { name: 'data-density', type: "'compact' | 'auto'", default: '— (comfortable)', desc: 'On html (or any element, for its subtree). auto is compact below 600px wide.' },
    { name: 'applyUiDensity()', type: 'function', default: '—', desc: "applyUiDensity(density: UiDensity, el = document.documentElement): sets or removes data-density at runtime." },
    { name: 'UI_COMPACT_BELOW', type: 'number', default: '600', desc: 'The width (px) below which auto is compact.' },
    { name: 'compact values', type: 'tokens', default: '—', desc: '--ui-font-size-sm/md/lg 12/14/16px; -h1 2.25rem, -h2 1.6875rem, -h3 1.25rem, -h5 0.9375rem, -h6 0.8125rem; --ui-size-sm/md/lg 24/26/34px; --ui-font-scale 0.93 (text components size in px); --ui-density-scale 0.9 (icons, switch, checkbox and radio marks). --ui-space-*, radii, --ui-size-touch and --ui-size-xl unchanged.' },
  ];
  protected readonly themeApi: ApiRow[] = [
    { name: 'theme', type: 'WritableSignal<UiTheme>', default: "'dark'", desc: 'Current theme; written to data-theme on the html element.' },
    { name: 'set()', type: 'method', default: '—', desc: 'set(theme: UiTheme): switch the global theme.' },
    { name: 'toggle()', type: 'method', default: '—', desc: 'Flip day and night: dark <-> light, and any built-in x <-> x-dark pair (navy, maldives and the liquid themes). Any other theme goes to dark.' },
    { name: 'UI_CURRENT_THEMES / UI_LEGACY_THEMES', type: 'readonly string[]', default: '—', desc: 'The built-in themes, current (for new work, in picker order) and legacy (still supported).' },
    { name: 'isLegacyTheme(name)', type: 'function', default: '—', desc: 'Whether a theme name is one of the legacy ones, to group or flag it in a picker.' },
  ];
  protected readonly providerApi: ApiRow[] = [
    { name: 'theme', type: 'UiTheme', default: "'dark'", desc: 'Two-way (`[(theme)]`). Theme for this subtree.' },
    { name: 'class="ui-surface"', type: 'class', default: '—', desc: "Render as a block painted in the theme's background and text colour." },
  ];
}
