// Vercel's entry for GET /api/cron/keepalive; the handler in server/ is a plain web Request in, Response out.
export { keepalive as GET } from '../../server/handlers/keepalive.js';
