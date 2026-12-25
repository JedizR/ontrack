// Friends' photos are fetched while the place is open and held only as object URLs in memory, never stored on the phone.
// Your own come from the phone.
import { mealThumb, sharedPhoto } from '$data/actions';

const urls = new Map<string, Promise<string | null>>();

/** `path`: a storage path from the server. `local`: your own meal's id or photo's name. */
export function photoUrl({ path, local }: { path?: string | null; local?: string | null }): Promise<string | null> {
  const key = local ? `local:${local}` : path;
  if (!key) return Promise.resolve(null);
  let url = urls.get(key);
  if (!url) {
    const blob = local ? mealThumb(local) : sharedPhoto(path!).then((r) => (r.ok ? r.value : null));
    url = blob.then((b) => (b ? URL.createObjectURL(b) : null), () => null);
    // a photo still uploading is asked for again next time
    void url.then((u) => { if (!u && urls.get(key) === url) urls.delete(key); });
    urls.set(key, url);
  }
  return url;
}

/** The place closed: let every photo go. */
export function forgetPhotos() {
  for (const url of urls.values()) void url.then((u) => { if (u) URL.revokeObjectURL(u); });
  urls.clear();
}
