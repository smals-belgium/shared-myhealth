import { anyClientDocument } from './document.payload.mock.js';
import { downloadEvent } from './download.event.js';

export const anyDownloadEvent = downloadEvent(anyClientDocument);
