// Strict book-upload file validation (2026-12-24 security re-audit,
// item 3).
//
// The bug: a legacy Word .doc file fell into the plain-text branch of
// handleFileUpload, was read as garbled binary text, sent to the AI and
// could cost a credit for nonsense. Now the type is checked three ways
// before anything is read, summarised or charged:
//   1. extension allowlist (.pdf / .docx / .txt / .md only, .doc named
//      explicitly so the user gets a clear "convert it" message),
//   2. magic bytes (the file's real signature, not its name),
//   3. on the server again: bookType/bookMimeType allowlists, PDF magic
//      inside the base64 payload, and binary-garbage detection in text.
// The client checks are for a friendly message; the server checks are
// the ones that protect the credit, because the client can be bypassed.
//
// Pure functions, covered by scripts/security-tests.mjs.

export const ALLOWED_BOOK_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md'] as const;

/** Hard client-side size ceiling so a huge file cannot freeze the tab. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export type UploadKind = 'pdf' | 'docx' | 'text';

export type UploadRejection =
  | 'legacy_doc'
  | 'unsupported_extension'
  | 'too_large'
  | 'magic_mismatch';

export function uploadExtension(fileName: string): string {
  const match = fileName.toLowerCase().match(/\.[a-z0-9]+$/);
  return match ? match[0] : '';
}

export function classifyUpload(
  fileName: string,
  fileSize: number
): { ok: true; kind: UploadKind } | { ok: false; reason: UploadRejection } {
  const ext = uploadExtension(fileName);
  if (ext === '.doc') return { ok: false, reason: 'legacy_doc' };
  if (!(ALLOWED_BOOK_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, reason: 'unsupported_extension' };
  }
  if (fileSize > MAX_UPLOAD_BYTES) return { ok: false, reason: 'too_large' };
  const kind: UploadKind =
    ext === '.pdf' ? 'pdf' : ext === '.docx' ? 'docx' : 'text';
  return { ok: true, kind };
}

// --- Magic bytes (first bytes of the file, as numbers) ---

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((value, index) => bytes[index] === value);
}

/** %PDF- */
export function isPdfBytes(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
}

/** PK\x03\x04 — .docx is a zip archive. */
export function isZipBytes(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]);
}

/** D0 CF 11 E0 — legacy OLE compound file: .doc/.xls/.ppt. */
export function isOleBytes(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0]);
}

/**
 * Does the file's real signature match the kind its name claims?
 * Text files have no signature, so they must simply not be a known
 * binary format (PDF, zip/docx, or legacy OLE/.doc) in disguise.
 */
export function magicMatchesKind(kind: UploadKind, head: Uint8Array): boolean {
  if (kind === 'pdf') return isPdfBytes(head);
  if (kind === 'docx') return isZipBytes(head);
  return !isPdfBytes(head) && !isZipBytes(head) && !isOleBytes(head);
}

// --- Server-side payload validation (runs before any credit check) ---

export const ALLOWED_BOOK_TYPES = ['pdf', 'word'] as const;
export const ALLOWED_BOOK_MIME_TYPES = ['application/pdf'] as const;

/**
 * True when extracted "text" is really binary garbage: NUL bytes, the
 * OLE signature spelled out, or a high share of control characters.
 * Real Arabic/English book text has essentially none of these.
 */
export function looksLikeBinaryText(text: string): boolean {
  if (text.includes('\u0000')) return true;
  const sample = text.slice(0, 4000);
  if (!sample) return false;
  let control = 0;
  for (const char of sample) {
    const code = char.codePointAt(0) ?? 0;
    if (
      (code < 0x20 && char !== '\n' && char !== '\r' && char !== '\t') ||
      code === 0xfffd
    ) {
      control += 1;
    }
  }
  return control / sample.length > 0.02;
}

export interface BookPayload {
  bookFileName?: unknown;
  bookType?: unknown;
  bookMimeType?: unknown;
  bookText?: unknown;
  bookBase64?: unknown;
}

export type BookPayloadRejection =
  | 'legacy_doc'
  | 'unsupported_book_type'
  | 'unsupported_mime_type'
  | 'base64_not_pdf'
  | 'binary_text';

/**
 * Validate a book payload from the request body. Returns null when the
 * payload is acceptable (or carries no book at all — a plain link), or
 * the rejection reason. Callers must run this BEFORE loading the profile
 * or touching credits, so a rejected file can never cost anything.
 */
export function validateBookPayload(
  payload: BookPayload
): BookPayloadRejection | null {
  const hasBook =
    typeof payload.bookText === 'string' ||
    typeof payload.bookBase64 === 'string';
  if (!hasBook) return null;

  if (typeof payload.bookFileName === 'string') {
    if (uploadExtension(payload.bookFileName) === '.doc') {
      return 'legacy_doc';
    }
  }

  if (
    payload.bookType !== undefined &&
    !(ALLOWED_BOOK_TYPES as readonly unknown[]).includes(payload.bookType)
  ) {
    return 'unsupported_book_type';
  }

  if (typeof payload.bookBase64 === 'string') {
    if (
      payload.bookMimeType !== undefined &&
      !(ALLOWED_BOOK_MIME_TYPES as readonly unknown[]).includes(
        payload.bookMimeType
      )
    ) {
      return 'unsupported_mime_type';
    }
    // Decode only the head: enough to check the %PDF- signature without
    // materialising the whole file. Buffer exists on the server; the
    // atob fallback keeps this module importable in the browser bundle.
    const head = decodeBase64Head(payload.bookBase64, 16);
    if (!head || !isPdfBytes(head)) return 'base64_not_pdf';
  }

  if (typeof payload.bookText === 'string' && payload.bookText) {
    if (looksLikeBinaryText(payload.bookText)) return 'binary_text';
  }

  return null;
}

function decodeBase64Head(base64: string, byteCount: number): Uint8Array | null {
  // Reject anything outside the base64 alphabet up front (a data: URL
  // prefix or stray characters mean this is not the payload we expect).
  if (!/^[A-Za-z0-9+/=\s]+$/.test(base64.slice(0, 64))) return null;
  const charsNeeded = Math.ceil(byteCount / 3) * 4;
  const head = base64.replace(/\s/g, '').slice(0, charsNeeded);
  try {
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(head, 'base64'));
    }
    const binary = atob(head);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}
