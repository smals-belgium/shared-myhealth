import { selectEvent } from './select.event.js';
import type { SelectEventDetail } from './select.event.js';

export const anySelectEventDetail: SelectEventDetail<''> = {
  type: '',
  id: '',
};

export const selectEventDetailWith = (
  props: Partial<SelectEventDetail<string>>,
) => ({
  ...anySelectEventDetail,
  ...props,
});

export const anySelectEvent = selectEvent(anySelectEventDetail);
