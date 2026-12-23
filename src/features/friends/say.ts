import { toast } from '$ui/toast.svelte';
import { refreshFriends } from '$data/friends.svelte';
import type { SocialError, SocialResult } from '$data/actions';
import * as t from '$words';

/** Why something about friends did not happen, in one line; nothing when it did. */
export function say(e: SocialError | null) {
  if (e) toast(e === 'offline' ? t.social.actionOffline : e === 'auth' ? t.social.actionAuth : e === 'bad_request' ? t.social.gone : t.social.actionFailed);
}
/** Asks, accepts, withdraws or removes; says how it went and reads the list again. Asking twice changes nothing. */
export async function act(asked: Promise<SocialResult<void>>, done?: string) {
  const r = await asked;
  if (!r.ok) return say(r.error);
  if (done) toast(done);
  await refreshFriends();
}
