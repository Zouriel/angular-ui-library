import { Injectable, computed, signal } from '@angular/core';
import { describeCalc } from './calc';
import { describeCondition, type UiFbDescribeContext } from './conditions';
import {
  createDefinition,
  createPage,
  canDrop,
  diffDefinitions,
  duplicateElement,
  elementName,
  externalReferences,
  indexDefinition,
  insertElement,
  lintDefinition,
  migrateDefinition,
  moveElement,
  removeElement,
  removeReferences,
  fbSlug,
  renameKey,
  subtreeIds,
  uniqueKey,
  updateElement,
  updatePage,
  type UiFbDropTarget,
  type UiFbIndexEntry,
  type UiFbProblem,
} from './definition';
import { fieldTypeInfo, valueKindOf, type UiFbValueKind } from './field-types';
import { formatValue } from './format';
import { fbDefaultDir, fbDefaultLocale, fbLocaleDir, fbLocales, fbSetText, fbText, fbTextIn } from './localize';
import type { UiFbCondition, UiFbDir, UiFbElement, UiFbField, UiFbGroup, UiFbPage, UiFbSettings, UiFbLocalizedText, UiFbStatic, UiFormDefinition } from './schema';
import { UI_FB_BUILTIN_VALIDATORS, type UiFbValidatorDef } from './validators';
import type { UiFbOptionSourceDef } from './option-sources';

/** Something a rule can ask about: a field, a section or a page. */
export interface UiFbRefOption {
  id: string;
  label: string;
  kind: UiFbValueKind | 'group' | 'repeat' | 'page';
  /** Where it is, for telling same-named things apart. */
  where: string;
}

const HISTORY_LIMIT = 200;

/**
 * Whether two definitions are the same form with the same content. `revision` is host metadata
 * (bumped on publish) and is ignored; keys holding `undefined` count as absent, so a copy that went
 * through JSON still matches.
 */
export function sameForm(a: UiFormDefinition, b: UiFormDefinition): boolean {
  if (a === b) return true;
  if (a.id !== b.id) return false;
  const { revision: _ra, ...ra } = a;
  const { revision: _rb, ...rb } = b;
  return sameJson(ra, rb);
}

function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === (b as unknown[]).length && a.every((x, i) => sameJson(x, (b as unknown[])[i]));
  const oa = a as Record<string, unknown>, ob = b as Record<string, unknown>;
  const ka = Object.keys(oa).filter((k) => oa[k] !== undefined);
  const kb = Object.keys(ob).filter((k) => ob[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => sameJson(oa[k], ob[k]));
}

/** Undo and redo step through content; the revision the host gave the form stays as it is now. */
function keepRevision(target: UiFormDefinition, current: UiFormDefinition): UiFormDefinition {
  if (target.revision === current.revision) return target;
  const next = { ...target };
  if (current.revision === undefined) delete next.revision; else next.revision = current.revision;
  return next;
}

/**
 * [value] without [code]'s entries in any text map (a map is an object whose keys are locale codes
 * and whose values are all strings). Maps left with only the default locale collapse to a string.
 */
function stripLocale(value: unknown, code: string, def: string): unknown {
  if (Array.isArray(value)) return value.map((v) => stripLocale(v, code, def));
  if (!value || typeof value !== 'object') return value;
  const o = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === 'supportedLocales') { out[k] = v; continue; }
    if (v && typeof v === 'object' && !Array.isArray(v) && code in (v as object) && Object.values(v as object).every((x) => typeof x === 'string')) {
      const { [code]: _gone, ...rest } = v as Record<string, string>;
      const keys = Object.keys(rest);
      out[k] = !keys.length ? '' : keys.length === 1 && keys[0] === def ? rest[def] : rest;
    } else out[k] = stripLocale(v, code, def);
  }
  return out;
}
let builderSeq = 0;
/** Edits to the same setting within this window are undone together (typing a label). */
const MERGE_MS = 1200;

/**
 * Builder state: the definition being edited, what's selected, and undo/redo.
 * Every change goes through `commit` so it can be undone.
 */
