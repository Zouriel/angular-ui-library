import { UiLink } from '@zouriel/ui/link';
import { Component, computed, signal } from '@angular/core';
import Home01Icon from '@hugeicons/core-free-icons/Home01Icon';
import Search01Icon from '@hugeicons/core-free-icons/Search01Icon';
import Notification01Icon from '@hugeicons/core-free-icons/Notification01Icon';
import UserCircleIcon from '@hugeicons/core-free-icons/UserCircleIcon';
import DashboardSquare01Icon from '@hugeicons/core-free-icons/DashboardSquare01Icon';
import Analytics01Icon from '@hugeicons/core-free-icons/Analytics01Icon';
import Settings01Icon from '@hugeicons/core-free-icons/Settings01Icon';
import CreditCardIcon from '@hugeicons/core-free-icons/CreditCardIcon';
import Flag01Icon from '@hugeicons/core-free-icons/Flag01Icon';
import Invoice01Icon from '@hugeicons/core-free-icons/Invoice01Icon';
import File01Icon from '@hugeicons/core-free-icons/File01Icon';
import Album02Icon from '@hugeicons/core-free-icons/Album02Icon';
import Calendar03Icon from '@hugeicons/core-free-icons/Calendar03Icon';
import PlusSignIcon from '@hugeicons/core-free-icons/PlusSignIcon';
import { uiStringsDv } from '@zouriel/ui';
import { UiText } from '@zouriel/ui/text';
import { UiButton, UiSegmented } from '@zouriel/ui/button';
import { UiThemeProvider } from '@zouriel/ui/theme';
import {
  UiNavbar,
  UiOfficialBanner,
  UiBreadcrumbs,
  UiPagination,
  UiStepper,
  UiStepBody,
  UiBottomNav,
  UiSideNav,
  UiAnchorNav,
  UiFooter,
  UiLanguageSwitch,
  UiPillLinks,
  UiPillLink,
  UiNavRows,
  UiNavRow,
  type UiBreadcrumb,
  type UiBottomNavAction,
  type UiBottomNavItem,
  type UiSideNavGroup,
  type UiAnchorItem,
  type UiStep,
  type UiFooterColumn,
  type UiFooterContactRow,
  type UiFooterLink,
  type UiFooterContact,
  type UiLanguage,
} from '@zouriel/ui/navigation';
import { UiMenubar, type UiMenubarMenu } from '@zouriel/ui/menubar';
import { UiTabs, UiTab } from '@zouriel/ui/tabs';
import { DocPage, DocSection, DocDemo, type ApiRow } from '../docs/docs-ui';

