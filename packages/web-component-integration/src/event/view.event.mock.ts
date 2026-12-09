import { anyClientDocument } from './document.payload.mock.js';
import { viewEvent } from './view.event.js';
import type { ViewEventDetail } from './view.event.js';

export const anyViewEventDetail: ViewEventDetail = {
  ...anyClientDocument,
  actions: [],
};

export const viewEventDetailWith = (props: Partial<ViewEventDetail>) => ({
  ...anyViewEventDetail,
  ...props,
});

export const anyViewEvent = viewEvent(anyViewEventDetail);
