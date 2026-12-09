import { anyClientDocument } from './document.payload.mock.js';
import { shareEvent } from './share.event.js';
import type { ShareEventDetail } from './share.event.js';

export const anyShareEventDetail: ShareEventDetail = anyClientDocument;

export const shareEventDetailWith = (props: Partial<ShareEventDetail>) => ({
  ...anyShareEventDetail,
  ...props,
});

export const anyShareEvent = shareEvent(anyShareEventDetail);
