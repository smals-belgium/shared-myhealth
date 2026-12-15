import { Directive, forwardRef } from '@angular/core';
import {
  CheckboxRequiredValidator as NativeValidator,
  NG_VALIDATORS,
} from '@angular/forms';

@Directive({
  selector:
    'mh-switch[required][formControlName],mh-switch[required][formControl],mh-switch[required][ngModel]',
  providers: [
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => SwitchRequiredValidator),
      multi: true,
    },
  ],
})
export class SwitchRequiredValidator extends NativeValidator {}
