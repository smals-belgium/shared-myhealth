import { refreshEvent } from './refresh.event.js';
import type { RefreshEventDetail } from './refresh.event.js';

export const anyRefreshEventDetail: RefreshEventDetail = {
  status: 'success',
};

export const refreshEventDetailWith = (props: Partial<RefreshEventDetail>) => ({
  ...anyRefreshEventDetail,
  ...props,
});

export const anyRefreshEvent = refreshEvent(anyRefreshEventDetail);
