import '@smals-belgium-shared/vitals/switch';

import { NgModule } from '@angular/core';

import { Switch } from './switch';
import { SwitchRequiredValidator } from './switch-required.validator';
import { SwitchSlot } from './switch-slot';

export * from './switch';
export * from './switch-required.validator';
export * from './switch-slot';

@NgModule({
  imports: [Switch, SwitchSlot, SwitchRequiredValidator],
  exports: [Switch, SwitchSlot, SwitchRequiredValidator],
})
export class SWITCH {}
