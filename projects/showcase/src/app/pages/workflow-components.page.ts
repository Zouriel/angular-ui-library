import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UiButton, UiSegmented, type UiSegmentedOption } from '@zouriel/ui/button';
import { UiSelect, type UiSelectOption } from '@zouriel/ui/form';
import { UiTab, UiTabs } from '@zouriel/ui/tabs';
import {
  UI_WORKFLOW_CLOCK,
  UiWorkflowAudit,
  UiWorkflowGlobalSettings,
  UiWorkflowPanel,
  UiWorkflowPermissions,
  UiWorkflowStateBadge,
  UiWorkflowTasksDrawer,
  type UiWfRecord,
  type UiWfTone,
  type UiWorkflowPanelLayout,
} from '@zouriel/ui/workflow';
import { DocDemo, DocPage, DocSection, type ApiRow } from '../docs/docs-ui';
import { WorkflowPlayground, type DemoApplication } from './workflow-playground';

/** Who the demos act as when the page opens: the head of office, who sees every button. */
const DEFAULT_USER = 'hana';
/** The playground's record type. */
const ENTITY = 'application';

@Component({
  selector: 'page-workflow-components',
  imports: [
    FormsModule, RouterLink, UiButton, UiSegmented, UiSelect, UiTab, UiTabs,
    UiWorkflowAudit, UiWorkflowGlobalSettings, UiWorkflowPanel, UiWorkflowPermissions,
    UiWorkflowStateBadge, UiWorkflowTasksDrawer,
    DocDemo, DocPage, DocSection,
  ],
  providers: [{ provide: UI_WORKFLOW_CLOCK, useFactory: () => inject(WorkflowPlayground).now }],
  template: `
    <doc-page eyebrow="Flagship" title="Workflow components"
      lead="Everything an app puts on its own pages once workflows run: a record's workflow on the record's page, a task button in the header that opens people's tasks (and, for those who may fix them, stopped workflows), an audit log for admins, and the pieces of a workflow settings page. Each one talks to the engine through the workflow API, and each person only sees what they may do.">

      <div class="where" aria-labelledby="where-title">
        <h2 id="where-title" class="where-title">Which component goes where</h2>
        <dl class="where-list">
          <div><dt>A record's page</dt><dd><a routerLink="." fragment="panel">Workflow panel</a></dd></div>
          <div><dt>Approvals and tasks</dt><dd><a routerLink="." fragment="tasks-drawer">My tasks drawer</a> (in the app's header; everyone's tasks for admins)</dd></div>
          <div><dt>Admin pages</dt><dd><a routerLink="." fragment="audit">Audit log</a> (a stopped workflow is fixed from the record's panel or the tasks drawer)</dd></div>
          <div><dt>A settings page</dt><dd><a routerLink="." fragment="permissions">Permissions</a> and <a routerLink="." fragment="global-settings">global settings</a> (<a routerLink="." fragment="settings-page">put together</a>)</dd></div>
          <div><dt>The builder page</dt><dd>See <a routerLink="/workflow-builder">Workflow builder</a></dd></div>
        </dl>
      </div>

      @if (pg.online() === false) {
        <p class="offline">The playground server isn't reachable, so the live demos can't load. <ui-button size="sm" variant="outline" routerLink="/workflow-studio">Open the studio for setup steps</ui-button></p>
      } @else {
        <div class="picker">
          <div class="picker-row">
            <ui-select class="pick" size="sm" label="You are" [options]="userOptions()" [ngModel]="user()" (ngModelChange)="user.set($event)" />
            <ui-select class="pick" size="sm" label="Application" [options]="appOptions()" [ngModel]="appId()" (ngModelChange)="appId.set($event)" />
          </div>
          <p class="picker-hint">Every demo below acts as this person, on this application, in your private playground sandbox. Start over shows to the head of office once an application has moved on from Draft.</p>
          @if (prepError()) { <p class="err">{{ prepError() }}</p> }
        </div>
      }

      <doc-section name="Workflow panel" anchor="panel" selector="ui-workflow-panel" [api]="panelApi" [outputs]="panelOutputs"
        summary="The record's workflow on the record's own page: its states as a stepper (green for states it has been through; ahead only the way forward, so an outcome such as Rejected or Cancelled, or a detour whose moves only lead back such as More information needed (when the engine sends each state's next states), shows once the record reaches it), what happened in each, and in the current state the moves this person may make, with their forms and confirmations, open tasks and manual workflows. Use it when the workflow is part of the page's story; choose a vertical or horizontal panel, a compact one for a side column or details card (a badge, a strip of states, the actions and one history), or a drawer that waits on the screen's edge as a rail of dots when the page is busy. A record type with no lifecycle still shows its manual workflows, open tasks and history. Under Running (Stopped, when all of them stopped) it lists the record's workflows still going, each opening its steps; one that stopped (a payment the bank refused, say) opens by itself, and people who may intervene try it again, skip the step giving what it would have produced, or cancel it, right there. A timer that keeps failing (a reminder, or the record's automatic move or time limit) is parked by the engine and stops its instance too: Try again re-arms it and Skip drops it. When it is the record's own lifecycle, a Needs attention banner gives the reason, with Try again and Skip for people who may intervene; the record's moves still work, and any move clears it. When the record view carries a publicProcessingTime (the lifecycle sets one and lets the app show it), the panel adds a line, Usual processing time, under the state.">
        @if (ready(); as id) {
          <div class="actions">
            <ui-button size="sm" variant="outline" [disabled]="busy() || !stoppable()" (click)="stopPayment()">Show a stopped payment</ui-button>
            <span class="note">
              @if (!stoppable()) {
                Every application is already past approval, so there is no payment left to make fail. Reset one (Start over, as the head of office) to try again.
              } @else if (stoppable()!.id + '' !== id) {
                This application is already past approval, so the demo uses {{ stoppable()!.title }}: it approves it and has finance sign it off while the demo bank is down. The payment fails, and the panel (switched to that application) shows it under Stopped with Try again, Skip and Cancel.
              } @else {
                Approves this application and has finance sign it off while the demo bank is down: the payment fails, and the panel shows it under Stopped with Try again, Skip and Cancel (the bank is back by then).
              }
            </span>
          </div>
          <ui-segmented size="sm" label="Layout" [options]="layouts" [value]="layout()" (valueChange)="layout.set($any($event))" />
          @if (layout() === 'vertical' || layout() === 'horizontal' || layout() === 'compact') {
            <div class="frame" [attr.data-layout]="layout()">
              <!-- Reloaded (not drawn again) after the page itself changes the application. -->
              <ui-workflow-panel [entity]="entity" [entityId]="id" [layout]="layout()" [api]="api()" title="Application workflow" (changed)="onPanelChanged()" />
            </div>
          } @else {
            <div class="frame hint">
              <p>The panel is on the {{ layout() === 'side-drawer' ? 'right edge' : 'bottom edge' }} of the screen as a rail of dots: one per state, green up to where the application is now. Hover it with a mouse to peek, or tap or click it to open the drawer.</p>
              <p>The side rail is <code>--ui-wf-rail-size</code> wide (28px) at every screen size and sits over the page, so a page that shows one keeps at least that much room on that side, e.g. <code>padding-inline-end: calc(var(--ui-wf-rail-size) + var(--ui-space-2))</code>.</p>
            </div>
            <ui-workflow-panel [entity]="entity" [entityId]="id" [layout]="layout()" [api]="api()" title="Application workflow" (changed)="onPanelChanged()" />
          }
        }
        <doc-demo [code]="panelCode"></doc-demo>
      </doc-section>

      <doc-section name="My tasks drawer" anchor="tasks-drawer" selector="ui-workflow-tasks-drawer" [api]="drawerApi" [outputs]="drawerOutputs"
        summary="Where people work through their approvals and tasks: a button for the app's header with the number open (red when one is overdue) that opens them in a drawer, open or finished, each opening its decision with its form. People act from any page; open it from code too, for a link in an email or a keyboard shortcut. With scope=&quot;all&quot; it lists everyone's tasks, for admins. People who may intervene also find stopped workflows here, counted in the badge (red) and listed above the tasks: automations, a lifecycle's runs and records whose lifecycle is stuck (named &quot;lifecycle · record&quot;), each opening with try again, skip and cancel.">
        @if (online()) {
          <!-- Not drawn again on changes (that would close it after every decision): it counts again itself, or on refresh(). -->
          <div class="app-bar">
            <span class="app-name">Scholarship office</span>
            <ui-workflow-tasks-drawer [api]="api()" (decided)="onDecided()" />
          </div>
          <div class="actions">
            <ui-button size="sm" variant="outline" [disabled]="busy() || !approvable()" (click)="makeTasks()">Approve another application</ui-button>
            <span class="note">No tasks yet? Approving one starts the finance sign-off: a task for Farah (finance), and for large amounts one for Hana (head of office) too.</span>
          </div>
        }
        <doc-demo [code]="drawerCode"></doc-demo>
      </doc-section>

      <doc-section name="Audit log" anchor="audit" selector="ui-workflow-audit" [api]="auditApi"
        summary="The tamper-evident audit log: filter by record or kind, page back through older entries, open an entry for its before and after values, export it as CSV, and check the hash chain. Use it on an admin page, or scoped to one record (as here) on that record's page. Reading it needs admin rights, so applicants see the engine's refusal.">
        @if (ready(); as id) {
          @for (k of [rev()]; track k) {
            <div class="frame scroll"><ui-workflow-audit [entity]="entity" [entityId]="id" [api]="api()" [pageSize]="20" /></div>
          }
        }
        <doc-demo [code]="auditCode"></doc-demo>
      </doc-section>

      <doc-section name="State badge" anchor="state-badge" selector="ui-workflow-state-badge" [api]="badgeApi"
        summary="A record's state as a small coloured chip, in the tone its lifecycle gives it. Use it in tables and cards wherever a record's state is listed; the workflow panel uses it too.">
        <doc-demo [code]="badgeCode">
          <div class="badges">
            @for (t of tones; track t.tone) { <ui-workflow-state-badge [label]="t.label" [tone]="t.tone" /> }
          </div>
          @if (record(); as r) {
            <p class="live">This application now: <ui-workflow-state-badge [label]="r.stateLabel ?? r.state ?? ''" [tone]="r.stateTone" /></p>
          }
        </doc-demo>
      </doc-section>

      <doc-section name="Permissions" anchor="permissions" selector="ui-workflow-permissions" [api]="permissionsApi" [outputs]="permissionsOutputs"
        summary="Who may do what in every published workflow, on one page: who may make each lifecycle move, start a record over, press a start button, and decide each approval or task. Saving publishes a new version with only those changes, and says how many existing records follow it and how many stay on an older version that differs. Use it on a settings page so admins can swap people without opening the builder; people who may not publish see it read-only.">
        @if (online()) {
          @for (k of [user()]; track k) {
            <div class="frame scroll"><ui-workflow-permissions [api]="api()" (saved)="onChanged()" /></div>
          }
        }
        <doc-demo [code]="permissionsCode"></doc-demo>
      </doc-section>

      <doc-section name="Global settings" anchor="global-settings" selector="ui-workflow-global-settings" [api]="settingsApi" [outputs]="settingsOutputs"
        summary="The app-wide workflow settings: working hours and holidays, defaults for new steps, notification channels, which addresses webhooks may call, audit retention and masking, pausing triggers per record type, what is being watched, and what the app lets workflows use. The engine checks every field on save; what it refuses is shown next to each field, with the sections marked. Use it on a settings page; without an API, bind settings and save them yourself.">
        @if (online()) {
          @for (k of [user()]; track k) {
            <div class="settings-box"><ui-workflow-global-settings class="settings" [api]="api()" /></div>
          }
        }
        <doc-demo [code]="settingsCode"></doc-demo>
      </doc-section>

      <doc-section name="Putting a settings page together" anchor="settings-page" selector="your app's settings page"
        summary="The library has no settings page of its own: the app decides where each piece goes, next to its other settings. A typical Workflow settings page has three tabs: Workflows (the list and the builder, on their own route), Permissions and Global settings. Here is one, live.">
        @if (online()) {
          <div class="frame">
            <ui-tabs label="Workflow settings" [(selectedIndex)]="settingsTab">
              <ui-tab label="Workflows">
                <div class="tab-intro">
                  <p>Workflows are designed in the builder. Most apps list them here and open the builder on its own route.</p>
                  <ui-button size="sm" variant="outline" routerLink="/workflow-builder">Open the Workflow builder page</ui-button>
                </div>
              </ui-tab>
              <ui-tab label="Permissions">
                @if (settingsTab() === 1) { <ui-workflow-permissions [api]="api()" /> }
              </ui-tab>
              <ui-tab label="Global settings">
                @if (settingsTab() === 2) { <div class="settings-box"><ui-workflow-global-settings class="settings" [api]="api()" /></div> }
              </ui-tab>
            </ui-tabs>
          </div>
        }
        <doc-demo lang="ts" [code]="settingsPageCode"></doc-demo>
      </doc-section>
    </doc-page>
  `,
  styles: `
    .where { margin-bottom: var(--ui-space-6); padding: var(--ui-space-4); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); background: var(--ui-color-surface); }
    .where-title { margin: 0 0 var(--ui-space-3); font-size: var(--ui-font-size-md, 15px); font-weight: 600; }
    .where-list { margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: var(--ui-space-3) var(--ui-space-4); }
    .where-list div { min-width: 0; }
    .where-list dt { font-size: var(--ui-font-size-sm); color: var(--ui-color-text-muted); }
    .where-list dd { margin: 2px 0 0; font-size: 14px; }
    .where-list a { color: var(--ui-color-primary); }
    .picker { display: flex; flex-direction: column; gap: var(--ui-space-2); padding: var(--ui-space-3) var(--ui-space-4); margin-bottom: var(--ui-space-2);
      border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); background: var(--ui-color-surface-raised, var(--ui-color-surface)); }
    .picker-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--ui-space-3); }
    .picker-hint { margin: 0; font-size: 13px; color: var(--ui-color-text-secondary); max-width: 72ch; text-wrap: pretty; }
    .pick { flex: 1 1 220px; min-width: 0; max-width: 340px; }
    .pick.wide { display: block; max-width: 520px; }
    .err { margin: 0; font-size: 13px; color: var(--ui-color-danger); }
    .frame { min-width: 0; padding: var(--ui-space-4); margin: var(--ui-space-3) 0 var(--ui-space-4); border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); background: var(--ui-color-surface); }
    .frame[data-layout="vertical"], .frame[data-layout="compact"] { max-width: 460px; }
    .frame.scroll { max-height: 560px; overflow: auto; }
    .hint p { margin: 0; font-size: 13.5px; color: var(--ui-color-text-secondary); max-width: 70ch; text-wrap: pretty; }
    .offline { display: flex; align-items: center; gap: var(--ui-space-3); flex-wrap: wrap; margin: 0 0 var(--ui-space-4); }
    .app-bar { display: flex; align-items: center; justify-content: space-between; gap: var(--ui-space-3); flex-wrap: wrap; padding: var(--ui-space-2) var(--ui-space-4);
      margin: var(--ui-space-3) 0; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius); background: var(--ui-color-surface); }
    .app-name { font-weight: 600; font-size: 14px; }
    .actions { display: flex; align-items: center; flex-wrap: wrap; gap: var(--ui-space-2) var(--ui-space-3); margin-bottom: var(--ui-space-4); }
    .note { flex: 1 1 260px; margin: 0; font-size: 13px; color: var(--ui-color-text-secondary); max-width: 70ch; }
    .badges { display: flex; flex-wrap: wrap; gap: var(--ui-space-2); }
    .live { display: flex; align-items: center; flex-wrap: wrap; gap: var(--ui-space-2); margin: 0; font-size: 13.5px; color: var(--ui-color-text-secondary); }
    /* Global settings stacks its section list above the form through a container query, which needs a container around it. */
    .settings-box { container-type: inline-size; margin: var(--ui-space-3) 0 var(--ui-space-4); }
    .settings { display: grid; min-height: 520px; }
    .tab-intro { display: flex; flex-direction: column; align-items: flex-start; gap: var(--ui-space-3); }
    .tab-intro p { margin: 0; font-size: 13.5px; color: var(--ui-color-text-secondary); }
  `,
})
export class WorkflowComponentsPage {
  protected readonly pg = inject(WorkflowPlayground);
  protected readonly entity = ENTITY;
  protected readonly layout = signal<UiWorkflowPanelLayout>('vertical');
  protected readonly user = signal(DEFAULT_USER);
  protected readonly appId = signal<string | null>(null);
  protected readonly settingsTab = signal(0);
  protected readonly busy = signal(false);
  protected readonly prepError = signal('');
  /** Bumped after something changed, so the lists and views elsewhere on the page load again. */
  protected readonly rev = signal(0);
  private readonly apps = signal<DemoApplication[]>([]);
  protected readonly record = signal<UiWfRecord | null>(null);
  private readonly panel = viewChild(UiWorkflowPanel);
  private readonly drawer = viewChild(UiWorkflowTasksDrawer);
  /** Whether the first load (and preparing an application past Draft) has finished. */
  private readonly loaded = signal(false);