@Injectable()
export class FbBuilderStore {
  /** Prefix for element ids, unique per builder on the page. */
  readonly uid = `fb${++builderSeq}`;
  readonly def = signal<UiFormDefinition>(createDefinition());
  /** The version people are answering now; drives "this field has answers" warnings. */
  readonly published = signal<UiFormDefinition | null>(null);
  readonly submissionCount = signal(0);
  readonly agentInteractable = signal(false);
  readonly agentInteractableLabel = signal('Available to the assistant');
  readonly agentInteractableHint = signal('Lets the AI assistant read this form and fill it in field by field for a signed-in person, who confirms before it is submitted.');
  readonly validatorDefs = signal<readonly UiFbValidatorDef[]>(UI_FB_BUILTIN_VALIDATORS);
  /** Lists the app can search (see provideUiFormOptionSources). */
  readonly optionSourceDefs = signal<readonly UiFbOptionSourceDef[]>([]);
  /** An element id, a page id, or null for the form itself. */
  readonly selectedId = signal<string | null>(null);
  readonly pageIndex = signal(0);

  // ── Languages ───────────────────────────────────────────────────────────
  private readonly editLocaleRaw = signal<string | null>(null);
  /** The languages of the form, the default one first. */
  readonly locales = computed(() => fbLocales(this.def()));
  readonly defaultLocale = computed(() => fbDefaultLocale(this.def()));
  /** Whether the form has more than one language. */
  readonly multilingual = computed(() => this.locales().length > 1);
  /** The language being written now. Falls back to the default when the chosen one is gone. */
  readonly editLocale = computed(() => {
    const raw = this.editLocaleRaw();
    return raw && this.locales().some((l) => l.code === raw) ? raw : this.defaultLocale();
  });
  /** Writing direction of the edit language. */
  /** Direction of the default language (for the hint under a translation input). */
  readonly defaultDir = computed<UiFbDir>(() => fbLocaleDir(this.def(), this.defaultLocale()));
  readonly editDir = computed<UiFbDir>(() => fbLocaleDir(this.def(), this.editLocale()));
  /** Whether the edit language is not the default one (so the default text is shown as a hint). */
  readonly translating = computed(() => this.editLocale() !== this.defaultLocale());

  setEditLocale(code: string): void {
    this.editLocaleRaw.set(this.locales().some((l) => l.code === code) ? code : null);
  }

  /** [t] in the edit language with no fallback: '' when it isn't translated yet. For inputs. */
  text(t: UiFbLocalizedText | null | undefined): string {
    return fbTextIn(t, this.editLocale(), this.defaultLocale());
  }

  /** The default language's text, for the hint under an input while translating ('' when editing the default). */
  defaultText(t: UiFbLocalizedText | null | undefined): string {
    return this.translating() ? fbText(t, this.defaultLocale(), this.defaultLocale()) : '';
  }

  /** [t] as it shows on the canvas: the edit language, falling back to the default. */
  shown(t: UiFbLocalizedText | null | undefined): string {
    return fbText(t, this.editLocale(), this.defaultLocale());
  }

  /** [current] with the edit language's text set to [value]. */
  setText(current: UiFbLocalizedText | null | undefined, value: string): UiFbLocalizedText {
    return fbSetText(current, this.editLocale(), value, this.defaultLocale());
  }

  addLocale(code: string, label?: string, dir?: UiFbDir): boolean {
    code = code.trim();
    if (!code || this.locales().some((l) => l.code.toLowerCase() === code.toLowerCase())) return false;
    const def = this.def();
    const first = fbLocales(def)[0];
    const supported = fbLocales(def).map((l) => ({ code: l.code, label: l.label, dir: l.dir }));
    const entry = { code, ...(label?.trim() ? { label: label.trim() } : {}), dir: dir ?? fbDefaultDir(code) };
    this.commit({ ...def, defaultLocale: first.code, supportedLocales: [...supported, entry] });
    return true;
  }

  removeLocale(code: string): void {
    const def = this.def();
    if (code === this.defaultLocale() || !this.locales().some((l) => l.code === code)) return;
    const next = stripLocale({ ...def, supportedLocales: fbLocales(def).filter((l) => l.code !== code) }, code, this.defaultLocale()) as UiFormDefinition;
    this.commit(next);
  }

