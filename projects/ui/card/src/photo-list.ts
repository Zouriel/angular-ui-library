import { InjectionToken } from '@angular/core';

/**
 * Provided by `ui-photo-grid`: its cards are the items of its list. A `ui-photo-card` or
 * `ui-project-card` used on its own (a feature story beside a list) takes no list role, so it is not
 * a list item without a list (axe `aria-required-parent`).
 */
export const UI_PHOTO_LIST = new InjectionToken<boolean>('UI_PHOTO_LIST');
