import { Pipe, type PipeTransform } from '@angular/core';
import { injectUiDateNames } from './date-names';

/**
 * `uiDate` — a date as words in the language in effect, with the library's month names (Dhivehi
 * included, which Intl has no data for): `{{ '2026-12-10' | uiDate }}` → "10 December 2026" /
 * "10 ޑިސެމްބަރު 2026"; `{{ when | uiDate: true }}` for the short month. Takes an ISO date or
 * date-time string or a `Date` (its local day). Impure so it follows a runtime language switch.
 */
@Pipe({ name: 'uiDate', pure: false })
export class UiDatePipe implements PipeTransform {
  private readonly names = injectUiDateNames();

  transform(value: string | Date | null | undefined, short = false): string {
    if (value === null || value === undefined || value === '') return '';
    const iso = typeof value === 'string' ? value.slice(0, 10) : uiIsoDay(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? this.names().formatIso(iso, short) : '';
  }
}

function uiIsoDay(d: Date): string {
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
