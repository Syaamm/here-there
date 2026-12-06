import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * The website: the landing page at `/` and the admin console at `/admin/`, served by the API itself when it has been
 * built (`npm run build:web`, which writes build/site at the repository root). Then one program and one address do everything,
 * so putting the code on a server and starting the API is all that is needed for the admin console to be live. There is no web
 * version of the app: `/app` is never served, even if an old build left a folder for it behind. Without a
 * build (development, tests) nothing here is active and the API answers only the API.
 *
 * `SITE_DIR` points at another folder. The API's own addresses (/v1, the shared-link pages /a and /t, /.well-known) always
 * go to the API first.
 */
export function siteDir(): string | null {
  const dir = path.resolve(process.env.SITE_DIR ?? path.join(__dirname, '..', '..', '..', '..', '..', 'build', 'site'));
  return existsSync(path.join(dir, 'index.html')) ? dir : null;
}

const API_PATHS = /^\/(v1|a|t|\.well-known)(\/|$)/;
const ADMIN_PATH = /^\/admin(\/|$)/;
const APP_PATH = /^\/app(\/|$)/; // gone: answered with a 404
const YEAR = 365 * 86_400;

export function siteHandlers(): RequestHandler[] | null {
  const dir = siteDir();
  if (!dir) return null;

  const files = express.static(dir, {
    index: ['index.html'],
    extensions: ['html'], // the website's pages at clean addresses: /privacy-policy is privacy-policy.html
    fallthrough: true,
    setHeaders(res, file) {
      const name = path.basename(file);
      // the pages and the service worker must always be fetched fresh; the files with a fingerprint in their name never change
      // the console's page is never kept at all: the browser's Back button would otherwise show a stored copy that points at script files a newer build has replaced, and the screen stays white until a reload
      if (name === 'index.html' && path.basename(path.dirname(file)) === 'admin') res.setHeader('Cache-Control', 'no-store');
      else if (name === 'index.html' || name === 'sw.js' || name === 'metadata.json') res.setHeader('Cache-Control', 'no-cache');
      else if (/[\\/](_expo[\\/]static|assets)[\\/]/.test(file)) res.setHeader('Cache-Control', `public, max-age=${YEAR}, immutable`);
    },
  });

  // an old address with .html (links shared before, older app builds) moves for good to the clean one: /index.html to /
  const cleanAddress = (req: Request, res: Response, next: NextFunction) => {
    const m = /^\/([^/]+)\.html$/.exec(req.path);
    if (!m || (req.method !== 'GET' && req.method !== 'HEAD') || !existsSync(path.join(dir, `${m[1]}.html`))) return next();
    const q = req.originalUrl.indexOf('?');
    res.redirect(301, (m[1] === 'index' ? '/' : `/${m[1]}`) + (q >= 0 ? req.originalUrl.slice(q) : ''));
  };

  const serveFiles = (req: Request, res: Response, next: NextFunction) => (API_PATHS.test(req.path) || APP_PATH.test(req.path) ? next() : files(req, res, next));

  // an address that is a screen of the console rather than a file: send the page, and the console finds its screen
  const pages = (req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || API_PATHS.test(req.path) || path.extname(req.path) || !req.accepts('html')) return next();
    // the landing page is plain files: any other address (including /app) is left to answer 404
    if (!ADMIN_PATH.test(req.path)) return next();
    res.set('Cache-Control', 'no-store').sendFile(path.join(dir, 'admin', 'index.html'));
  };

  return [cleanAddress, serveFiles, pages];
}
