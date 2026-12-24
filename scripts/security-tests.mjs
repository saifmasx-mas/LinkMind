// Unified automated security tests (2026-12-24 re-audit, item 4).
//
// Run: npm run test:security   (or: node scripts/security-tests.mjs)
//
// No network and no secrets needed. The pure security helpers are
// compiled with the project's tsc (same pattern as the smoke scripts)
// and asserted directly; the rest are static checks on the shipped
// code (CSP shape, CORS, exact dependency pins, no HTML injection
// sinks). Exit code 1 on any failure, so this can gate a deploy.

import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const outDir = mkdtempSync(join(tmpdir(), 'linkmind-security-test-'));
try {
  execSync(
    `./node_modules/.bin/tsc lib/request-guard.ts lib/file-validation.ts lib/env-check.ts lib/csp.ts lib/security-log.ts lib/book-upload.ts lib/session-cookie.ts --outDir ${outDir} --module commonjs --target es2020 --moduleResolution node --esModuleInterop --skipLibCheck --declaration false`,
    { stdio: 'pipe', cwd: root }
  );
} catch (error) {
  console.error(
    'Failed to compile security libs:',
    error.stdout?.toString(),
    error.stderr?.toString()
  );
  rmSync(outDir, { recursive: true, force: true });
  process.exit(1);
}

const guard = await import(join(outDir, 'request-guard.js'));
const files = await import(join(outDir, 'file-validation.js'));
const env = await import(join(outDir, 'env-check.js'));
const csp = await import(join(outDir, 'csp.js'));
const seclog = await import(join(outDir, 'security-log.js'));
const session = await import(join(outDir, 'session-cookie.js'));

let failures = 0;
function check(name, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

// 1) Origin guard: foreign browser POSTs refused, own calls pass.
const base = {
  method: 'POST',
  pathname: '/api/analyze',
  host: 'www.mylinkmind.com',
  secFetchSite: 'same-origin',
};
check('same-origin POST allowed', guard.checkRequestOrigin({ ...base, origin: 'https://www.mylinkmind.com' }).allowed);
check('foreign origin POST blocked', !guard.checkRequestOrigin({ ...base, origin: 'https://evil.example', secFetchSite: 'cross-site' }).allowed);
check('foreign origin blocked even without sec-fetch', !guard.checkRequestOrigin({ ...base, origin: 'https://evil.example', secFetchSite: null }).allowed);
check('allowlisted own domain allowed', guard.checkRequestOrigin({ ...base, origin: 'https://pi.mylinkmind.com', secFetchSite: 'same-site' }).allowed);
check('pi pinet origin allowed cross-site', guard.checkRequestOrigin({ ...base, origin: 'https://linkmind8179.pinet.com', secFetchSite: 'cross-site' }).allowed);
check('no Origin (server call) allowed, auth still applies', guard.checkRequestOrigin({ ...base, origin: null, secFetchSite: null }).allowed);
check('GET not guarded', guard.checkRequestOrigin({ ...base, method: 'GET', origin: 'https://evil.example', secFetchSite: 'cross-site' }).allowed);
check('telegram webhook exempt (secret header)', guard.checkRequestOrigin({ ...base, pathname: '/api/telegram', origin: null, secFetchSite: null }).allowed);
check('malformed origin blocked', !guard.checkRequestOrigin({ ...base, origin: 'not a url', secFetchSite: null }).allowed);
check('http own-domain origin not allowlisted', !guard.isAllowlistedOrigin('http://www.mylinkmind.com'));

// 2) CORS: never '*', echo only allowlisted.
check('cors echoes allowlisted origin', guard.corsAllowOrigin('https://pi.mylinkmind.com', 'https://www.mylinkmind.com') === 'https://pi.mylinkmind.com');
check('cors foreign origin gets canonical, never *', guard.corsAllowOrigin('https://evil.example', 'https://www.mylinkmind.com') === 'https://www.mylinkmind.com');
check('cors no origin gets canonical', guard.corsAllowOrigin(null, 'https://www.mylinkmind.com') === 'https://www.mylinkmind.com');

// 3) File validation: .doc refused before anything, magic bytes checked.
check('.doc rejected as legacy_doc', files.classifyUpload('book.doc', 1000).reason === 'legacy_doc');
check('.DOC uppercase rejected', files.classifyUpload('BOOK.DOC', 1000).ok === false);
check('.docx accepted', files.classifyUpload('book.docx', 1000).kind === 'docx');
check('.pdf accepted', files.classifyUpload('book.pdf', 1000).kind === 'pdf');
check('.txt/.md accepted', files.classifyUpload('a.txt', 1).kind === 'text' && files.classifyUpload('a.md', 1).kind === 'text');
check('.exe rejected', files.classifyUpload('a.exe', 1000).ok === false);
check('no extension rejected', files.classifyUpload('book', 1000).ok === false);
check('oversize rejected', files.classifyUpload('book.pdf', 26 * 1024 * 1024).reason === 'too_large');
const pdfHead = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const zipHead = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
const oleHead = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1]);
check('pdf magic matches pdf', files.magicMatchesKind('pdf', pdfHead));
check('ole (.doc) bytes do not pass as pdf', !files.magicMatchesKind('pdf', oleHead));
check('ole bytes do not pass as docx', !files.magicMatchesKind('docx', oleHead));
check('ole bytes do not pass as text', !files.magicMatchesKind('text', oleHead));
check('zip bytes pass as docx', files.magicMatchesKind('docx', zipHead));
check('plain text passes as text', files.magicMatchesKind('text', new TextEncoder().encode('مرحبا بالعالم')));