  protected readonly online = computed(() => this.pg.online() === true && this.loaded());
  /** The application id once everything is ready to show. */
  protected readonly ready = computed(() => (this.online() ? this.appId() : null));
  protected readonly api = computed(() => this.pg.apiAs(this.user()));
  /** Lists and setup always go through the head of office, who may see everything. */
  private readonly admin = computed(() => this.pg.apiAs(DEFAULT_USER));

  protected readonly layouts: UiSegmentedOption[] = [
    { value: 'vertical', label: 'Vertical' },
    { value: 'horizontal', label: 'Horizontal' },
    { value: 'compact', label: 'Compact' },
    { value: 'side-drawer', label: 'Side drawer' },
    { value: 'bottom-drawer', label: 'Bottom drawer' },
  ];
  protected readonly userOptions = computed<UiSelectOption[]>(() => this.pg.users().map((u) => ({ value: u.id, label: `${u.name} · ${u.title}` })));
  protected readonly appOptions = computed<UiSelectOption[]>(() => this.apps().map((a) => ({ value: String(a.id), label: `${a.title} (${statusText(a.status)})` })));
  /** An application other than the one picked that can still be approved (to make sign-off tasks). */
  protected readonly approvable = computed(() =>
    [...this.apps()].sort((a, b) => b.amount - a.amount).find((a) => String(a.id) !== this.appId() && isOpen(a.status)) ?? null);

