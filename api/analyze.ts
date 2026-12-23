// Vercel's entry for POST /api/analyze; the handler in server/ is a plain web Request in, Response out.
import { analyze } from '../server/handlers/analyze.js';

export const POST = (request: Request) => analyze(request);