// Server payload validation (the credit-protecting layer).
const pdfBase64 = Buffer.from('%PDF-1.7 fake book bytes').toString('base64');
const oleBase64 = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).toString('base64');
check('server: .doc filename rejected', files.validateBookPayload({ bookFileName: 'x.doc', bookText: 'نص', bookType: 'word' }) === 'legacy_doc');
check('server: unknown bookType rejected', files.validateBookPayload({ bookText: 'نص', bookType: 'exe' }) === 'unsupported_book_type');
check('server: non-pdf mime rejected', files.validateBookPayload({ bookBase64: pdfBase64, bookMimeType: 'application/msword', bookType: 'pdf' }) === 'unsupported_mime_type');
check('server: base64 that is not a PDF rejected', files.validateBookPayload({ bookBase64: oleBase64, bookMimeType: 'application/pdf', bookType: 'pdf' }) === 'base64_not_pdf');
check('server: real PDF base64 accepted', files.validateBookPayload({ bookBase64: pdfBase64, bookMimeType: 'application/pdf', bookType: 'pdf' }) === null);
check('server: binary garbage text rejected', files.validateBookPayload({ bookText: 'abc\u0000def\u0001\u0002', bookType: 'word' }) === 'binary_text');
check('server: real Arabic text accepted', files.validateBookPayload({ bookText: 'هذا كتاب عربي حقيقي عن اللغة والأدب.', bookType: 'word' }) === null);
check('server: plain link payload untouched', files.validateBookPayload({}) === null);

// 4) Env check: missing core named, values never needed.
const full = Object.fromEntries(
  [...env.REQUIRED_ENV_VARS, ...Object.keys(env.OPTIONAL_ENV_VARS)].map((k) => [k, 'x'])
);
check('env: full config passes', env.checkEnv(full).missingRequired.length === 0);
check('env: missing core named exactly', env.checkEnv({}).missingRequired.join(',') === env.REQUIRED_ENV_VARS.join(','));
check('env: blank counts as missing', env.checkEnv({ ...full, SUPABASE_SERVICE_ROLE_KEY: '  ' }).missingRequired.includes('SUPABASE_SERVICE_ROLE_KEY'));

// 5) CSP: nonce script-src without unsafe-inline, both copies.
for (const pi of [false, true]) {
  const policy = csp.buildContentSecurityPolicy('TESTNONCE', { pi });
  const scriptSrc = policy.split(';').find((part) => part.trim().startsWith('script-src'));
  check(`csp pi=${pi}: script-src has nonce`, scriptSrc.includes("'nonce-TESTNONCE'"));
  check(`csp pi=${pi}: script-src has no unsafe-inline`, !scriptSrc.includes('unsafe-inline'));
  check(`csp pi=${pi}: object-src none`, policy.includes("object-src 'none'"));
  check(`csp pi=${pi}: turnstile allowed`, scriptSrc.includes('https://challenges.cloudflare.com'));
}
check('csp main: frame-ancestors none', csp.buildContentSecurityPolicy('N').includes("frame-ancestors 'none'"));
check('csp pi: pi sdk allowed + pinet framing', (() => { const p = csp.buildContentSecurityPolicy('N', { pi: true }); return p.includes('https://sdk.minepi.com') && p.includes('https://*.pinet.com'); })());

// 6) Security log: structured, and personal data cannot ride along.
const line = seclog.formatSecurityEvent(
  { event: 'auth_failed', route: '/api/analyze?token=secret', severity: 'warn', detail: 'user@example.com' },
  new Date('2026-12-24T00:00:00Z')
);
const parsed = JSON.parse(line);
check('log: structured json with event+route', parsed.type === 'security_event' && parsed.event === 'auth_failed' && parsed.route === '/api/analyze');
check('log: email-like detail dropped', !line.includes('user@example.com') && !('detail' in parsed));
check('log: query string stripped', !line.includes('secret'));

// 6b) HttpOnly cookie session (2026-12-24): chunking, flags, expiry.
const fakeJwt = (exp) =>
  'eyJhbGciOiJIUzI1NiJ9.' +
  Buffer.from(JSON.stringify({ exp })).toString('base64url') +
  '.sig';
const sessionHeaders = session.sessionCookieHeaders(
  { access_token: fakeJwt(2000000000), refresh_token: 'refresh-abc', expires_in: 3600 },
  true
);
check('cookie: session cookies are HttpOnly+Secure+SameSite=Lax',
  sessionHeaders.every((h) => h.includes('HttpOnly') && h.includes('Secure') && h.includes('SameSite=Lax') && h.includes('Path=/')));