  protected readonly tones: { tone: UiWfTone; label: string }[] = [
    { tone: 'neutral', label: 'Draft' },
    { tone: 'info', label: 'Submitted' },
    { tone: 'primary', label: 'In progress' },
    { tone: 'warning', label: 'Under review' },
    { tone: 'success', label: 'Approved' },
    { tone: 'danger', label: 'Rejected' },
  ];

  constructor() {
    effect(() => {
      if (this.pg.online() && this.pg.users().length) untracked(() => void this.start());
    });
    // The picked application's record (for the live badge).
    effect(() => {
      const id = this.appId();
      this.rev();
      if (id && this.loaded()) untracked(() => void this.loadApp(id));
    });
  }

  /** First load: the applications, and one moved past Draft when there is none yet. */
  private async start(): Promise<void> {
    if (this.loaded()) return;
    try {
      let apps = await this.loadApps();
      if (apps.length && !apps.some((a) => pastDraft(a.status))) {
        // The smallest one: the largest is kept for "Approve another application", whose sign-off then asks the head too.
        const smallest = [...apps].sort((a, b) => a.amount - b.amount)[0];
        await this.moveOn(smallest, 'UnderReview').catch((e: unknown) => this.prepError.set(`Couldn't prepare an application: ${text(e)}`));
        apps = await this.loadApps();
      }
      const pick = apps.find((a) => pastDraft(a.status) && isOpen(a.status)) ?? apps.find((a) => pastDraft(a.status)) ?? apps[0];
      if (pick && !this.appId()) this.appId.set(String(pick.id));
    } finally {
      this.loaded.set(true);
    }
  }

