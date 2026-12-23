// Vercel's entry for POST /api/billing; the handler in server/ is a plain web Request in, Response out.
import { billing } from '../server/handlers/billing.js';

export const POST = (request: Request) => billing(request);
