import { Directive, input } from '@angular/core';

export type SwitchSlotName = 'start' | 'end';

@Directive({
  selector: '[mh-switch-slot]',
  host: {
    '[attr.slot]': 'slot()',
  },
})
export class SwitchSlot {
  readonly slot = input.required<SwitchSlotName>({
    alias: 'mh-switch-slot',
  });
}