  private async loadApps(): Promise<DemoApplication[]> {
    const apps = await this.pg.get<DemoApplication[]>('/demo/applications').catch(() => [] as DemoApplication[]);
    this.apps.set(apps);
    return apps;
  }

  private async loadApp(id: string): Promise<void> {
    const api = this.admin();
    const rec = await api.record(ENTITY, id).catch(() => null);
    if (id !== this.appId()) return;
    this.record.set(rec);
  }

  /**
   * Moves an application on as the people who may: the applicant submits it, a reviewer starts the
   * review and (with `Approved`) approves it.
   */
  private async moveOn(app: DemoApplication, until: 'UnderReview' | 'Approved'): Promise<void> {
    const id = String(app.id);
    const reviewer = this.pg.users().find((u) => u.roles.includes('reviewer'))?.id ?? DEFAULT_USER;
    const steps: { from: string; who: string; key: string; input?: Record<string, unknown> }[] = [
      { from: 'Draft', who: app.applicant ?? DEFAULT_USER, key: 'submit' },
      { from: 'Submitted', who: reviewer, key: 'startReview' },
      ...(until === 'Approved' ? [{ from: 'UnderReview', who: reviewer, key: 'approve', input: { comment: 'All documents checked and in order.' } }] : []),
    ];
    let state = (await this.admin().record(ENTITY, id)).state;
    for (const s of steps) {
      if (state !== s.from) continue;
      state = (await this.pg.apiAs(s.who).applyTransition(ENTITY, id, s.key, s.input)).state;
    }
    // Let the workflows those moves started (notifications, sign-off approvals) run now.
    await this.pg.settle().catch(() => undefined);
  }

