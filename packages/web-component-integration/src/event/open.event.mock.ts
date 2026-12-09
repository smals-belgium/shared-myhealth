import { openEvent } from './open.event.js';
import type { OpenEventDetail } from './open.event.js';

export const anyOpenEventDetail: OpenEventDetail = {
  componentTag: '',
};

export const openEventDetailWith = (props: Partial<OpenEventDetail>) => ({
  ...anyOpenEventDetail,
  ...props,
});

export const anyOpenEvent = openEvent(anyOpenEventDetail);
