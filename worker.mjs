import html from './index.html';

const headers = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Cloudflare-CDN-Cache-Control': 'no-store',
  'Pragma': 'no-cache',
  'Expires': 'Thu, 01 Jan 1970 00:00:00 GMT',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow, noarchive'
};

export default {
  fetch(request) {
    const {pathname, search} = new URL(request.url);
    if (pathname !== '/' || search) return new Response(null, {status:404, headers});
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response(null, {status:405, headers:{...headers, Allow:'GET, HEAD'}});
    return new Response(request.method === 'GET' ? html : null, {headers});
  }
};