  /**
   * The application whose payment the demo makes fail: the picked one while it can still be approved,
   * else the next one that can (the page says so and switches to it).
   */
  protected readonly stoppable = computed(() =>
    this.apps().find((a) => String(a.id) === this.appId() && isOpen(a.status)) ?? this.apps().find((a) => isOpen(a.status)) ?? null);

  /**
   * The scenario from the docs: with the demo bank down, approve the picked application and have
   * finance (and the head, for large amounts) sign it off. Creating the invoice fails; after its
   * retries the run stops, and the panel shows it under Running. The bank is switched back on, so
   * Try again works.
   */
  protected async stopPayment(): Promise<void> {
    const app = this.stoppable();
    if (!app) return;
    const id = String(app.id);
    this.busy.set(true);
    this.prepError.set('');
    // Show the application whose payment is about to stop.
    if (id !== this.appId()) this.appId.set(id);
    try {
      await this.pg.send('POST', '/demo/bank', { down: true });
      await this.moveOn(app, 'Approved');
      // Everyone with a sign-off on it approves, until none is left (finance, then the head for large amounts).
      for (let round = 0; round < 3; round++) {
        let decided = false;
        for (const u of this.pg.users()) {
          const api = this.pg.apiAs(u.id);
          const open = (await api.tasks({ scope: 'mine', status: ['open'], entity: ENTITY, entityId: id })).items.filter((t) => t.canDecide);
          for (const t of open) { await api.decide(t.id, 'approved', 'Signed off.'); decided = true; }
        }
        await this.pg.settle().catch(() => undefined);
        if (!decided) break;
      }
      // Let the invoice step use up its retries (1, 2 and 4 minutes apart), then stop.
      for (let i = 0; i < 4; i++) { await this.pg.advance('PT5M'); await this.pg.settle().catch(() => undefined); }
    } catch (e) {
      this.prepError.set(`Couldn't stop a payment for ${app.title}: ${text(e)}`);
    } finally {
      await this.pg.send('POST', '/demo/bank', { down: false }).catch(() => undefined);
      this.busy.set(false);
      this.onChanged();
    }
  }

