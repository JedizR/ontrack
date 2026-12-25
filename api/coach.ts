// Vercel's entry for POST /api/coach; the handler in server/ is a plain web Request in, Response out.
import { coach } from '../server/handlers/coach.js';

export const POST = (request: Request) => coach(request);