  setDefaultLocale(code: string): void {
    const def = this.def();
    if (!this.locales().some((l) => l.code === code) || code === this.defaultLocale()) return;
    this.commit({ ...def, defaultLocale: code, supportedLocales: fbLocales(def) });
  }

  setLocaleDir(code: string, dir: UiFbDir): void {
    const def = this.def();
    this.commit({ ...def, supportedLocales: fbLocales(def).map((l) => (l.code === code ? { ...l, dir } : l)) });
  }

  readonly index = computed(() => indexDefinition(this.def()));
  /** Missing translations are errors (they block publishing) rather than warnings. Set by `UiFormBuilder.requireTranslations`. */
  readonly requireTranslations = signal(false);
  readonly problems = computed(() => [...lintDefinition(this.def(), { requireTranslations: this.requireTranslations() }), ...this.sourceProblems()]);
  /** Sourced fields whose source this app doesn't offer, or whose required settings are empty. */
  private readonly sourceProblems = computed<UiFbProblem[]>(() => {
    const out: UiFbProblem[] = [];
    for (const e of this.index().values()) {
      const f = e.element as UiFbElement;
      if (e.kind !== 'field' || f.kind !== 'field' || !f.source || f.archived) continue;
      const def = this.optionSourceDefs().find((d) => d.type === f.source!.type);
      const name = `“${this.name(f.id)}”`;
      if (!def) { out.push({ severity: 'error', targetId: f.id, message: `${name} uses a data source this app doesn’t provide (“${f.source.type}”). Pick another, or switch to a typed list.` }); continue; }
      for (const p of def.params ?? []) {
        const v = f.source.params?.[p.key];
        const set = !!v && ('ref' in v ? !!v.ref : v.const != null && v.const !== '');
        if (p.required && !set) out.push({ severity: 'error', targetId: f.id, message: `${name} needs “${p.label}” set for its ${def.label} list.` });
      }
    }
    return out;
  });
  readonly problemIds = computed(() => new Set(this.problems().filter((p) => p.severity === 'error').map((p) => p.targetId)));
  readonly page = computed<UiFbPage>(() => this.def().pages[Math.min(this.pageIndex(), this.def().pages.length - 1)]);
  readonly selected = computed<UiFbIndexEntry | null>(() => (this.selectedId() ? this.index().get(this.selectedId()!) ?? null : null));
  readonly diff = computed(() => (this.published() ? diffDefinitions(this.published()!, this.def()) : null));
  /** Whether the form already has answers (so some changes need care). */
  readonly live = computed(() => !!this.published() && this.submissionCount() > 0);
  readonly archived = computed(() => [...this.index().values()].filter((e) => e.kind !== 'page' && (e.element as UiFbElement).archived));

  private past: UiFormDefinition[] = [];
  private future: UiFormDefinition[] = [];
  private lastMerge: { key: string; at: number } | null = null;
  readonly canUndo = signal(false);
  readonly canRedo = signal(false);
  /** Bumped on every commit, so hosts can tell their own echo from a new definition. */
  readonly version = signal(0);

  // ── History ─────────────────────────────────────────────────────────────

  /**
   * Takes a definition from the host. A different form (another id, or other content) replaces the
   * builder's and clears history. The same form handed back with only its `revision` changed — the
   * host stored a published copy into `definition` — is adopted and history is kept, so undo still
   * works after publishing.
   */
  load(raw: UiFormDefinition): void {
    const def = migrateDefinition(raw);
    if (sameForm(def, this.def())) {
      this.def.set(def);
      return;
    }
    this.def.set(def);
    this.clearHistory();
    if (this.selectedId() && !indexDefinition(def).has(this.selectedId()!)) this.selectedId.set(null);
    this.pageIndex.set(Math.min(this.pageIndex(), def.pages.length - 1));
  }

  /** Replaces the whole definition as ONE undoable edit (restoring a revision), keeping the host's `revision`. */
  replace(raw: UiFormDefinition): void {
    const def = keepRevision(migrateDefinition(raw), this.def());
    this.commit(def);
    const sel = this.selectedId();
    if (sel && !this.index().has(sel)) this.selectedId.set(null);
    if (this.pageIndex() >= def.pages.length) this.pageIndex.set(def.pages.length - 1);
  }