  /** Approves another application, which starts the finance sign-off and its tasks. */
  protected async makeTasks(): Promise<void> {
    const app = this.approvable();
    if (!app) return;
    this.busy.set(true);
    this.prepError.set('');
    try {
      await this.moveOn(app, 'Approved');
    } catch (e) {
      this.prepError.set(`Couldn't approve ${app.title}: ${text(e)}`);
    } finally {
      this.busy.set(false);
      this.onChanged();
    }
  }

  /** The page itself changed applications: everything shows the change (the panel and drawer read again in place). */
  protected onChanged(): void {
    void this.loadApps();
    this.rev.update((n) => n + 1);
    void this.panel()?.reload();
    void this.drawer()?.refresh();
  }

  /** A decision in the drawer: the drawer counts again itself; the rest of the page reads again. */
  protected onDecided(): void {
    void this.loadApps();
    this.rev.update((n) => n + 1);
    void this.panel()?.reload();
  }

  /** The panel saw the application change: refresh the rest of the page, not the panel (it already shows it). */
  protected onPanelChanged(): void {
    void this.loadApps();
    this.rev.update((n) => n + 1);
    void this.drawer()?.refresh();
  }

  // ── Snippets ──────────────────────────────────────────────────────────

  protected readonly panelCode = `<!-- in the record's page -->
<ui-workflow-panel entity="application" [entityId]="app.id" layout="vertical" (changed)="reload()" />

<!-- states left to right, details below -->
<ui-workflow-panel entity="application" [entityId]="app.id" layout="horizontal" />

<!-- a side column or details card: badge, states, actions, one history -->
<ui-workflow-panel entity="application" [entityId]="app.id" layout="compact" title="" />

<!-- a rail of dots on the right edge; hover (desktop) or tap opens the drawer -->
<ui-workflow-panel entity="application" [entityId]="app.id" layout="side-drawer" side="right" />

<!-- a rail of dots along the bottom, opened from code too -->
<ui-workflow-panel entity="application" [entityId]="app.id" layout="bottom-drawer" [(open)]="panelOpen" />`;

  protected readonly drawerCode = `<header class="app-header">
  <a routerLink="/">Scholarship office</a>
  <ui-workflow-tasks-drawer (decided)="reload()" />
</header>

<!-- your own button, or a link in an email (?tasks=1) -->
<ui-workflow-tasks-drawer [showButton]="false" [(open)]="tasksOpen" label="Approvals" />

<!-- everyone's tasks, for admins -->
<ui-workflow-tasks-drawer scope="all" label="All tasks" [pageSize]="50" />`;

  protected readonly auditCode = `<!-- /admin/audit: everything -->
<ui-workflow-audit />

<!-- one record's entries, on its page -->
<ui-workflow-audit entity="application" [entityId]="app.id" />

<!-- one run's entries -->
<ui-workflow-audit [instanceId]="runId" />`;

