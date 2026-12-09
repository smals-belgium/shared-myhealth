import { refreshEvent } from '../event/refresh.event.js';
import type { RefreshEvent } from '../event/refresh.event.js';

import {
  WebComponentElement,
  webComponentAttributes,
} from './web-component.base.js';
import {
  WebComponentAttributeInitError,
  WebComponentInitError,
} from './web-component.error.js';

let refreshImplementation: () => Promise<unknown> = () => Promise.resolve();

class TestElement extends WebComponentElement {
  // eslint-disable-next-line class-methods-use-this -- delegates to the per-test implementation
  protected override readonly refreshData = () => refreshImplementation();
}
customElements.define('test-element', TestElement);

const createElement = (attributes: string[] = webComponentAttributes) => {
  const element = new TestElement();
  attributes.forEach(attr => element.setAttribute(attr, 'x'));
  return element;
};

const collectRefreshStatuses = (element: HTMLElement) => {
  const statuses: string[] = [];
  element.addEventListener('refresh', event =>
    statuses.push((event as RefreshEvent).detail.status),
  );
  return statuses;
};

describe('WebComponentElement', () => {
  beforeEach(() => {
    refreshImplementation = () => Promise.resolve();
  });

  describe('property accessors', () => {
    it('reflects string properties to attributes', () => {
      const element = new TestElement();

      element.userLanguage = 'nl';
      element.configName = 'dev';
      element.authenticationStatus = 'unauthenticated';

      expect(element.getAttribute('user-language')).toBe('nl');
      expect(element.getAttribute('config-name')).toBe('dev');
      expect(element.getAttribute('authentication-status')).toBe(
        'unauthenticated',
      );
      expect(element.userLanguage).toBe('nl');
    });

    it.each([
      ['userLanguage', 'en'],
      ['configName', 'dev'],
      ['authenticationStatus', 'unauthenticated'],
    ] as const)(
      'falls back to a default for %s when the attribute is missing',
      (property, fallback) => {
        expect(new TestElement()[property]).toBe(fallback);
      },
    );

    it.each([
      ['user-language', 'userLanguage', 'en'],
      ['config-name', 'configName', 'dev'],
      ['authentication-status', 'authenticationStatus', 'unauthenticated'],
    ] as const)(
      'falls back to a default when %s is invalid',
      (attribute, property, fallback) => {
        const element = new TestElement();
        element.setAttribute(attribute, 'invalid');

        expect(element[property]).toBe(fallback);
      },
    );

    it.each([
      ['crashReportingEnabled', 'crash-reporting-enabled'],
      ['offlineDataStorageEnabled', 'offline-data-storage-enabled'],
      ['isOfflineAuthenticated', 'is-offline-authenticated'],
    ] as const)('maps %s to a boolean attribute', (property, attribute) => {
      const element = new TestElement();

      element[property] = false;
      expect(element.getAttribute(attribute)).toBe('false');
      expect(element[property]).toBe(false);

      element[property] = true;
      expect(element.getAttribute(attribute)).toBe('true');
      expect(element[property]).toBe(true);
    });

    it.each([
      ['crashReportingEnabled', 'crash-reporting-enabled'],
      ['offlineDataStorageEnabled', 'offline-data-storage-enabled'],
      ['isOfflineAuthenticated', 'is-offline-authenticated'],
    ] as const)(
      '%s is false when the attribute is missing, empty or not a boolean',
      (property, attribute) => {
        const element = new TestElement();
        expect(element[property]).toBe(false);

        element.setAttribute(attribute, '');
        expect(element[property]).toBe(false);

        // JSON string "true" (quotes included in the attribute value), not the boolean
        element.setAttribute(attribute, '"true"');
        expect(element[property]).toBe(false);

        element.setAttribute(attribute, '"yes"');
        expect(element[property]).toBe(false);

        element.setAttribute(attribute, 'not json');
        expect(element[property]).toBe(false);

        element.setAttribute(attribute, '1');
        expect(element[property]).toBe(false);
      },
    );

    it('serialises user contact info as JSON and reads it back', () => {
      const element = new TestElement();
      const info = {
        email: 'jane@example.com',
        dialCode: '+32',
        phoneNumber: '470123456',
      };

      element.userContactInfo = info;

      expect(element.getAttribute('user-contact-info')).toBe(
        JSON.stringify(info),
      );
      expect(element.userContactInfo).toEqual(info);
    });

    it.each([
      ['missing', null],
      ['empty', ''],
      ['not an object', '"text"'],
      ['not valid contact info', '{"email":42}'],
      ['malformed JSON', '{"email":'],
    ])(
      'falls back to empty contact info when the attribute is %s',
      (_description, value) => {
        const element = new TestElement();
        if (value !== null) element.setAttribute('user-contact-info', value);

        expect(element.userContactInfo).toEqual({});
      },
    );
  });

  describe('observedAttributes', () => {
    it('exposes all web component attributes', () => {
      expect(TestElement.observedAttributes).toEqual(webComponentAttributes);
    });
  });

  describe('constructor', () => {
    it('attaches a shadow root with the template content', () => {
      const template = document.createElement('template');
      template.innerHTML = '<h1>Hello</h1>';

      const element = new TestElement(template);

      expect(element.shadowRoot?.querySelector('h1')?.textContent).toBe(
        'Hello',
      );
    });

    it('does not attach a shadow root without a template', () => {
      expect(new TestElement().shadowRoot).toBeNull();
    });
  });

  describe('connectedCallback', () => {
    it('throws when an attribute is missing', () => {
      const element = createElement(['user-language']);

      expect(() => element.connectedCallback()).toThrow(
        WebComponentAttributeInitError,
      );
      expect(() => element.connectedCallback()).toThrow(
        /Missing attribute "config-name"/u,
      );
    });

    it('does not throw when all attributes are present', () => {
      expect(() => createElement().connectedCallback()).not.toThrow();
    });
  });

  describe('refresh', () => {
    it('responds with success after a successful refresh request', async () => {
      const element = createElement();
      const statuses = collectRefreshStatuses(element);
      element.connectedCallback();

      element.dispatchEvent(refreshEvent({ status: 'request' }));

      await vi.waitFor(() => expect(statuses).toEqual(['request', 'success']));
    });

    it('responds with fail when refreshing rejects', async () => {
      refreshImplementation = () => Promise.reject(new Error('boom'));
      const element = createElement();
      const statuses = collectRefreshStatuses(element);
      element.connectedCallback();

      element.dispatchEvent(refreshEvent({ status: 'request' }));

      await vi.waitFor(() => expect(statuses).toEqual(['request', 'fail']));
    });

    it('ignores events that are not requests', async () => {
      const refreshData = vi.fn(() => Promise.resolve());
      refreshImplementation = refreshData;
      const element = createElement();
      element.connectedCallback();

      element.dispatchEvent(refreshEvent({ status: 'success' }));
      element.dispatchEvent(refreshEvent({ status: 'fail' }));
      await Promise.resolve();

      expect(refreshData).not.toHaveBeenCalled();
    });

    it('stops listening after disconnect', async () => {
      const refreshData = vi.fn(() => Promise.resolve());
      refreshImplementation = refreshData;
      const element = createElement();
      element.connectedCallback();
      element.disconnectedCallback();

      element.dispatchEvent(refreshEvent({ status: 'request' }));
      await Promise.resolve();

      expect(refreshData).not.toHaveBeenCalled();
    });
  });
});

describe('web component errors', () => {
  it('formats the init error with a lowercase tag name', () => {
    expect(new WebComponentInitError('MY-TAG', 'Oops').message).toBe(
      'Failed to initialise web component <my-tag>. Oops.',
    );
  });

  it('mentions the missing attribute', () => {
    const error = new WebComponentAttributeInitError('MY-TAG', 'user-language');

    expect(error).toBeInstanceOf(WebComponentInitError);
    expect(error.message).toContain('Missing attribute "user-language"');
  });
});
