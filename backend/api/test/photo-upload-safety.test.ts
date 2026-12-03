import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import sharp from 'sharp';
import { startHarness } from './harness';

let h: Awaited<ReturnType<typeof startHarness>>;
before(async () => {
  h = await startHarness('photo-safety' + (process.env.TEST_DB_TAG ?? ''));
});
after(async () => {
  await h?.stop();
});

const put = (token: string, body: Buffer | string, type = 'image/jpeg') =>
  fetch(`${h.base}/v1/me/photo`, { method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': type }, body: new Uint8Array(Buffer.from(body)) });

/** Asserts the upload was refused and that nothing was stored for the person. */
async function refused(token: string, id: string, res: Response, codes: string[]) {
  assert.ok(res.status >= 400 && res.status < 500, `expected a 4xx, got ${res.status}`);
  const body = (await res.json().catch(() => ({}))) as any;
  if (codes.length) assert.ok(codes.includes(body.code), `got ${JSON.stringify(body)}`);
  assert.equal((await fetch(`${h.base}/v1/users/${id}/photo`)).status, 404, 'nothing may be stored');
  assert.equal((await h.get('/v1/me', token)).body.profile.photoUrl, null);
}

describe('profile photo upload refuses anything that is not a real picture', () => {
  it('rejects a script renamed to .jpg (sent as image/jpeg)', async () => {
    const u = await h.verified('Js');
    await refused(u.token, u.id, await put(u.token, `<script>alert(document.cookie)</script>`), ['INVALID_IMAGE']);
    await refused(u.token, u.id, await put(u.token, `<?php system($_GET['c']); ?>`), ['INVALID_IMAGE']);
    await refused(u.token, u.id, await put(u.token, `MZ\x90\x00 this pretends to be an exe`), ['INVALID_IMAGE']);
  });

  it('rejects an SVG with a script, under any image type', async () => {
    const u = await h.verified('Svg');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><rect width="10" height="10"/></svg>`;
    for (const type of ['image/svg+xml', 'image/jpeg', 'image/png']) {
      await refused(u.token, u.id, await put(u.token, svg, type), ['INVALID_IMAGE']);
    }
  });

  it('rejects an HTML page and a non-image content type', async () => {
    const u = await h.verified('Html');
    await refused(u.token, u.id, await put(u.token, `<html><body><script>alert(1)</script></body></html>`, 'image/png'), ['INVALID_IMAGE']);
    // a JSON/text/pdf body is never even read as an upload
    for (const type of ['text/html', 'application/javascript', 'application/pdf', 'application/octet-stream']) {
      await refused(u.token, u.id, await put(u.token, '<script>alert(1)</script>', type), []);
    }
  });

  it('rejects a file over 6 MB', async () => {
    const u = await h.verified('Big');
    const res = await put(u.token, Buffer.alloc(7 * 1024 * 1024, 0xff), 'image/jpeg');
    assert.ok([400, 413].includes(res.status), `got ${res.status}`);
    assert.equal((await fetch(`${h.base}/v1/users/${u.id}/photo`)).status, 404);
  });

  it('rejects an empty body and a signed-out caller', async () => {
    const u = await h.verified('Empty');
    await refused(u.token, u.id, await put(u.token, Buffer.alloc(0)), ['NO_IMAGE']);
    const anon = await fetch(`${h.base}/v1/me/photo`, { method: 'PUT', headers: { 'content-type': 'image/png' }, body: new Uint8Array([1, 2, 3]) });
    assert.equal(anon.status, 401);
  });

  it('strips a script hidden inside a real picture: only clean webp pixels are kept', async () => {
    const u = await h.verified('Poly');
    const png = await sharp({ create: { width: 200, height: 200, channels: 3, background: { r: 10, g: 90, b: 200 } } }).png().toBuffer();
    const marker = '<script>alert("pwned")</script>PAYLOAD_MARKER';
    const polyglot = Buffer.concat([png, Buffer.from(marker)]); // a valid PNG with a script glued on the end
    const ok = await put(u.token, polyglot, 'image/png');
    assert.equal(ok.status, 200);
    const { photoUrl } = (await ok.json()) as any;
    const served = await fetch(h.base + photoUrl);
    assert.equal(served.headers.get('content-type'), 'image/webp');
    assert.equal(served.headers.get('x-content-type-options'), 'nosniff');
    const bytes = Buffer.from(await served.arrayBuffer());
    assert.equal((await sharp(bytes).metadata()).format, 'webp');
    assert.ok(!bytes.includes('PAYLOAD_MARKER') && !bytes.includes('<script'), 'the hidden script must not survive');
  });
});
