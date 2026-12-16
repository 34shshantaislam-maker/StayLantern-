// Performance middleware without new dependencies: gzip compression via
// node:zlib, cache headers for public catalog reads, no-store for private
// API responses, and ETag revalidation for catalog payloads.
import { gzip } from 'node:zlib';
import crypto from 'node:crypto';

const COMPRESSIBLE = /^(application\/json|application\/xml|text\/)/;
const PUBLIC_CACHE_PATHS = [
  /^\/api\/catalog$/, /^\/api\/cities(\/.*)?$/, /^\/api\/hotels(\/.*)?$/,
  /^\/api\/rooms$/, /^\/api\/offers$/, /^\/api\/guides(\/.*)?$/,
  /^\/api\/amenities$/, /^\/api\/stats$/, /^\/api\/search$/,
];

// Public catalog data may be cached briefly (admin edits appear within a
// minute, stale-while-revalidate keeps it fast); anything account, booking,
// payment or admin related is never stored by shared caches.
export function cacheHeaders(req, res, next) {
  if (req.method === 'GET' && PUBLIC_CACHE_PATHS.some((re) => re.test(req.path))) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  } else if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  return next();
}

export function compression(req, res, next) {
  const origSend = res.send.bind(res);
  res.send = (body) => {
    const type = String(res.getHeader('content-type') || '');
    const isCatalog = PUBLIC_CACHE_PATHS.some((re) => re.test(req.path));
    let payload = body;
    if (typeof payload === 'object' && payload !== null && !Buffer.isBuffer(payload)) {
      payload = JSON.stringify(payload);
    }
    if (typeof payload === 'string' && isCatalog && req.method === 'GET'
      && res.statusCode === 200) {
      const etag = `"${crypto.createHash('sha1').update(payload).digest('hex')}"`;
      res.setHeader('ETag', etag);
      if (req.headers['if-none-match'] === etag) {
        res.statusCode = 304;
        res.removeHeader('content-type');
        return origSend('');
      }
    }
    const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const size = typeof payload === 'string' ? Buffer.byteLength(payload)
      : Buffer.isBuffer(payload) ? payload.length : 0;
    if (!acceptsGzip || size < 1024 || !COMPRESSIBLE.test(type)
      || res.getHeader('content-encoding') || res.statusCode === 204
      || res.statusCode === 304) {
      return origSend(body);
    }
    return gzip(payload, (err, compressed) => {
      if (err) return origSend(body);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.removeHeader('content-length');
      return origSend(compressed);
    });
  };
  return next();
}
