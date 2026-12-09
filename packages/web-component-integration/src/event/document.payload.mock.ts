import type {
  ClientDocument,
  DocumentEventDetail,
  ServerDocument,
} from './document.payload.js';

type Payload<T> = T & Pick<DocumentEventDetail, 'title'>;

export const anyClientDocument: Payload<ClientDocument> = {
  title: '',
  content: '',
  fileName: '.',
  mimeType: 'text/plain',
};

export const clientDocumentWith = (
  props: Partial<Payload<ClientDocument>>,
) => ({
  ...anyClientDocument,
  ...props,
});

export const anyServerDocument: Payload<ServerDocument> = {
  title: '',
  url: '',
};

export const serverDocumentWith = (
  props: Partial<Payload<ServerDocument>>,
) => ({
  ...anyServerDocument,
  ...props,
});
