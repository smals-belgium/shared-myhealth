import { Directive, forwardRef, input } from '@angular/core';
import {
  CheckboxControlValueAccessor,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';

@Directive({
  selector: 'mh-switch',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => Switch),
      multi: true,
    },
  ],
  host: {
    '[attr.title]': 'title()',
    '(change)': 'onChange($any($event.target).checked)',
    '(blur)': 'onTouched()',
  },
})
export class Switch extends CheckboxControlValueAccessor {
  readonly title = input('');
}