  protected readonly badgeCode = `<ui-workflow-state-badge [label]="record.stateLabel" [tone]="record.stateTone" />
<ui-workflow-state-badge label="Approved" tone="success" />
<!-- tones: neutral, info, primary, warning, success, danger -->`;

  protected readonly permissionsCode = `<ui-workflow-permissions (saved)="reload()" />`;

  protected readonly settingsCode = `<!-- through the API (saves with a revision check) -->
<ui-workflow-global-settings />

<!-- without an API: edit settings you load and save yourself -->
<ui-workflow-global-settings [registry]="registry" [settings]="settings" (settingsChange)="save($event)" />`;

  protected readonly settingsPageCode = `// workflow-settings.page.ts — your app's page; the components only fill its tabs
@Component({
  selector: 'app-workflow-settings',
  imports: [RouterLink, UiButton, UiTabs, UiTab, UiWorkflowPermissions, UiWorkflowGlobalSettings],
  template: \`
    <h1>Workflow settings</h1>
    <ui-tabs label="Workflow settings" [(selectedIndex)]="tab">
      <ui-tab label="Workflows">
        <app-workflow-list />          <!-- your list of workflows -->
        <ui-button routerLink="/settings/workflows/new">New workflow</ui-button>
      </ui-tab>
      <ui-tab label="Permissions">
        @if (tab() === 1) { <ui-workflow-permissions (saved)="toast('Saved')" /> }
      </ui-tab>
      <ui-tab label="Global settings">
        @if (tab() === 2) { <ui-workflow-global-settings /> }
      </ui-tab>
    </ui-tabs>
  \`,
})
export class WorkflowSettingsPage {
  protected readonly tab = signal(0);
}

// app.routes.ts — the builder gets a route of its own
{ path: 'settings/workflows', loadComponent: () => import('./workflow-settings.page').then((m) => m.WorkflowSettingsPage) },
{ path: 'settings/workflows/:id', loadComponent: () => import('./workflow-edit.page').then((m) => m.WorkflowEditPage) }, // <ui-workflow-builder>`;

  // ── API tables (from the components' inputs and outputs) ──────────────

  private static readonly apiRow: ApiRow = { name: 'api', type: 'UiWorkflowApi | null', default: 'null', desc: 'The engine API; when null, the one from provideUiWorkflow.' };

  protected readonly panelApi: ApiRow[] = [
    { name: 'entity', type: 'string', default: 'required', desc: 'The record type key, as registered.' },
    { name: 'entityId', type: 'string', default: 'required', desc: 'The record id.' },
    { name: 'layout', type: "'vertical' | 'horizontal' | 'compact' | 'side-drawer' | 'bottom-drawer'", default: "'vertical'", desc: 'How it sits on the page; compact suits a side column or details card. A side-drawer rail is only dots (its name is its label and tooltip, and the current state shows beside it while it has keyboard focus), so where a page has room for the states in words use vertical, horizontal or compact.' },
    { name: 'side', type: "'right' | 'left'", default: "'right'", desc: 'Which edge the side drawer opens from.' },
    { name: 'title', type: 'string', default: "'Workflow'", desc: 'The heading (and the drawer title).' },
    { name: 'showHistory', type: 'boolean', default: 'true', desc: 'Show what happened in each state (the latest 500 entries; what came before a reset is grouped apart).' },
    { name: 'emptyText', type: 'string', default: "'Nothing for you to do here right now.'", desc: 'Said in the current state when this person has nothing to do; empty hides it.' },
    { name: 'open', type: 'model<boolean>', default: 'false', desc: 'Whether the drawer is open (drawer layouts). Two-way.' },
    { name: 'anchorPrefix', type: 'string | null', default: 'null', desc: "Tour anchors on its controls (0.87.0): <p>.open (a drawer layout's rail), <p>.move.<transition key>, <p>.manual.<key>, <p>.reset, <p>.task-entry, and in the dialogs <p>.confirm and <p>.task.<outcome key>. In the drawer layouts a UiTourService tour pointing inside opens the drawer first (non-modal). An engine that can't be reached (or a 404/5xx page that isn't the engine's) shows 'Workflows aren't available right now' with the raw text in a closed Technical details." },
    WorkflowComponentsPage.apiRow,
  ];
  protected readonly panelOutputs: ApiRow[] = [
    { name: '(changed)', type: 'UiWfRecord', desc: "The record's workflow changed: a move made in the panel, or any reload that finds a new state, status or run status (after a decision, a manual start, a retry, skip or cancel). Reload the page's own data with it." },
    { name: 'reload()', type: 'Promise<void>', desc: 'Reads the record and its history again, e.g. after the page changed the record itself.' },
  ];

