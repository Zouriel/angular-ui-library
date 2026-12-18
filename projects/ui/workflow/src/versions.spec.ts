import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { WfVersions } from './panels';
import { WfBuilderStore } from './store';

describe('WfVersions publish button', () => {
  function make(version: number, hasDraftChanges: boolean) {
    TestBed.configureTestingModule({ providers: [WfBuilderStore] });
    const f = TestBed.createComponent(WfVersions);
    const cmp = f.componentInstance as unknown as Record<string, any>;
    cmp['detail'].set({ summary: { id: 'w', version, hasDraftChanges }, versions: [], draft: null, published: null, problems: [] });
    return cmp['nothingToPublish']() as boolean;
  }

  it('steps back when the published version already matches the draft', () => {
    expect(make(3, false)).toBe(true);
  });

  it('stays the main action with draft changes, or before the first version', () => {
    expect(make(3, true)).toBe(false);
    TestBed.resetTestingModule();
    expect(make(0, false)).toBe(false);
  });
});
