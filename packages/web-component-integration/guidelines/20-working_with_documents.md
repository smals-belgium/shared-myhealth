# Guideline on working with documents

This guideline describes how a web component should handle documents from a functional point of view.
For the technical details of the event payloads (`title`, `content`, `mimeType`, `url`, `audience`, ...),
see [03 - Component events](./03-component_events.md).

## General principles

- Document events are fire-and-forget. Nothing is sent back to the component: it cannot know whether the action
  succeeded, was cancelled by the user or was ignored by the host.
- The host application is responsible for giving the user feedback about the status of the action.
  The component doesn't need to (and can't) show success or error messages for these actions.
- Choose how to provide the document:
  - If the document is available on the client, send it as `content` together with its `fileName` and `mimeType`.
  - If it must be fetched from a server secured by the host's OIDC authentication, send a `url`
    (and optionally an `audience`). The host can then download it directly without loading it into memory first.
  - If the server uses any other security mechanism, download the document yourself and send it as `content`.
- Always make sure the file name (including extension) and mime type are correct, as the host relies on them.
- The component is responsible for assessing the security risks of exposing a document through these events.

## Server documents vs. client documents

Every document event carries either a server document or a client document. The host tells them apart by the
presence of `url` or `content`.

|                      | Server document                                         | Client document                                           |
| -------------------- | ------------------------------------------------------- | --------------------------------------------------------- |
| Provided as          | `url` (and optionally `audience`)                       | `content`, `fileName` and `mimeType`                      |
| Who fetches the data | The host downloads it directly from the `url`           | The component already has it in memory                    |
| Metadata             | File name and mime type come from the response headers  | The component sets `fileName` and `mimeType`              |
| Authentication       | Only the OIDC authentication of the host app            | Any, since the component does the fetching                |
| Memory impact        | Low: the host doesn't have to load it into memory first | The whole document is held in memory and sent to the host |

**Server document**

- Use it when the document can be downloaded from a server secured by the host's OIDC authentication.
- The host determines the audience the same way as for `getAccessToken()` and attaches the obtained token to the
  request. Set `audience` only if this document needs a specific one.
- The server must send the file name (including extension) and the mime type as standard response headers.
- A data URL is not supported as `url`. Use a client document instead.

**Client document**

- Use it when the document is already available on the client, or when the server uses any other security mechanism
  than the host's OIDC authentication. In that case, download the document yourself and send it as `content`.
- Be aware that this can have a performance impact for large documents.
- See [Sending properly formatted content](#sending-properly-formatted-content) for how to format `content`.

## Supported file types

The `mimeType` of a client document must be one of the values of the `DocumentMimeType` constant:

| Kind   | File type  | Mime type         |
| ------ | ---------- | ----------------- |
| Text   | HTML       | `text/html`       |
| Text   | Plain text | `text/plain`      |
| Binary | GIF        | `image/gif`       |
| Binary | JPEG       | `image/jpeg`      |
| Binary | PNG        | `image/png`       |
| Text   | SVG        | `image/svg+xml`   |
| Binary | WebP       | `image/webp`      |
| Binary | PDF        | `application/pdf` |

For server documents the mime type comes from the `Content-Type` response header of the `url`. Use the same values
there. The host can preview all of these types (see [Preview](#preview)).

## Sending properly formatted content

How `content` must be formatted depends on the mime type of a client document.

**Text** (mime types matching `text/*`, plus `image/svg+xml`): send the content as a plain string.

```ts
dispatchEvent(
  downloadEvent({
    title: 'Notes',
    fileName: 'notes.txt',
    mimeType: 'text/plain',
    content: 'Hello world',
  }),
);
```

**Binary** (everything else, such as PNG, JPEG, GIF, WebP and PDF): send either

- a `Blob`, or
- a base64-encoded string.

```ts
// From a Blob, e.g. the result of a fetch
const blob = await fetch('/report').then(res => res.blob());
dispatchEvent(
  downloadEvent({
    title: 'Report',
    fileName: 'report.pdf',
    mimeType: 'application/pdf',
    content: blob,
  }),
);
```

A base64 string must contain **only the base64 data**. Do not send a
[data URL](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data) such as
`data:application/pdf;base64,JVBERi0x...`. Hosts may or may not handle it as expected, so strip the
`data:<mime>;base64,` prefix and send `JVBERi0x...` only. The mime type is conveyed by `mimeType`.

Don't put binary data in a plain (non-base64) string either: it gets corrupted. Likewise, sending a text document
as a `Blob` or base64 string is unnecessary; use a string.

Other things to get right:

- `fileName` must be complete, including the extension (e.g. `report.pdf`), and must match the `mimeType`.
- The `url` of a server document is not meant for data URLs. Use a client document instead.
- Make sure the mime type matches the actual content. The host relies on it to decide how to handle the document.

## Upload

There is no upload event. Uploading documents is not handled by the host application:
use your own calls to your backend.

## Download

Dispatch a `download` event to let the host download a document onto the user's device.

The file name written to the device comes from `fileName` (client documents) or from the response headers
of the `url` (server documents). The host decides where the file ends up and informs the user about the result.

## Print

Dispatch a `print` event to send a document to a printer.

- The `title` is used as the name of the print job.
- Optionally set the `orientation` (`portrait` or `landscape`) of the printed document.

The host handles the printing process and any feedback to the user.

## Share

Dispatch a `share` event to share a document with others through the native sharing capabilities of the device.
(**ON HOLD**, see security notice)

- The `title` is used e.g. as the subject when sharing by mail.
- The optional `description` describes the document to the receiver, e.g. the mail body.
- The optional `dialogTitle` sets the title of the share dialog (Android only).

**SECURITY NOTICE:** sharing exposes personal (health) information outside the controlled environment of the
app, which makes it too easy for sensitive data to end up in the wrong hands.
Therefore, host applications (including the MAGS mobile app) **do not support sharing yet** and will ignore
`share` events (and the `share` action of the `view` event) until further notice.
Don't build functionality that depends on it.

## Preview

Dispatch a `view` event to display a document directly in the host application.

All mime types in `DocumentMimeType` can be previewed by the host. For any other type,
the component itself must handle the preview (or offer something else, like a download).

The `actions` property determines which controls the user gets in the viewer:

| Action        | Behaviour                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `download`    | Lets the user download the document (see [Download](#download)).                                                                 |
| `print`       | Lets the user print the document (see [Print](#print)); use `printOrientation` to set the orientation.                           |
| `search`      | Shows a text search box to search within the content of the document (e.g. a PDF or other text content).                         |
| `share`       | Lets the user share the document (see [Share](#share)); use `shareDescription` to describe it. Currently not supported by hosts. |
| `zoom-to-fit` | Shows an icon button to reset the zoom so that the document fits the width of the container.                                     |

- The list of actions may be empty. In that case the viewer only offers the default zoom in/out controls.
- Different hosts may handle actions differently. Be aware of the hosts your component integrates with and how they
  handle actions.
