import { anyClientDocument } from './document.payload.mock.js';
import { printEvent } from './print.event.js';
import type { PrintEventDetail } from './print.event.js';

export const anyPrintEventDetail: PrintEventDetail = anyClientDocument;

export const printEventDetailWith = (props: Partial<PrintEventDetail>) => ({
  ...anyPrintEventDetail,
  ...props,
});

export const anyPrintEvent = printEvent(anyPrintEventDetail);
