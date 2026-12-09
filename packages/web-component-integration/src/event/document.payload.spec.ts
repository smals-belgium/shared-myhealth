import { isClientDocument, isServerDocument } from './document.payload.js';
import {
  anyClientDocument,
  anyServerDocument,
  clientDocumentWith,
  serverDocumentWith,
} from './document.payload.mock.js';

describe('document payload predicates', () => {
  const clientDocuments = [
    ['a string content', anyClientDocument],
    ['a Blob content', clientDocumentWith({ content: new Blob(['data']) })],
    ['an empty string content', clientDocumentWith({ content: '' })],
  ] as const;

  const serverDocuments = [
    ['a url', anyServerDocument],
    ['a url and audience', serverDocumentWith({ audience: 'my-audience' })],
    ['an empty url', serverDocumentWith({ url: '' })],
  ] as const;

  describe('isClientDocument', () => {
    it.each(clientDocuments)(
      'accepts a client document with %s',
      (_description, payload) => {
        expect(isClientDocument(payload)).toBe(true);
      },
    );

    it.each(serverDocuments)(
      'rejects a server document with %s',
      (_description, payload) => {
        expect(isClientDocument(payload)).toBe(false);
      },
    );
  });

  describe('isServerDocument', () => {
    it.each(serverDocuments)(
      'accepts a server document with %s',
      (_description, payload) => {
        expect(isServerDocument(payload)).toBe(true);
      },
    );

    it.each(clientDocuments)(
      'rejects a client document with %s',
      (_description, payload) => {
        expect(isServerDocument(payload)).toBe(false);
      },
    );
  });
});