check('cookie: access cookie max-age follows expires_in',
  sessionHeaders.some((h) => h.startsWith('lm-access=') && h.includes('Max-Age=3600')));
const roundTrip = session.readSessionTokens(
  session.parseCookieHeader(
    sessionHeaders.map((h) => h.split(';')[0]).join('; ')
  )
);
check('cookie: tokens round-trip through the header',
  roundTrip.accessToken === fakeJwt(2000000000) && roundTrip.refreshToken === 'refresh-abc');
const longToken = 'a'.repeat(7000);
const longHeaders = session.sessionCookieHeaders(
  { access_token: longToken, refresh_token: 'r', expires_in: 3600 },
  true
);
check('cookie: long token is chunked under 4KB per cookie',
  longHeaders.length >= 4 && longHeaders.every((h) => h.length < 4096));
const longRoundTrip = session.readSessionTokens(
  session.parseCookieHeader(longHeaders.map((h) => h.split(';')[0]).join('; '))
);
check('cookie: chunked token reassembles exactly', longRoundTrip.accessToken === longToken);
const shrinkHeaders = session.sessionCookieHeaders(
  { access_token: 'short', refresh_token: 'r', expires_in: 3600 },
  true,
  new Set(['lm-access', 'lm-access.1', 'lm-access.2', 'lm-refresh'])
);
check('cookie: stale chunks cleared when token shrinks',
  shrinkHeaders.some((h) => h.startsWith('lm-access.1=;') && h.includes('Max-Age=0')) &&
  shrinkHeaders.some((h) => h.startsWith('lm-access.2=;') && h.includes('Max-Age=0')));
const clearHeaders = session.clearSessionCookieHeaders(
  new Set(['lm-access', 'lm-access.1', 'lm-refresh']),
  true
);
check('cookie: logout clears every session cookie chunk',
  clearHeaders.length === 3 && clearHeaders.every((h) => h.includes('Max-Age=0') && h.includes('HttpOnly')));
check('cookie: jwt expiry decoded', session.jwtExpiresAt(fakeJwt(1234567890)) === 1234567890);
check('cookie: malformed jwt has no expiry', session.jwtExpiresAt('not-a-jwt') === null);
check('cookie: secure on https, relaxed only on localhost',
  session.isSecureRequest(new Headers({ 'x-forwarded-proto': 'https', host: 'www.mylinkmind.com' })) === true &&
  session.isSecureRequest(new Headers({ host: 'localhost:3000' })) === false &&
  session.isSecureRequest(new Headers({ host: 'www.mylinkmind.com' })) === true);

// 7) Static checks on the shipped code.
function read(path) {
  return readFileSync(join(root, path), 'utf8');
}
function walk(dir) {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    return statSync(join(root, path)).isDirectory() ? walk(path) : [path];
  });
}
const codeFiles = [...walk('app'), ...walk('lib'), ...walk('components')].filter(
  (path) => /\.(ts|tsx)$/.test(path)
);
const allCode = codeFiles.map(read).join('\n');
check('static: no dangerouslySetInnerHTML', !allCode.includes('dangerouslySetInnerHTML'));
check('static: no eval(', !/\beval\s*\(/.test(allCode));
check('static: middleware sets CSP + origin guard', (() => { const m = read('middleware.ts'); return m.includes('buildContentSecurityPolicy') && m.includes('checkRequestOrigin'); })());
check('static: next.config has no second CSP', !read('next.config.ts').includes("key: 'Content-Security-Policy'"));
check('static: analyze validates book before profile load', (() => { const a = read('app/api/analyze/route.ts'); return a.indexOf('validateBookPayload') < a.indexOf("from('user_profiles')"); })());
check('static: instrumentation fails on missing core env', read('instrumentation.ts').includes('missingRequired'));
check('static: no browser supabase client/session', !read('lib/supabase.ts').includes('createClient') && ![...walk('app'), ...walk('components')].filter((path) => /\.(ts|tsx)$/.test(path)).map(read).join('\n').includes('persistSession'));
check('static: auth routes set HttpOnly cookies server-side', (() => { const l = read('app/api/auth/login/route.ts'); return l.includes('sessionCookieSpecs') && l.includes('signInWithPassword'); })());
check('static: api auth reads cookie, never Bearer header', (() => { const a = read('lib/auth.ts'); return a.includes('readSessionTokens') && !a.includes("headers.get('authorization')"); })());
check('static: middleware refreshes cookie session', read('middleware.ts').includes('refreshSessionTokens'));
check('static: page reads identity from /api/auth/session', read('app/page.tsx').includes('/api/auth/session'));

const pkg = JSON.parse(read('package.json'));
const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
const unpinned = Object.entries(allDeps).filter(([, version]) => !/^\d+\.\d+\.\d+$/.test(version));
check('deps: every version pinned exactly', unpinned.length === 0, unpinned.map(([name, v]) => `${name}@${v}`).join(' '));

rmSync(outDir, { recursive: true, force: true });
console.log(failures === 0 ? '\nALL SECURITY TESTS PASSED' : `\n${failures} SECURITY TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