  protected readonly drawerApi: ApiRow[] = [
    { name: 'open', type: 'model<boolean>', default: 'false', desc: 'Whether the drawer is open. Two-way, so it can be opened from code.' },
    { name: 'label', type: 'string', default: "'My tasks'", desc: "The button's and the drawer's title." },
    { name: 'side', type: "'left' | 'right'", default: "'right'", desc: 'Which edge the drawer opens from.' },
    { name: 'size', type: 'UiSize', default: "'sm'", desc: "The button's size." },
    { name: 'variant', type: "'outline' | 'ghost' | 'primary'", default: "'outline'", desc: "The button's look." },
    { name: 'showButton', type: 'boolean', default: 'true', desc: 'Show the built-in button; off when the app opens the drawer from its own control.' },
    { name: 'refreshSeconds', type: 'number', default: '60', desc: 'How often the count refreshes (0: only on open, close and decisions).' },
    { name: 'pageSize', type: 'number', default: '25', desc: 'Tasks per page in the drawer.' },
    { name: 'scope', type: "'mine' | 'all'", default: "'mine'", desc: "The signed-in person's tasks, or everyone's (for admins; give it a label such as 'All tasks'). The count follows it." },
    { name: 'anchorPrefix', type: 'string | null', default: 'null', desc: 'Tour anchors (0.87.0): <p>.open (the button), <p>.task-entry (tasks in the list), <p>.stopped, <p>.task.<outcome key> (decision buttons). A tour pointing at the list opens the drawer.' },
    WorkflowComponentsPage.apiRow,
  ];
  protected readonly drawerOutputs: ApiRow[] = [{ name: '(decided)', type: 'UiWfTask', desc: 'After a task was decided in the drawer.' }];


  protected readonly auditApi: ApiRow[] = [
    { name: 'entity', type: 'string | null', default: 'null', desc: "Show only one record's entries (with entityId)." },
    { name: 'entityId', type: 'string | null', default: 'null', desc: 'The record id.' },
    { name: 'instanceId', type: 'string | null', default: 'null', desc: "Show only one run's entries. No export then: the engine's export can't be limited to one run." },
    { name: 'pageSize', type: 'number', default: '50', desc: 'Entries per page.' },
    WorkflowComponentsPage.apiRow,
  ];

  protected readonly badgeApi: ApiRow[] = [
    { name: 'label', type: 'string', default: 'required', desc: "The state's name." },
    { name: 'tone', type: 'UiWfTone | string | null', default: "'neutral'", desc: 'neutral, info, primary, warning, success or danger.' },
  ];

  protected readonly permissionsApi: ApiRow[] = [
    { name: 'api', type: 'UiWorkflowApi | null', default: 'null', desc: 'The engine API; when null, the one from provideUiWorkflow. Saving needs updatePermissions; me is optional (without it editing is offered and the server decides).' },
  ];
  protected readonly permissionsOutputs: ApiRow[] = [{ name: '(saved)', type: 'UiWfDefinitionSummary', desc: "After a workflow's permissions were saved (the new version's summary)." }];

  protected readonly settingsApi: ApiRow[] = [
    WorkflowComponentsPage.apiRow,
    { name: 'registry', type: 'UiWorkflowRegistry | null', default: 'null', desc: "The app's registry (channels, fields to mask, the read-only browser) when there is no API." },
    { name: 'settings', type: 'UiWorkflowSettings | null', default: 'null', desc: 'Settings to edit when there is no API.' },
  ];
  protected readonly settingsOutputs: ApiRow[] = [{ name: '(settingsChange)', type: 'UiWorkflowSettings', desc: 'The edited settings, when there is no API.' }];
}

/** Whether an application has moved on from Draft (the demo backend sends the state's label). */
function pastDraft(status: string | null): boolean {
  return !!status && status !== 'Draft';
}

/** The demo backend sends a state's key ("UnderReview"): spaced out for people ("Under review"). */
function statusText(status: string | null): string {
  if (!status) return 'new';
  const words = status.replace(/([a-z])([A-Z])/g, '$1 $2');
  return words.charAt(0) + words.slice(1).toLowerCase();
}

/** Whether an application can still be moved towards Approved. */
function isOpen(status: string | null): boolean {
  return !status || ['Draft', 'Submitted', 'Under review', 'UnderReview'].includes(status);
}

function text(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
