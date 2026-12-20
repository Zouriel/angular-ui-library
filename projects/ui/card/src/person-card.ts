import { Component, input } from '@angular/core';
import { HugeiconsIconComponent } from '@hugeicons/angular';
import UserIcon from '@hugeicons/core-free-icons/UserIcon';
import Building03Icon from '@hugeicons/core-free-icons/Building03Icon';

/**
 * `ui-person-card` — a member of a team or council: a portrait on top (or a flat placeholder with a person icon
 * until a photo exists), the role in small capitals ("Councillor · North ward"), the name, an optional place line
 * with a building icon (their office), and actions at the bottom (`[person-actions]`, e.g. a "Get in touch" link),
 * which line up across a row of cards. Put the cards in a `ui-grid` or any grid; each fills its row's height.
 *
 *   <ui-person-card role="Councillor · North ward" name="A. Name" place="North ward office">
 *     <ui-link person-actions href="/contact">Get in touch</ui-link>
 *   </ui-person-card>
 */
@Component({
  selector: 'ui-person-card',
  imports: [HugeiconsIconComponent],
  template: `
    <article class="card" [attr.aria-labelledby]="id">
      <div class="portrait">
        @if (src()) {
          <img [src]="src()" [alt]="alt()" loading="lazy" decoding="async" />
        } @else {
          <hugeicons-icon
            class="placeholder"
            [icon]="userIcon"
            [size]="28"
            [strokeWidth]="1.4"
            aria-hidden="true"
          />
        }
      </div>
      <div class="body">
        @if (role()) {
          <p class="role">{{ role() }}</p>
        }
        <h3 class="name" [id]="id">{{ name() }}</h3>
        @if (place()) {
          <p class="place">
            <hugeicons-icon
              class="place-icon"
              [icon]="placeIcon"
              [size]="14"
              [strokeWidth]="1.8"
              aria-hidden="true"
            />{{ place() }}
          </p>
        }
        <div class="actions"><ng-content select="[person-actions]" /></div>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .card {
      display: flex;
      flex-direction: column;
      block-size: 100%;
      box-sizing: border-box;
      overflow: hidden;
      background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-border);
      border-radius: var(--ui-radius-lg);
      font-family: var(--ui-font-default);
      color: var(--ui-color-text);
    }
    .portrait {
      display: grid;
      place-items: center;
      aspect-ratio: 4 / 3;
      background: var(--ui-color-surface-subtle);
      color: var(--ui-color-text-muted);
    }
    .portrait img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }
    .body {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: var(--ui-space-1);
      padding: var(--ui-space-4);
    }
    .role {
      margin: 0;
      font-size: var(--ui-font-size-sm);
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--ui-color-text-muted);
    }
    :host-context([lang='dv']) .role {
      letter-spacing: 0;
    }
    .name {
      margin: 0;
      font-family: var(--ui-font-display);
      font-size: var(--ui-font-size-md);
      font-weight: 600;
      line-height: 1.3;
    }
    .place {
      display: flex;
      align-items: flex-start;
      gap: var(--ui-space-1);
      margin: var(--ui-space-1) 0 0;
      font-size: var(--ui-font-size-sm);
      color: var(--ui-color-text-muted);
    }
    .place-icon {
      flex: none;
      margin-block-start: 2px;
    }
    .actions {
      margin-block-start: auto;
      padding-block-start: var(--ui-space-3);
    }
    .actions:empty {
      display: none;
    }
  `,
})
export class UiPersonCard {
  protected readonly id = `ui-person-card-${++seq}`;
  protected readonly userIcon = UserIcon;
  protected readonly placeIcon = Building03Icon;
  readonly name = input.required<string>();
  /** The role, and where they serve ("Councillor · North ward"). */
  readonly role = input<string | null | undefined>(null);
  /** Where to find them (their office). */
  readonly place = input<string | null | undefined>(null);
  /** A portrait; without it a placeholder with a person icon. */
  readonly src = input<string | null | undefined>(null);
  readonly alt = input('');
}

let seq = 0;