  /** Forgets undo/redo history (e.g. the host saved and wants a fresh start). */
  clearHistory(): void {
    this.past = [];
    this.future = [];
    this.lastMerge = null;
    this.syncHistory();
  }

  /** Applies a change. Changes with the same `mergeKey` in quick succession undo as one. */
  commit(next: UiFormDefinition, mergeKey?: string): void {
    const cur = this.def();
    if (next === cur) return;
    const now = Date.now();
    const merge = !!mergeKey && this.lastMerge?.key === mergeKey && now - this.lastMerge.at < MERGE_MS;
    if (!merge) {
      this.past.push(cur);
      if (this.past.length > HISTORY_LIMIT) this.past.shift();
    }
    this.lastMerge = mergeKey ? { key: mergeKey, at: now } : null;
    this.future = [];
    this.def.set(next);
    this.version.update((v) => v + 1);
    this.syncHistory();
  }

  undo(): void {
    const prev = this.past.pop();
    if (!prev) return;
    this.future.push(this.def());
    this.def.set(keepRevision(prev, this.def()));
    this.afterTravel();
  }

  redo(): void {
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.def());
    this.def.set(keepRevision(next, this.def()));
    this.afterTravel();
  }

  private afterTravel(): void {
    this.lastMerge = null;
    this.version.update((v) => v + 1);
    this.syncHistory();
    const sel = this.selectedId();
    if (sel && !this.index().has(sel)) this.selectedId.set(null);
    if (this.pageIndex() >= this.def().pages.length) this.pageIndex.set(this.def().pages.length - 1);
  }

  private syncHistory(): void {
    this.canUndo.set(this.past.length > 0);
    this.canRedo.set(this.future.length > 0);
  }

  // ── Selection ───────────────────────────────────────────────────────────

  select(id: string | null): void {
    this.selectedId.set(id);
    const entry = id ? this.index().get(id) : null;
    if (entry) this.pageIndex.set(entry.pageIndex);
  }

  // ── Elements ────────────────────────────────────────────────────────────

  /** Where a new element goes: right after the selection, or at the end of the current page. */
  defaultTarget(): UiFbDropTarget {
    const sel = this.selected();
    if (sel && sel.kind === 'group' && !(sel.element as UiFbGroup).archived) {
      return { containerId: sel.id, index: (sel.element as UiFbGroup).elements.length };
    }
    if (sel && sel.kind !== 'page') return { containerId: sel.parentId, index: sel.index + 1 };
    return { containerId: this.page().id, index: this.page().elements.length };
  }

  add(el: UiFbElement, target = this.defaultTarget()): void {
    if (!canDrop(this.def(), el, target.containerId)) target = { containerId: this.page().id, index: this.page().elements.length };
    this.commit(insertElement(this.def(), el, target));
    this.select(el.id);
  }

  move(id: string, target: UiFbDropTarget): boolean {
    const next = moveElement(this.def(), id, target);
    if (next === this.def()) return false;
    this.commit(next);
    return true;
  }

  /** Moves up/down among its siblings; at the edge of a section it steps out of it. */
  nudge(id: string, delta: -1 | 1): boolean {
    const e = this.index().get(id);
    if (!e || e.kind === 'page') return false;
    const parent = this.index().get(e.parentId);
    const siblings = parent?.kind === 'page' ? (parent.element as UiFbPage).elements : (parent?.element as UiFbGroup)?.elements ?? [];
    const to = e.index + delta;
    if (to >= 0 && to < siblings.length) return this.move(id, { containerId: e.parentId, index: delta > 0 ? to + 1 : to });
    if (parent?.kind === 'group') return this.move(id, { containerId: parent.parentId, index: delta > 0 ? parent.index + 1 : parent.index });
    return false;
  }

  duplicate(id: string): void {
    const { def, id: copy } = duplicateElement(this.def(), id);
    this.commit(def);
    this.select(copy);
  }

  /** Deletes an element and any rules that mention it or anything inside it. */
  remove(id: string): void {
    const ids = subtreeIds(this.def(), id);
    const entry = this.index().get(id);
    this.commit(removeReferences(removeElement(this.def(), id), ids));
    if (ids.includes(this.selectedId() ?? '')) this.selectedId.set(entry && entry.kind !== 'page' ? null : null);
  }

  setArchived(id: string, archived: boolean): void {
    this.commit(updateElement<UiFbElement>(this.def(), id, (el) => ({ ...el, archived: archived || undefined })));
  }

  updateField(id: string, patch: Partial<UiFbField> | ((f: UiFbField) => UiFbField), mergeKey?: string): void {
    this.commit(updateElement<UiFbField>(this.def(), id, (f) => (typeof patch === 'function' ? patch(f) : { ...f, ...patch })), mergeKey);
  }

  updateGroup(id: string, patch: Partial<UiFbGroup> | ((g: UiFbGroup) => UiFbGroup), mergeKey?: string): void {
    this.commit(updateElement<UiFbGroup>(this.def(), id, (g) => (typeof patch === 'function' ? patch(g) : { ...g, ...patch })), mergeKey);
  }

  /**
   * Retitles a section. Like a question's key following its label, a section's key follows its
   * title while it still has the key it was given automatically and no answers are saved under it.
   */
  setGroupTitle(id: string, value: string): void {
    const el = this.index().get(id)?.element;
    if (!el || !('kind' in el) || el.kind !== 'group') return;
    const g = el;
    const dl = this.defaultLocale();
    const title = this.setText(g.title, value);
    // The key follows the default-language title only.
    const base = fbTextIn(g.title, dl, dl) || fbText(g.title, dl, dl);
    const slug = fbSlug(base || (g.repeat ? 'items' : 'section'));
    const stem = (k: string) => k.replace(/_\d+$/, '');
    const auto = !!g.key && !this.hasAnswers(id) && (stem(g.key) === 'items' || stem(g.key) === slug || stem(g.key) === 'section');
    const key = auto && !this.translating() && value.trim() ? uniqueKey(this.def(), fbSlug(value), id) : g.key;
    this.updateGroup(id, { title: title || undefined, key }, `title:${id}`);
  }

  updateStatic(id: string, patch: Partial<UiFbStatic>, mergeKey?: string): void {
    this.commit(updateElement<UiFbStatic>(this.def(), id, (s) => ({ ...s, ...patch })), mergeKey);
  }

  /** Updates any element (field, group or static) — for settings they share. */
  updateAny(id: string, fn: (el: UiFbElement) => UiFbElement, mergeKey?: string): void {
    this.commit(updateElement<UiFbElement>(this.def(), id, fn), mergeKey);
  }

  rename(id: string, key: string): void {
    this.commit(renameKey(this.def(), id, key), `key:${id}`);
  }

  // ── Pages and form ──────────────────────────────────────────────────────

  updatePage(id: string, patch: Partial<UiFbPage> | ((p: UiFbPage) => UiFbPage), mergeKey?: string): void {
    this.commit(updatePage(this.def(), id, (p) => (typeof patch === 'function' ? patch(p) : { ...p, ...patch })), mergeKey);
  }

  addPage(): void {
    const page = createPage(`Page ${this.def().pages.length + 1}`);
    const def = this.def();
    // A form that had one untitled page gets a title on it, now that there are steps.
    const pages = def.pages.length === 1 && !def.pages[0].title ? [{ ...def.pages[0], title: 'Page 1' }] : def.pages;
    this.commit({ ...def, pages: [...pages, page] });
    this.pageIndex.set(this.def().pages.length - 1);
    this.select(page.id);
  }

  removePage(id: string): void {
    const def = this.def();
    if (def.pages.length < 2) return;
    const ids = subtreeIds(def, id);
    const next = removeReferences({ ...def, pages: def.pages.filter((p) => p.id !== id) }, ids);
    this.commit(next);
    this.pageIndex.set(Math.max(0, Math.min(this.pageIndex(), next.pages.length - 1)));
    this.selectedId.set(null);
  }

  movePage(id: string, delta: -1 | 1): void {
    const pages = [...this.def().pages];
    const i = pages.findIndex((p) => p.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= pages.length) return;
    [pages[i], pages[j]] = [pages[j], pages[i]];
    this.commit({ ...this.def(), pages });
    this.pageIndex.set(j);
  }

  updateForm(patch: Partial<Pick<UiFormDefinition, 'title' | 'description'>>, mergeKey?: string): void {
    this.commit({ ...this.def(), ...patch }, mergeKey);
  }

  updateSettings(patch: Partial<UiFbSettings>, mergeKey?: string): void {
    const settings = { ...(this.def().settings ?? {}), ...patch };
    for (const k of Object.keys(settings) as (keyof UiFbSettings)[]) if (settings[k] === undefined) delete settings[k];
    this.commit({ ...this.def(), settings }, mergeKey);
  }

  // ── Questions about the form ────────────────────────────────────────────

  name(id: string): string {
    const e = this.index().get(id);
    return e ? elementName(e.element, this.def(), this.editLocale()) : 'Deleted question';
  }

  field(id: string): UiFbField | null {
    const el = this.index().get(id)?.element;
    return el && 'kind' in el && el.kind === 'field' ? el : null;
  }

  /** Whether answers already exist for an element (so deleting it would lose them). */
  hasAnswers(id: string): boolean {
    if (!this.live()) return false;
    return !!indexDefinition(this.published()!).get(id);
  }

  externalRefs(id: string) {
    return externalReferences(this.def(), id);
  }

  /** Words for a condition, using labels people recognise. */
  describe(c: UiFbCondition | undefined): string {
    const d: UiFbDescribeContext = {
      name: (ref) => this.name(ref),
      value: (ref, v) => {
        const f = this.field(ref);
        return f ? formatValue(f, v) || String(v) : String(v);
      },
    };
    return describeCondition(c, d);
  }

  describeCalc(f: UiFbField): string {
    return describeCalc(f.calc, (r) => this.name(r));
  }

  /**
   * What a rule on element `forId` may ask about: every field outside it, plus
   * sections and pages. Fields inside a repeating section can only be asked
   * about from inside the same section (they have one answer per entry).
   */
  refOptions(forId: string | null): UiFbRefOption[] {
    const idx = this.index();
    const def = this.def();
    const me = forId ? idx.get(forId) : null;
    // Its own contents and the sections around it would make a loop ("show X when its own section is complete").
    const own = new Set([...(forId ? subtreeIds(def, forId) : []), ...(me?.groups.map((g) => g.id) ?? [])]);
    const myRepeat = me?.kind === 'group' && (me.element as UiFbGroup).repeat ? (me.element as UiFbGroup) : me?.repeat ?? null;
    const out: UiFbRefOption[] = [];
    for (const e of idx.values()) {
      if (own.has(e.id) && e.id !== forId) continue;
      if (e.id === forId && e.kind === 'field') continue;
      const el = e.element;
      if ('kind' in el && el.archived) continue;
      const where = elementName(e.page, def, this.editLocale());
      if (e.kind === 'page') {
        if (def.pages.length > 1 && e.id !== forId) out.push({ id: e.id, label: elementName(el, def, this.editLocale()), kind: 'page', where: 'Page' });
        continue;
      }
      if (e.repeat && e.repeat.id !== myRepeat?.id) continue;
      if (e.kind === 'group') {
        if (e.id === forId) continue;
        out.push({ id: e.id, label: elementName(el, def, this.editLocale()), kind: (el as UiFbGroup).repeat ? 'repeat' : 'group', where });
      } else if (e.kind === 'field') {
        const f = el as UiFbField;
        out.push({ id: e.id, label: this.shown(f.label) || f.key, kind: valueKindOf(f.type, f.props?.format), where });
      }
    }
    return out;
  }

  /** Validators that make sense for a field. */
  validatorsFor(f: UiFbField): UiFbValidatorDef[] {
    const kind = valueKindOf(f.type, f.props?.format);
    const info = fieldTypeInfo(f.type);
    if (f.type === 'hidden') return [];
    return this.validatorDefs().filter((d) => {
      if (d.fieldTypes && !d.fieldTypes.includes(f.type)) return false;
      if (d.valueKinds && !d.valueKinds.includes(kind)) return false;
      if (['email', 'url', 'phone'].includes(d.type) && info.type !== 'text' && !d.fieldTypes?.includes(f.type)) return false;
      return true;
    });
  }
}