@Component({
  selector: 'page-navigation',
  imports: [
    UiText,
    UiLink,
    UiButton,
    UiSegmented,
    UiThemeProvider,
    UiNavbar,
    UiOfficialBanner,
    UiBreadcrumbs,
    UiPagination,
    UiStepper,
    UiStepBody,
    UiBottomNav,
    UiMenubar,
    UiSideNav,
    UiAnchorNav,
    UiFooter,
    UiLanguageSwitch,
    UiPillLinks,
    UiPillLink,
    UiNavRows,
    UiNavRow,
    UiTabs,
    UiTab,
    DocPage,
    DocSection,
    DocDemo,
  ],
  template: `
    <doc-page
      eyebrow="Components"
      title="Navigation"
      lead="Move between views: navbar, tabs, side nav, breadcrumbs, pagination, stepper, menubar, bottom nav and anchor nav. All are router-agnostic: they emit what was chosen and leave routing to you. Tabs come from @zouriel/ui/tabs, the rest from @zouriel/ui/navigation."
    >
      <doc-section
        name="Navbar"
        selector="ui-navbar"
        [api]="navbarApi"
        anchor="nav-navbar"
        summary="Top bar surface (glass-capable) with three slots: [navbar-brand] on the left, the default slot for links in the middle, [navbar-actions] on the right. Below 48rem it wraps onto two rows, brand and actions first and the links underneath, and the links row scrolls sideways if it still does not fit. For a site header: overlay lays the bar over a photo hero, transparent with white text until the page scrolls (solid while the menu is open, under reduced transparency and in forced colours); navCase=upper sets small upper-case links from the theme's tokens (not in Dhivehi), not underlined until hovered except the aria-current link; width=page keeps the bar edge to edge with its content on the page column; menu hides the links below 64rem behind a menu button that opens a drawer from the end side with the [navbar-drawer] content (focus trapped, Escape closes it, a followed link closes it)."
      >
        <doc-demo
          lang="ts + html"
          code='import { UiNavbar } from &apos;@zouriel/ui/navigation&apos;;

<ui-navbar [sticky]="true" label="Main">
  <span navbar-brand>Acme</span>
  <ui-button variant="ghost">Docs</ui-button>
  <ui-button navbar-actions variant="primary">Sign in</ui-button>
</ui-navbar>'
        >
          <ui-navbar [glass]="false" [stripe]="true" label="Demo navbar">
            <ui-text navbar-brand variant="label">Acme</ui-text>
            <ui-button variant="ghost" size="sm" href="/navigation">Navigation</ui-button>
            <ui-button variant="ghost" size="sm" href="/data">Data</ui-button>
            <ui-button navbar-actions variant="primary" size="sm">Sign in</ui-button>
          </ui-navbar>
        </doc-demo>
        <doc-demo
          lang="html"
          code='<ui-navbar [sticky]="true" [overlay]="true" navCase="upper" width="page" [menu]="true" [radius]="false" label="Main">
  <a navbar-brand href="/">City Council</a>
  <ui-link tone="plain" href="/services" aria-current="page">Services</ui-link>
  <ui-link tone="plain" href="/news">News</ui-link>
  <ui-button navbar-actions variant="outline" size="sm">Search</ui-button>
  <nav navbar-drawer> …links for the drawer… </nav>
</ui-navbar>
<section class="hero"> …photo, with top padding of var(--ui-navbar-height)… </section>'
        >
          <div class="overlay-demo">
            <ui-navbar [glass]="false" [overlay]="true" navCase="upper" width="page" [menu]="true" [radius]="false" label="Overlay demo">
              <ui-text navbar-brand variant="label">City Council</ui-text>
              <ui-link tone="plain" href="/navigation" aria-current="page">Services</ui-link>
              <ui-link tone="plain" href="/data">News</ui-link>
              <ui-link tone="plain" href="/layout">Your council</ui-link>
              <ui-button navbar-actions variant="outline" size="sm">Search</ui-button>
              <nav navbar-drawer aria-label="Drawer demo">
                <ui-link href="/navigation">Services</ui-link>
                <ui-link href="/data">News</ui-link>
                <ui-link href="/layout">Your council</ui-link>
              </nav>
            </ui-navbar>
            <div class="overlay-hero"><ui-text variant="title" tone="on-media">A photo hero under an overlay bar</ui-text></div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Official site banner"
        selector="ui-official-banner"
        [api]="officialBannerApi"
        anchor="nav-official-banner"
        summary="The thin dark strip at the very top of a government website: one line saying whose site it is (shortText under 44rem), a How to verify disclosure (a real button with aria-expanded and aria-controls) opening the [banner-details] advice in two columns, and [banner-links] utility links in small upper case from 64rem (no upper case or tracking in Dhivehi). Colours come from the --ui-official-banner-* tokens; padding follows the page width and mirrors in RTL."
      >
        <doc-demo
          lang="html"
          code='<ui-official-banner text="Official website of the City Council." shortText="Official Council website.">
  <ul banner-links><li><a href="/track">Track an application</a></li><li><a href="/verify">Verify a document</a></li></ul>
  <div banner-details>
    <div><b>Official sites end in .gov</b><p>Look for the address in the address bar.</p></div>
    <div><b>Secure sites use https://</b><p>A padlock means what you send is encrypted.</p></div>
  </div>
</ui-official-banner>'
        >
          <ui-official-banner text="Official website of the City Council." shortText="Official Council website." label="Official site">
            <ul banner-links><li><a href="/navigation">Track an application</a></li><li><a href="/navigation">Verify a document</a></li></ul>
            <div banner-details>
              <div><b>Official sites end in .gov</b><p>Look for the address in the address bar. Other addresses may not belong to the council.</p></div>
              <div><b>Secure sites use https://</b><p>A padlock in the address bar means what you send is encrypted.</p></div>
            </div>
          </ui-official-banner>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Tabs"
        selector="ui-tabs · ui-tab"
        [api]="tabsApi"
        anchor="nav-tabs"
        summary="WAI-ARIA tabs with roving tabindex; ArrowLeft/Right, Home and End move and select (disabled tabs are skipped). selectedIndex is a two-way model. align='center' centres tabs while they fit; align='fill' gives each tab an equal share. appearance='glow' replaces both lines with a moving accent glow; appearance='pill' draws wrapped, full-radius queue filters. A line or glow strip wider than its space scrolls sideways, fading each edge with more tabs past it and showing a round arrow button there (scrollButtons). Leave every panel empty for a strip with no panel gap. Each ui-tab needs a label and may be disabled or carry a HugeIcons icon; with iconOnly the label stays as the accessible name and tooltip. Inactive panels stay in the DOM but hidden. When the strip scrolls, the selected tab is kept in view. A tab can show a count after its label with badge (nothing for 0), read out as badgeLabel when given (0.79.0)."
      >
        <doc-demo
          lang="ts + html"
          code='import { UiTabs, UiTab } from &apos;@zouriel/ui/tabs&apos;;

<ui-tabs [(selectedIndex)]="idx" label="Project">
  <ui-tab label="One">…</ui-tab>
  <ui-tab label="Two" [disabled]="true">…</ui-tab>
</ui-tabs>'
        >
          <ui-tabs label="Demo">
            <ui-tab label="Overview"><ui-text variant="body">First panel.</ui-text></ui-tab>
            <ui-tab label="Details"><ui-text variant="body">Second panel.</ui-text></ui-tab>
            <ui-tab label="Messages" [badge]="3" badgeLabel="3 new"
              ><ui-text variant="body">A tab with a count (badge).</ui-text></ui-tab
            >
            <ui-tab label="Disabled" [disabled]="true">—</ui-tab>
          </ui-tabs>
        </doc-demo>
        <doc-demo
          lang="html"
          code='<ui-tabs appearance="pill" label="Work queue filters">
  <ui-tab label="Mine" [badge]="6" />
  <ui-tab label="Unassigned" [badge]="3" />
  <ui-tab label="All open" [badge]="38" />
</ui-tabs>'
        >
          <ui-tabs appearance="pill" label="Work queue filters">
            <ui-tab label="Mine" [badge]="6" />
            <ui-tab label="Unassigned" [badge]="3" />
            <ui-tab label="All open" [badge]="38" />
          </ui-tabs>
        </doc-demo>
        <doc-demo
          lang="html"
          code='<ui-tabs align="center" [(selectedIndex)]="album" label="Albums">
  <ui-tab label="Ceremony" />
  <ui-tab label="Reception" />
</ui-tabs>
<!-- no panel content on any tab: strip-only, no gap below -->'
        >
          <ui-tabs align="center" label="Albums (centred, strip only)">
            <ui-tab label="Ceremony" />
            <ui-tab label="Reception" />
            <ui-tab label="Portraits" />
          </ui-tabs>
        </doc-demo>
        <doc-demo
          lang="html"
          code='<ui-tabs appearance="glow" align="fill" label="Albums">
  <ui-tab label="Ceremony" />
  <ui-tab label="Reception" />
  <ui-tab label="Portraits" />
</ui-tabs>'
        >
          <ui-tabs appearance="glow" align="fill" label="Glow, evenly spread">
            <ui-tab label="Ceremony" />
            <ui-tab label="Reception" />
            <ui-tab label="Portraits" />
          </ui-tabs>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Side nav"
        selector="ui-side-nav"
        [api]="sideApi"
        [outputs]="sideOut"
        anchor="nav-side"
        summary='Vertical grouped navigation (powers this docs sidebar). active is a two-way model; listen to (navigate) to route. The active item gets aria-current="page". An icon may be a HugeIcons icon or a short string. Items with href render as real links (crawlable, open in new tab); a plain click still emits (navigate) and prevents the browser navigation, while modified clicks are left to the browser. A theme sets the group labels with --ui-side-nav-group-font, -size, -weight, -transform, -tracking and -color, the items with --ui-side-nav-item-color, -weight, -size, -pad-block and -gap and their icons with --ui-side-nav-icon-size, and lets long labels wrap onto a second line with --ui-side-nav-label-wrap: normal (atoll-dark: lime words over white Figtree 14 items, 34 tall, labels wrapping as in 07.01).'
        [shapes]="'interface UiSideNavGroup { label?: string; items: UiSideNavItem[]; }
interface UiSideNavItem { label: string; value: string; icon?: string | IconSvgObject; badge?: string|number; disabled?: boolean; href?: string; }'"
      >
        <doc-demo
          code='<ui-side-nav [groups]="groups" [(active)]="active" (navigate)="go($event)" />'
        >
          <div class="boxed"><ui-side-nav [groups]="navGroups" [(active)]="active" /></div>
          <ui-theme-provider theme="atoll-dark"
            ><div class="boxed"><ui-side-nav [groups]="navGroups" [(active)]="active" /></div
          ></ui-theme-provider>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Breadcrumbs"
        selector="ui-breadcrumbs"
        [api]="crumbApi"
        [outputs]="crumbOut"
        anchor="nav-crumbs"
        summary='Hierarchical trail in a nav labelled Breadcrumb. The last item is always the current page (plain text, aria-current="page"). Earlier items with href render as links; the rest are buttons that emit (navigate). Long labels are cut off with an ellipsis at 24 characters&apos; width, and the trail wraps on narrow screens.'
        [shapes]="'interface UiBreadcrumb { label: string; href?: string; value?: string; }'"
      >
        <doc-demo code='<ui-breadcrumbs [items]="crumbs" separator="/" (navigate)="go($event)" />'>
          <ui-breadcrumbs [items]="crumbs" />
        </doc-demo>
      </doc-section>

      <doc-section
        name="Pagination"
        selector="ui-pagination"
        [api]="pageApi"
        anchor="nav-pages"
        summary='Page navigation with previous/next buttons. Always shows the first and last page and siblings pages either side of the current one; gaps become an ellipsis. page is a two-way model; the current page gets aria-current="page".'
      >
        <doc-demo code='<ui-pagination [(page)]="page" [total]="10" [siblings]="1" />'>
          <ui-pagination [(page)]="page" [total]="10" />
        </doc-demo>
      </doc-section>

      <doc-section
        name="Stepper"
        selector="ui-stepper"
        [api]="stepApi"
        anchor="nav-stepper"
        summary='Progress through ordered steps. Display only, with no clicks or outputs: steps before active show as done, and the active step gets aria-current="step". Horizontal by default; when the labels don&apos;t fit (a phone) it switches to vertical by itself; orientation="vertical" stacks the steps and shows a uiStepBody template under each one (details, history, actions). variant="dots" draws a compact strip of dots: finished and current steps in the tone (the current one ringed), steps not reached as hollow outlined dots, labels kept for screen readers. tone="success" colours finished steps green.'
        [shapes]="'interface UiStep { label: string; description?: string; }'"
      >
        <doc-demo code='<ui-stepper [steps]="steps" [active]="step" />'>
          <div class="demo-stack">
            <ui-stepper [steps]="steps" [active]="step()" />
            <ui-stepper
              [steps]="steps"
              [active]="step()"
              orientation="vertical"
              tone="success"
              label="Checkout"
            >
              <ng-template uiStepBody let-state="state"
                ><span class="step-note">{{
                  state === 'done' ? 'Done' : state === 'active' ? 'In progress' : 'Not started'
                }}</span></ng-template
              >
            </ui-stepper>
            <ui-stepper
              [steps]="steps"
              [active]="step()"
              variant="dots"
              tone="success"
              label="Checkout progress"
            />
          </div>
          <div class="row">
            <ui-button size="sm" variant="outline" (click)="step.set(Math.max(0, step() - 1))"
              >Back</ui-button
            >
            <ui-button size="sm" (click)="step.set(Math.min(3, step() + 1))">Next</ui-button>
          </div>
        </doc-demo>
      </doc-section>
      <doc-section
        name="Step list"
        selector='ui-stepper variant="list"'
        [api]="stepListApi"
        [outputs]="stepListOut"
        anchor="nav-step-list"
        summary='The step list beside a long form (a wizard), from 1024px: one row per step, finished steps with a tick in the success colour, the current one on a tinted pill (aria-current="step"), later ones muted. Steps up to reachable, other than the current one, are buttons that emit stepSelect with their index, so a person can go back to a step. Under 1024px the list gives way to one line, "Step 2 of 4 · Next: Project details", over a progress bar (words from the library strings, Dhivehi included). Narrow the window to see it.'
      >
        <doc-demo code='<ui-stepper variant="list" [steps]="steps" [active]="step" [reachable]="furthest" label="Application steps" (stepSelect)="step = $event" />'>
          <div class="step-list-demo">
            <ui-stepper variant="list" [steps]="wizardSteps" [active]="wizardStep()" [reachable]="wizardFurthest()" label="Application steps"
              (stepSelect)="wizardStep.set($event)" />
            <div class="row">
              <ui-button size="sm" (click)="wizardNext()">Next step</ui-button>
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Pill links"
        selector="ui-pill-links · ui-pill-link"
        [api]="pillLinksApi"
        anchor="nav-pill-links"
        summary='A short row of quick links as pills under a word such as "Popular": the most used tasks inside a photo hero, under its search. One navigation landmark named by that word; each pill is a real link (handed to the app link navigator), with an optional icon. emphasis makes one pill the way onward ("All services"): filled, with an arrow that points the reading way. From 600px the pills wrap; on phones they are one row that swipes sideways to the screen edges, fading where more pills are past the edge. appearance="media" (default) is for a photo under a scrim (see-through white pills, the emphasised one solid white); appearance="surface" is for the page; appearance="tabs" is a section&apos;s own menu (plain words, the current pill tinted in the link colour, marked aria-current="page").'
      >
        <doc-demo code='<ui-pill-links label="Popular">
  <ui-pill-link href="/report" [icon]="flagIcon" label="Report a problem" />
  <ui-pill-link href="/pay" [icon]="billIcon" label="Pay a bill" />
  <ui-pill-link href="/services" label="All services" [emphasis]="true" />
</ui-pill-links>'>
          <div class="demo-stack">
            <div class="pill-photo">
              <ui-pill-links label="Popular">
                <ui-pill-link href="/navigation" [icon]="flagIcon" label="Report a problem" />
                <ui-pill-link href="/navigation" [icon]="billIcon" label="Pay a bill or fee" />
                <ui-pill-link href="/navigation" [icon]="fileIcon" label="Get a certificate" />
                <ui-pill-link href="/navigation" label="Track an application" />
                <ui-pill-link href="/navigation" label="All services" [emphasis]="true" />
              </ui-pill-links>
            </div>
            <ui-pill-links label="Popular" appearance="surface">
              <ui-pill-link href="/navigation" [icon]="flagIcon" label="Report a problem" />
              <ui-pill-link href="/navigation" [icon]="billIcon" label="Pay a bill or fee" />
              <ui-pill-link href="/navigation" label="All services" [emphasis]="true" />
            </ui-pill-links>
            <ui-pill-links ariaLabel="Section menu" appearance="tabs">
              <ui-pill-link href="/navigation" label="Categories" [current]="true" />
              <ui-pill-link href="/navigation" label="My requests" />
              <ui-pill-link href="/navigation" label="Payments" />
            </ui-pill-links>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Nav rows"
        selector="ui-nav-rows · ui-nav-row"
        [api]="navRowsApi"
        anchor="nav-rows"
        summary='A site&apos;s main sections as large rows with chevrons between hairlines: the top of a phone menu (ui-navbar menuLayout="fullscreen"), above smaller task tiles and links. The open page is marked aria-current="page" and drawn in the primary colour, from current or from the app link navigator. The chevron points the reading way.'
      >
        <doc-demo code='<ui-nav-rows label="Sections">
  <ui-nav-row href="/services" label="Services" [current]="true" />
  <ui-nav-row href="/report" label="Report a problem" />
</ui-nav-rows>'>
          <div class="nav-rows-demo">
            <ui-nav-rows label="Sections">
              <ui-nav-row href="/navigation" label="Services" [current]="true" />
              <ui-nav-row href="/navigation" label="Report a problem" />
              <ui-nav-row href="/navigation" label="Have your say" />
              <ui-nav-row href="/navigation" label="News" />
            </ui-nav-rows>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Menubar"
        selector="ui-menubar"
        [api]="menubarApi"
        [outputs]="menubarOut"
        anchor="nav-menubar"
        summary="Application-style horizontal menu bar with dropdowns, one open at a time. Opening a menu focuses its first enabled item; once one is open, hovering another top item switches to it. ArrowLeft/Right move between the top items (and switch the open menu); ArrowDown opens one. Inside a menu, ArrowUp/Down, Home and End move between items; choosing an item or Escape closes it and returns focus to its top item, and Tab closes it. Menus flip or shift to stay on screen. Import it from @zouriel/ui/menubar (since 0.35.1; inside @zouriel/ui/navigation it put the CDK overlay in every app's first download)."
        [shapes]="'interface UiMenubarMenu { label: string; items: UiMenubarItem[]; }
interface UiMenubarItem { label: string; value: string; disabled?: boolean; }'"
      >
        <doc-demo code='<ui-menubar [menus]="menus" (select)="run($event)" />'>
          <ui-menubar [menus]="menus" />
        </doc-demo>
      </doc-section>

      <doc-section
        name="Bottom nav"
        selector="ui-bottom-nav"
        [api]="bottomApi"
        [outputs]="bottomOut"
        anchor="nav-bottom"
        summary='Mobile-style bottom bar: a nav of buttons, the active one marked aria-current="page". active is a two-way model; map it to a route yourself. It is not fixed to the screen; place it, or set floating for a pill over the page at the bottom of the window (leave UI_BOTTOM_NAV_FLOATING_SPACE under your content). An item with actions is a menu button: pressing it leaves active alone and grows a blob up out of the button with the choices in it, one shape with the bar. A second press, a press outside, Escape or Back closes it; the arrow keys, Home and End move between the choices. Give each item a HugeIcons icon: it is drawn in currentColor, so it follows the theme and the active state. A short string still works, but emoji draw in the platform&apos;s own colours.'
        [shapes]="'interface UiBottomNavItem { label: string; value: string; icon?: string | IconSvgObject; badge?: string|number; anchor?: string; actions?: UiBottomNavAction[]; }
interface UiBottomNavAction { label: string; value: string; icon?: string | IconSvgObject; description?: string; }
interface UiBottomNavActionEvent { item: string; action: string; }'"
      >
        <doc-demo code='<ui-bottom-nav [items]="items" [(active)]="active" label="Sections" />'>
          <ui-bottom-nav [items]="bottom" [(active)]="bottomActive" label="Demo sections" />
        </doc-demo>
        <doc-demo lang="ts + html" [code]="bottomActionsCode">
          <div class="nav-actions-demo">
            <div class="nav-actions-set">
              <ui-segmented label="Choices" [options]="choiceCounts" [(value)]="choiceCount" />
              <ui-segmented label="Bar" [options]="barStyles" [(value)]="barStyle" />
              <span class="step-note" role="status">{{ navChosen() }}</span>
            </div>
            <ui-bottom-nav [items]="bottomNew()" [(active)]="bottomNewActive" [floating]="barStyle() === 'floating'" label="Demo with choices"
                           (action)="navChosen.set('Chosen: ' + $event.action)" />
          </div>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Anchor nav"
        selector="ui-anchor-nav"
        [api]="anchorApi"
        anchor="nav-anchor"
        summary="Scrollspy for a long page: highlights the section in view (IntersectionObserver) and smooth-scrolls to it on click. items name element ids on the page; they are looked up once just after it renders, so sections added later are not watched. A section counts as in view when its top is between offset px from the top of the window and 35% of the way down. The lowest section in that band is current; above the first section (on the page's hero) the first tab is current, and between sections the last one stays; a section that leaves the band is forgotten, so sections stacked while the page loads never leave the last tab lit (0.129.2). offset does not change where a click scrolls to: give the sections a matching scroll-margin-top. The demo below tracks the sections of this page; scroll and watch it."
        [shapes]="'interface UiAnchorItem { id: string; label: string; }'"
      >
        <doc-demo
          lang="ts + html"
          code="import { UiAnchorNav, type UiAnchorItem } from '@zouriel/ui/navigation';

<ui-anchor-nav [items]=&quot;[{ id: 'intro', label: 'Intro' }, { id: 'usage', label: 'Usage' }]&quot; [offset]=&quot;80&quot; />

/* on the sections */
section[id] { scroll-margin-top: 80px; }"
        >
          <div class="boxed"><ui-anchor-nav [items]="anchors" /></div>
        </doc-demo>
        <doc-demo lang="html" code='<ui-anchor-nav appearance="tabs" [sticky]="true" [items]="sections" label="On this page" />'>
          <ui-anchor-nav appearance="tabs" [items]="anchors" label="Sections of this page" />
        </doc-demo>
      </doc-section>

      <doc-section
        name="Language switch"
        selector="ui-language-switch"
        [api]="langApi"
        anchor="nav-language"
        summary="Switches the page's language, direction (UiDirectionService.set), and built-in strings (UiStringsService.set when given). Each option renders in its own language and script with its own lang attribute, never as a flag. Available in link, segmented, and menu appearances."
        shapes="interface UiLanguage { code: string; label: string; dir: 'ltr' | 'rtl'; strings?: Partial<UiStrings>; }"
      >
        <doc-demo
          lang="ts + html"
          code="import { UiLanguageSwitch, type UiLanguage } from '@zouriel/ui/navigation';
import { uiStringsDv } from '@zouriel/ui';

<ui-language-switch [languages]=&quot;langs&quot; appearance=&quot;segmented&quot; />"
        >
          <div class="demo-stack">
            <div class="row">
              <ui-language-switch [languages]="langs" [(value)]="lang" appearance="link" />
              <ui-language-switch [languages]="langs" [(value)]="lang" appearance="segmented" />
              <ui-language-switch [languages]="langs" [(value)]="lang" appearance="menu" />
            </div>
          </div>
        </doc-demo>
      </doc-section>

      <doc-section
        name="Footer"
        selector="ui-footer"
        [api]="footerApi"
        anchor="nav-footer"
        summary="Site footer (contentinfo landmark) with [footer-brand], [footer-aside], and [footer-legal] slots, responsive link columns (grid at min 180px, collapsing into an accordion closed by default under 600px), emergency/key contacts as LTR tel: links, and container-aligned width. Reads semantic tokens only, so wrapping it in ui-theme-provider (such as addu-tourism-branding-ink) recolours the entire footer."
        [shapes]="'interface UiFooterColumn { title: string; links: UiFooterLink[]; card?: boolean; }
interface UiFooterLink { label: string; href: string; external?: boolean; value?: string /* bold, LTR, at the end */; }
interface UiFooterContactRow { text: string; icon?: UiFooterContactIcon /* location, phone, web, mail, clock */; href?: string; ltr?: boolean; }
interface UiFooterContact { label: string; value: string; href?: string; }'"
      >
        <doc-demo
          lang="html"
          code='<ui-theme-provider theme="addu-tourism-branding-ink">
  <ui-footer [columns]="cols" [contacts]="contacts" contactsTitle="In an emergency" legal="© 2026 Harbourside City Council">
    <div footer-brand>Harbourside City</div>
  </ui-footer>
</ui-theme-provider>'
        >
          <div class="demo-stack">
            <ui-footer
              [columns]="footerCols"
              [contacts]="footerContacts"
              contactsTitle="In an emergency"
              legal="© 2026 Harbourside City Council"
            >
              <div footer-brand>
                <strong>Harbourside City</strong><br />Northgate, Harbourside City
              </div>
              <div footer-aside><ui-button size="sm" variant="outline">Subscribe</ui-button></div>
              <div footer-legal>Privacy · Accessibility</div>
            </ui-footer>

            <ui-theme-provider theme="addu-tourism-branding-ink">
              <ui-footer
                [columns]="footerCols"
                [contacts]="footerContacts"
                contactsTitle="In an emergency"
                legal="© 2026 Harbourside City Council"
              >
                <div footer-brand><strong>Harbourside City</strong><br />Dark ink island</div>
                <div footer-aside><ui-button size="sm" variant="primary">Subscribe</ui-button></div>
                <div footer-legal>Privacy · Accessibility</div>
              </ui-footer>
            </ui-theme-provider>
          </div>
        </doc-demo>
        <doc-demo
          lang="html"
          code='<ui-theme-provider theme="addu-hub-ink">
  <ui-footer layout="brand-column" size="page" [columns]="siteCols" [social]="social"
    [contactRows]="contactRows" [legalLinks]="legalLinks" [stripe]="true" legal="© 2026 Harbourside City Council">
    <div footer-brand>Harbourside City Council</div>
  </ui-footer>
</ui-theme-provider>'
        >
          <ui-theme-provider theme="addu-hub-ink">
            <ui-footer
              layout="brand-column"
              size="page"
              [columns]="footerSiteCols"
              [social]="footerSocial"
              [contactRows]="footerContactRows"
              [legalLinks]="footerLegalLinks"
              [stripe]="true"
              legal="© 2026 Harbourside City Council. Content available under an open licence unless stated."
            >
              <div footer-brand>
                <strong>Harbourside City Council</strong>
                <p>The elected local government for the four districts of Harbourside.</p>
              </div>
            </ui-footer>
          </ui-theme-provider>
        </doc-demo>
      </doc-section>
    </doc-page>
  `,
  styles: `
    .pill-photo { padding: var(--ui-space-8) var(--ui-space-5); border-radius: var(--ui-radius); background: var(--ui-scrim-hero), var(--ui-gradient-hero); --ui-page-gutter: var(--ui-space-5); overflow: hidden; }
    .nav-rows-demo, .step-list-demo { max-width: 420px; display: flex; flex-direction: column; gap: var(--ui-space-4); }
    .overlay-demo { position: relative; border-radius: var(--ui-radius); overflow: hidden; }
    .overlay-hero { min-height: 220px; display: flex; align-items: flex-end; padding: calc(var(--ui-navbar-height) + var(--ui-space-6)) var(--ui-space-5) var(--ui-space-6); background: var(--ui-scrim-hero), var(--ui-gradient-hero); }
    .nav-actions-demo { display: flex; flex-direction: column; gap: var(--ui-space-20); }
    .nav-actions-set { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-4); }
    .step-note {
      font-size: 12.5px;
      color: var(--ui-color-text-muted);
    }
    .demo-stack {
      display: flex;
      flex-direction: column;
      gap: var(--ui-space-6);
      margin-bottom: var(--ui-space-4);
    }
    .row {
      display: flex;
      gap: var(--ui-space-3);
    }
    .boxed {
      max-width: 260px;
      padding: var(--ui-space-3);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius);
    }
  `,
})
export class NavigationPage {
  protected readonly Math = Math;
  protected readonly page = signal(3);
  protected readonly step = signal(1);
  protected readonly active = signal('a2');
  protected readonly bottomActive = signal('home');
  protected readonly crumbs: UiBreadcrumb[] = [
    { label: 'Home', value: 'h' },
    { label: 'Docs', value: 'd' },
    { label: 'Nav', value: 'n' },
  ];
  protected readonly steps: UiStep[] = [
    { label: 'Account' },
    { label: 'Plan' },
    { label: 'Payment' },
    { label: 'Done' },
  ];
  protected readonly anchors: UiAnchorItem[] = [
    { id: 'nav-navbar', label: 'Navbar' },
    { id: 'nav-tabs', label: 'Tabs' },
    { id: 'nav-side', label: 'Side nav' },
    { id: 'nav-crumbs', label: 'Breadcrumbs' },
    { id: 'nav-pages', label: 'Pagination' },
    { id: 'nav-stepper', label: 'Stepper' },
    { id: 'nav-menubar', label: 'Menubar' },
    { id: 'nav-bottom', label: 'Bottom nav' },
    { id: 'nav-anchor', label: 'Anchor nav' },
    { id: 'nav-language', label: 'Language switch' },
    { id: 'nav-footer', label: 'Footer' },
  ];
  protected readonly lang = signal('en');
  protected readonly langs: UiLanguage[] = [
    { code: 'en', label: 'English', dir: 'ltr', strings: {} },
    { code: 'dv', label: 'ދިވެހި', dir: 'rtl', strings: uiStringsDv },
  ];
  protected readonly footerCols: UiFooterColumn[] = [
    {
      title: 'Services',
      links: [
        { label: 'Permits', href: '/permits' },
        { label: 'Waste collection', href: '/waste' },
      ],
    },
    {
      title: 'Council',
      links: [
        { label: 'About Harbourside', href: '/about' },
        { label: 'Open data', href: 'https://example.com', external: true },
      ],
    },
  ];
  protected readonly footerSiteCols: UiFooterColumn[] = [
    { title: 'Services', links: [{ label: 'All services', href: '#' }, { label: 'Report a problem', href: '#' }, { label: 'Track an application', href: '#' }] },
    { title: 'Your Council', links: [{ label: 'Mayor and councillors', href: '#' }, { label: 'Meetings and decisions', href: '#' }] },
    { title: 'About', links: [{ label: 'The four districts', href: '#' }, { label: 'News', href: '#' }] },
    {
      title: 'Emergency',
      card: true,
      links: [
        { label: 'Police', href: 'tel:119', value: '119' },
        { label: 'Ambulance', href: 'tel:102', value: '102' },
        { label: 'Fire', href: 'tel:118', value: '118' },
      ],
    },
  ];
  protected readonly footerSocial: UiFooterLink[] = [
    { label: 'Photos', href: 'https://example.com', external: true },
    { label: 'Videos', href: 'https://example.com', external: true },
  ];
  protected readonly footerContactRows: UiFooterContactRow[] = [
    { icon: 'location', text: 'Town Hall, Northgate, Harbourside City' },
    { icon: 'phone', text: '1500', href: 'tel:1500', ltr: true },
    { icon: 'web', text: 'harbourside.example', ltr: true },
    { icon: 'clock', text: 'Sunday to Thursday, 08:00 to 14:00' },
  ];
  protected readonly footerLegalLinks: UiFooterLink[] = [
    { label: 'Accessibility', href: '#' },
    { label: 'Privacy', href: '#' },
  ];
  protected readonly footerContacts: UiFooterContact[] = [
    { label: 'Emergency', value: '119' },
    { label: 'Council hotline', value: '+960 688 5000' },
  ];
  protected readonly menus: UiMenubarMenu[] = [
    {
      label: 'File',
      items: [
        { label: 'New', value: 'new' },
        { label: 'Open', value: 'open' },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', value: 'undo' },
        { label: 'Redo', value: 'redo', disabled: true },
      ],
    },
  ];
  protected readonly bottom: UiBottomNavItem[] = [
    { label: 'Home', value: 'home', icon: Home01Icon },
    { label: 'Search', value: 'search', icon: Search01Icon },
    { label: 'Alerts', value: 'alerts', icon: Notification01Icon, badge: 3 },
    { label: 'Profile', value: 'profile', icon: UserCircleIcon },
  ];
  protected readonly bottomNewActive = signal('home');
  protected readonly barStyle = signal('placed');
  protected readonly barStyles = [{ value: 'placed', label: 'Placed' }, { value: 'floating', label: 'Floating' }];
  protected readonly navChosen = signal('');
  protected readonly choiceCount = signal('2');
  protected readonly choiceCounts = [{ value: '2', label: '2 choices' }, { value: '3', label: '3 choices' }];
  private readonly newChoices: UiBottomNavAction[] = [
    { label: 'Event', value: 'event', icon: Calendar03Icon, description: 'Invitations, replies and an album' },
    { label: 'Album for a client', value: 'album', icon: Album02Icon, description: 'Share the photos you took' },
    { label: 'Template', value: 'template', icon: File01Icon },
  ];
  protected readonly bottomNew = computed<UiBottomNavItem[]>(() => [
    { label: 'Home', value: 'home', icon: Home01Icon },
    { label: 'Alerts', value: 'alerts', icon: Notification01Icon, badge: 3 },
    { label: 'New', value: 'new', icon: PlusSignIcon, actions: this.newChoices.slice(0, Number(this.choiceCount())) },
    { label: 'Search', value: 'search', icon: Search01Icon },
    { label: 'Profile', value: 'profile', icon: UserCircleIcon },
  ]);
  protected readonly bottomActionsCode = `items: UiBottomNavItem[] = [
  { label: 'Home', value: 'home', icon: Home01Icon },
  { label: 'New', value: 'new', icon: PlusSignIcon, actions: [
    { label: 'Event', value: 'event', icon: Calendar03Icon, description: 'Invitations, replies and an album' },
    { label: 'Album for a client', value: 'album', icon: Album02Icon },
  ] },
];

<ui-bottom-nav floating [items]="items" [(active)]="active" (action)="create($event.action)" />`;
  protected readonly navGroups: UiSideNavGroup[] = [
    {
      label: 'Main',
      items: [
        { label: 'Dashboard', value: 'a1', icon: DashboardSquare01Icon },
        { label: 'Reports', value: 'a2', icon: Analytics01Icon },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'Settings', value: 'a3', icon: Settings01Icon },
        { label: 'Billing', value: 'a4', icon: CreditCardIcon, badge: 'pro' },
      ],
    },
  ];

  protected readonly officialBannerApi: ApiRow[] = [
    { name: 'text', type: 'string (required)', default: '—', desc: 'The full line, shown from 44rem.' },
    { name: 'shortText', type: 'string', default: 'text', desc: 'The line on phones.' },
    { name: 'verifyLabel', type: 'string', default: "strings.officialBannerVerify ('How to verify')", desc: 'The disclosure button text.' },
    { name: 'label', type: 'string', default: 'undefined', desc: 'Accessible name of the strip (a section).' },
    { name: '[banner-links]', type: 'slot', default: '—', desc: 'A list of utility links (from 64rem).' },
    { name: '[banner-details]', type: 'slot', default: '—', desc: 'The advice the disclosure opens (two columns from 44rem).' },
  ];
  protected readonly navbarApi: ApiRow[] = [
    { name: 'stripe', type: 'boolean', default: 'false', desc: 'The theme brand stripe (--ui-brand-stripe) along the top edge (0.137.0).' },
    { name: 'linksAlign', type: "'start' | 'end' | 'center'", default: "'start'", desc: 'Links after the brand, beside the actions (end), or centred between the brand and the actions (center, 0.137.0).' },
    { name: 'menuLayout', type: "'drawer' | 'fullscreen'", default: "'drawer'", desc: 'With menu: a side drawer, or a menu that covers the whole screen (0.129.0); pair it with ui-nav-rows.' },
    { name: 'overlay', type: 'boolean', default: 'false', desc: 'Lie over the hero (takes no room: --ui-navbar-height), transparent with white text until the page scrolls past overlayThreshold or the menu opens; solid under prefers-reduced-transparency and forced colours.' },
    { name: 'overlayThreshold', type: 'number', default: '24', desc: 'Pixels of scroll before an overlay bar turns solid.' },
    { name: 'navCase', type: "'none' | 'upper'", default: "'none'", desc: 'upper: links in small upper case with --ui-nav-letter-spacing and --ui-nav-font-size (none in Dhivehi). Links are not underlined until hovered; the aria-current="page" link is.' },
    { name: 'width', type: "'full' | 'page'", default: "'full'", desc: 'page: edge to edge, no side or top border, content on the page column (--ui-page-max-width, --ui-page-gutter), lined up with the page below.' },
    { name: 'menu', type: 'boolean', default: 'false', desc: 'Below 64rem, hide the links and show a menu button that opens a drawer (end side) with the [navbar-drawer] content.' },
    { name: 'menuLabel', type: 'string', default: "strings.menu ('Menu')", desc: 'The menu button name and the drawer title.' },
    { name: 'menuOpen', type: 'model<boolean>', default: 'false', desc: 'Whether the menu drawer is open ([(menuOpen)]).' },
    {
      name: 'label',
      type: 'string',
      default: 'undefined',
      desc: 'Accessible name for the <nav>. Set it when the page has more than one navigation landmark.',
    },
    {
      name: 'sticky',
      type: 'boolean',
      default: 'false',
      desc: 'Stick to the top of its scroll container (position: sticky on the host).',
    },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass surface.' },
    { name: 'radius', type: 'boolean', default: 'UiConfig.radius', desc: 'Rounded corners.' },
    { name: '[navbar-brand]', type: 'slot', default: '—', desc: 'Left: logo or product name.' },
    {
      name: '(default)',
      type: 'slot',
      default: '—',
      desc: 'Middle: links. ui-link or ui-button with href mark the open page themselves (aria-current, a selected look) through the link navigator (provideUiRouterLinks, 0.87.0).',
    },
    {
      name: '[navbar-actions]',
      type: 'slot',
      default: '—',
      desc: 'Right: buttons. A wrapping div or span lays its children out in a row with a gap.',
    },
  ];
  protected readonly tabsApi: ApiRow[] = [
    {
      name: 'tabs: selectedIndex',
      type: 'number',
      default: '0',
      desc: 'Two-way (`[(selectedIndex)]`). Index of the selected tab.',
    },
    { name: 'tabs: label', type: 'string', default: "'Tabs'", desc: 'tablist aria-label.' },
    {
      name: 'tabs: scrollButtons',
      type: 'boolean',
      default: 'true',
      desc: 'When a line or glow strip is wider than its space it scrolls with a fade; this also shows a round arrow button on each edge with tabs past it (mirrored in RTL). The buttons are pointer help only: out of the tab order and hidden from screen readers, which move with the arrow keys.',
    },
    {
      name: 'tabs: align',
      type: "'start' | 'center' | 'fill'",
      default: "'start'",
      desc: "Where the tabs sit along the strip. 'center' centres them while they fit; 'fill' gives every tab an equal share and ellipsizes long labels.",
    },
    {
      name: 'tabs: appearance',
      type: "'line' | 'glow' | 'pill'",
      default: "'line'",
      desc: "'line' is the existing underline and full-width rule. 'glow' removes both and moves a soft accent glow to the selected label. 'pill' uses full-radius bordered tabs, wraps on narrow widths, and removes the underline rule.",
    },
    {
      name: 'tab: (empty)',
      type: 'strip-only',
      default: '—',
      desc: 'When no tab has panel content, only the strip renders: no panel gap, no tabpanel linkage.',
    },
    { name: 'tab: label', type: 'string (required)', default: '—', desc: 'Tab button text.' },
    {
      name: 'tab: badge',
      type: 'string | number | null',
      default: 'null',
      desc: 'A small count after the label (unread messages); nothing for null, empty or 0 (0.79.0). In pill appearance it is plain text in parentheses, e.g. All open (38).',
    },
    {
      name: 'tab: badgeLabel',
      type: 'string',
      default: '—',
      desc: 'What screen readers hear for the badge instead of the bare number ("3 new").',
    },
    { name: 'tab: busy / busyLabel', type: 'boolean / string', default: "false / 'Working'", desc: 'A small quiet ring turns after the label while something works behind the tab, and screen readers hear busyLabel (0.145.0).' },
    { name: 'tab: controls', type: 'string', default: '—', desc: 'The id of a panel the app keeps outside ui-tabs, for aria-controls (0.145.0).' },
    { name: 'tab: disabled', type: 'boolean', default: 'false', desc: 'Disable the tab.' },
    {
      name: 'tab: icon',
      type: 'IconSvgObject',
      default: 'undefined',
      desc: 'HugeIcons icon drawn before the label.',
    },
    {
      name: 'tab: iconOnly',
      type: 'boolean',
      default: 'false',
      desc: 'Show only the icon (needs icon). The label stays the accessible name and tooltip.',
    },
    {
      name: 'tab: anchor',
      type: 'string',
      default: 'undefined',
      desc: "A uiTourAnchor id for this tab's button, so a tour step can point at it.",
    },
    { name: 'tab: (default)', type: 'slot', default: '—', desc: 'The panel content.' },
  ];
  protected readonly sideApi: ApiRow[] = [
    { name: 'groups', type: 'UiSideNavGroup[]', default: '[]', desc: 'Grouped items.' },
    {
      name: 'active',
      type: 'string',
      default: "''",
      desc: 'Two-way (`[(active)]`). Value of the active item; set on click.',
    },
    { name: 'label', type: 'string', default: "'Sidebar'", desc: 'nav aria-label.' },
  ];
  protected readonly sideOut: ApiRow[] = [
    {
      name: 'navigate',
      type: 'UiSideNavItem',
      default: '—',
      desc: 'Item activated (not for disabled items or modified link clicks).',
    },
  ];
  protected readonly crumbApi: ApiRow[] = [
    { name: 'items', type: 'UiBreadcrumb[]', default: '[]', desc: 'Trail items.' },
    {
      name: 'separator',
      type: 'string',
      default: "'/'",
      desc: 'Text between items (hidden from screen readers).',
    },
  ];
  protected readonly crumbOut: ApiRow[] = [
    {
      name: 'navigate',
      type: 'UiBreadcrumb',
      default: '—',
      desc: 'An item without href, other than the last, was clicked.',
    },
  ];
  protected readonly pageApi: ApiRow[] = [
    {
      name: 'page',
      type: 'number',
      default: '1',
      desc: 'Two-way (`[(page)]`). Current page, 1-based; clicks are clamped to 1…total.',
    },
    { name: 'total', type: 'number', default: '1', desc: 'Total pages.' },
    { name: 'siblings', type: 'number', default: '1', desc: 'Pages shown around current.' },
    { name: 'label', type: 'string', default: "'Pagination'", desc: 'nav aria-label.' },
  ];
  protected readonly flagIcon = Flag01Icon;
  protected readonly billIcon = Invoice01Icon;
  protected readonly fileIcon = File01Icon;
  protected readonly wizardSteps: UiStep[] = [
    { label: 'Applicant' }, { label: 'Plot' }, { label: 'Project details' }, { label: 'Documents' }, { label: 'Fees and payment' }, { label: 'Check and submit' },
  ];
  protected readonly wizardStep = signal(1);
  protected readonly wizardFurthest = signal(1);
  protected wizardNext(): void {
    const next = this.wizardStep() >= this.wizardSteps.length - 1 ? 0 : this.wizardStep() + 1;
    this.wizardStep.set(next);
    this.wizardFurthest.set(next === 0 ? 0 : Math.max(this.wizardFurthest(), next));
  }
  protected readonly stepListApi: ApiRow[] = [
    { name: 'variant', type: "'list'", default: "'default'", desc: 'The wizard step list (from 1024px) and the one-line progress under it.' },
    { name: 'steps', type: 'UiStep[]', default: '[]', desc: 'Ordered steps.' },
    { name: 'active', type: 'number', default: '0', desc: 'The current step.' },
    { name: 'reachable', type: 'number', default: '-1', desc: 'The last step a person may choose; steps up to it, other than the current one, are buttons.' },
    { name: 'label', type: 'string', default: "''", desc: 'The list name.' },
  ];
  protected readonly stepListOut: ApiRow[] = [
    { name: 'stepSelect', type: 'number', default: '', desc: 'The index of a reachable step that was chosen.' },
  ];
  protected readonly pillLinksApi: ApiRow[] = [
    { name: 'label', type: 'string', default: 'null', desc: 'ui-pill-links: the word before the pills ("Popular"); names the landmark.' },
    { name: 'ariaLabel', type: 'string', default: 'null', desc: 'ui-pill-links: the landmark name when there is no visible label.' },
    { name: 'appearance', type: "'media' | 'surface' | 'tabs'", default: "'media'", desc: 'ui-pill-links: over a photo (white, see-through), on the page, or a section menu (tabs: plain words, the current pill tinted).' },
    { name: 'href', type: 'string (required)', default: '—', desc: 'ui-pill-link: where it goes.' },
    { name: 'label', type: 'string (required)', default: '—', desc: 'ui-pill-link: its text.' },
    { name: 'icon', type: 'IconSvgObject', default: 'null', desc: 'ui-pill-link: a HugeIcons icon before the text (decorative).' },
    { name: 'emphasis', type: 'boolean', default: 'false', desc: 'ui-pill-link: the way onward, filled with an arrow.' },
    { name: 'current', type: 'boolean', default: 'false', desc: 'ui-pill-link: the page being shown (aria-current="page"); a tinted pill in tabs (0.137.0).' },
    { name: 'target', type: 'string', default: 'null', desc: 'ui-pill-link: the link target.' },
  ];
  protected readonly navRowsApi: ApiRow[] = [
    { name: 'label', type: 'string', default: 'null', desc: 'ui-nav-rows: the navigation landmark name.' },
    { name: 'href', type: 'string (required)', default: '—', desc: 'ui-nav-row: where it goes.' },
    { name: 'label', type: 'string (required)', default: '—', desc: 'ui-nav-row: its text.' },
    { name: 'current', type: 'boolean | null', default: 'null', desc: 'ui-nav-row: marks the open page; null asks the app link navigator.' },
  ];
  protected readonly stepApi: ApiRow[] = [
    { name: 'steps', type: 'UiStep[]', default: '[]', desc: 'Ordered steps.' },
    {
      name: 'active',
      type: 'number',
      default: '0',
      desc: 'Index of the current step. Steps before it show as done; set it past the last to show all done.',
    },
    {
      name: 'orientation',
      type: "'horizontal' | 'vertical'",
      default: "'horizontal'",
      desc: 'Vertical stacks the steps and shows a uiStepBody template under each.',
    },
    {
      name: 'variant',
      type: "'default' | 'dots'",
      default: "'default'",
      desc: 'Dots: small dots only, labels kept for screen readers and as tooltips.',
    },
    {
      name: 'tone',
      type: "'primary' | 'success'",
      default: "'primary'",
      desc: 'The colour of finished and current steps.',
    },
    {
      name: 'label',
      type: 'string',
      default: "''",
      desc: 'An accessible name for the list of steps.',
    },
    {
      name: 'uiStepBody',
      type: 'ng-template',
      default: '—',
      desc: 'Content under each step in a vertical stepper; context: $implicit (the step), index, state (done | active | todo).',
    },
  ];
  protected readonly menubarApi: ApiRow[] = [
    { name: 'menus', type: 'UiMenubarMenu[]', default: '[]', desc: 'Top-level menus.' },
  ];
  protected readonly menubarOut: ApiRow[] = [
    { name: 'select', type: 'UiMenubarItem', default: '—', desc: 'Chosen item.' },
  ];
  protected readonly bottomApi: ApiRow[] = [
    {
      name: 'label',
      type: 'string',
      default: 'undefined',
      desc: 'Accessible name for the <nav>. Set it when the page has more than one navigation landmark.',
    },
    {
      name: 'items',
      type: 'UiBottomNavItem[]',
      default: '[]',
      desc: "Destinations. actions turns one into a menu button (see above). A truthy badge shows as a red pill with its text; anchor is a uiTourAnchor id for that item's button, so a tour step can point at it.",
    },
    {
      name: 'active',
      type: 'string',
      default: "''",
      desc: 'Two-way (`[(active)]`). Value of the active item; set on click.',
    },
    { name: 'glass', type: 'boolean', default: 'UiConfig.glass', desc: 'Glass surface.' },
    { name: 'floating', type: 'boolean', default: 'false', desc: 'A see-through pill fixed at the bottom of the window (380px at most, 12px from the edges and the safe area), whatever glass says.' },
    {
      name: 'iconSize',
      type: 'number',
      default: '22',
      desc: 'Drawn-icon size in px. String icons ignore it.',
    },
  ];
  protected readonly bottomOut: ApiRow[] = [
    { name: 'action', type: 'UiBottomNavActionEvent', default: '—', desc: "{ item, action }: a choice in an item's blob was made. The blob has closed and focus is back on the button." },
  ];
  protected readonly anchorApi: ApiRow[] = [
    { name: 'appearance', type: "'list' | 'tabs'", default: "'list'", desc: 'tabs: a horizontal tab bar under a page hero; scrolls sideways on phones, centred from 900px; the current tab is underlined and has aria-current.' },
    { name: 'sticky', type: 'boolean', default: 'false', desc: 'Stay under the site header while the page scrolls.' },
    { name: 'stickyTop', type: 'string', default: "'var(--ui-navbar-height)'", desc: 'Where a sticky bar stops (a CSS length).' },
    { name: 'label', type: 'string', default: "''", desc: 'Accessible name; "On this page" in the current language when empty.' },
    {
      name: 'items',
      type: 'UiAnchorItem[]',
      default: '[]',
      desc: 'Section links (by element id).',
    },
    {
      name: 'offset',
      type: 'number',
      default: '80',
      desc: 'Height in px of a fixed header: a section counts as in view only below it. Read once at init; does not change where a click scrolls to.',
    },
  ];
  protected readonly langApi: ApiRow[] = [
    {
      name: 'languages',
      type: 'UiLanguage[]',
      default: 'required',
      desc: 'Available languages with code, label, dir, and optional strings.',
    },
    {
      name: 'value',
      type: 'string',
      default: 'page lang',
      desc: 'Two-way ([(value)]) active language code.',
    },
    {
      name: 'appearance',
      type: "'link' | 'segmented' | 'menu'",
      default: "'link'",
      desc: 'Visual presentation.',
    },
    {
      name: 'label',
      type: 'string',
      default: 'strings.language',
      desc: 'Accessible name for the control.',
    },
  ];
  protected readonly footerApi: ApiRow[] = [
    { name: 'phoneColumns', type: "'accordion' | 'open'", default: "'accordion'", desc: 'Under 600px: fold each column into a button (accordion), or keep them open two to a row (open, 0.129.0). With open, a card column takes the whole row.' },
    {
      name: 'columns',
      type: 'UiFooterColumn[]',
      default: '[]',
      desc: 'Link columns; each renders as a named <nav> and collapses to an accordion under 600px. card: true draws one as a raised card (--ui-footer-card-bg, --ui-footer-card-title-color, --ui-footer-card-radius); --ui-footer-bg and --ui-footer-title-font set the footer itself; --ui-footer-link-size, --ui-footer-link-gap, --ui-footer-pad-block and --ui-footer-gap its link size, the space between links, its padding above and below and the gap between its rows. A link is never under 24px tall.',
    },
    {
      name: 'contacts',
      type: 'UiFooterContact[]',
      default: '[]',
      desc: 'Key/emergency numbers rendered as LTR tel: links.',
    },
    {
      name: 'contactsTitle',
      type: 'string',
      default: "''",
      desc: 'Heading above the contacts row.',
    },
    { name: 'legal', type: 'string', default: "''", desc: 'Copyright / legal line.' },
    {
      name: 'label',
      type: 'string',
      default: "''",
      desc: 'Accessible name for the contentinfo landmark.',
    },
    {
      name: 'size',
      type: "'sm' | 'md' | 'lg' | 'xl' | 'full' | 'page'",
      default: "'xl'",
      desc: 'Max-width container size matching ui-container (page: --ui-page-max-width and --ui-page-gutter).',
    },
    {
      name: 'layout',
      type: "'stacked' | 'brand-column'",
      default: "'stacked'",
      desc: 'brand-column: from 1100px the brand block (and social row) is a wider first column beside the link columns.',
    },
    { name: 'social', type: 'UiFooterLink[]', default: '[]', desc: 'Social media links under the brand block; hidden when empty.' },
    { name: 'socialLabel', type: 'string', default: "'Social media'", desc: 'Accessible name of the social list.' },
    {
      name: 'contactRows',
      type: 'UiFooterContactRow[]',
      default: '[]',
      desc: 'Address, phone, web and hours row with optional icons (location, phone, web, mail, clock); ltr isolates numbers and addresses.',
    },
    { name: 'contactRowsLabel', type: 'string', default: "''", desc: 'Accessible name of the contact row list.' },
    { name: 'legalLinks', type: 'UiFooterLink[]', default: '[]', desc: 'Accessibility, privacy and other legal links in the base row.' },
    { name: 'stripe', type: 'boolean', default: 'false', desc: 'The theme brand stripe (--ui-brand-stripe) along the bottom edge.' },
    { name: '[footer-brand]', type: 'slot', default: '—', desc: 'Logo, name, address, hours.' },
    {
      name: '[footer-aside]',
      type: 'slot',
      default: '—',
      desc: 'Subscribe field or secondary action.',
    },
    {
      name: '[footer-legal]',
      type: 'slot',
      default: '—',
      desc: 'Privacy and social links beside the legal line.',
    },
  ];
}
