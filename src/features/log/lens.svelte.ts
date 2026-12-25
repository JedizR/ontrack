// The phone's camera: opening it, its lenses, light and zoom, reading barcodes as they pass, and taking the frame.
import { barcodeDetector, cameraProblem, ultraWide, type Detector } from '$data/lens';
import { productCode } from '$data/barcode';
import { isIOS } from '$data/platform';
import { haptic } from '$ui/haptics';
import { glimpse } from '$ui/snap';

type Caps = MediaTrackCapabilities & { torch?: boolean | boolean[]; zoom?: { min: number; max: number } };
type Sets = MediaTrackSettings & { torch?: boolean; zoom?: number };
const ask = (track: MediaStreamTrack, set: { zoom?: number; torch?: boolean }) => track.applyConstraints({ advanced: [set as MediaTrackConstraintSet] });
/** The light: listed, or an iPhone's back camera, which turns it on without always listing it (the first tap checks) */
function lightOf(track: MediaStreamTrack): false | null {
  const c = (track.getCapabilities?.() as Caps | undefined)?.torch;
  const listed = c === true || (Array.isArray(c) && c.includes(true));
  return listed || (c === undefined && isIOS() && track.getSettings?.().facingMode !== 'user') ? false : null;
}

/** what the camera saw last, very small: it opens on that, out of focus, and never on black. It stays on this phone. */
const memory = $state({ seen: glimpse() });

export class Lens {
  problem = $state<'denied' | 'none' | 'busy' | 'reader' | null>(null);
  live = $state(false);
  /** the picture is there */
  shown = $state(false);
  /** its first moments are drawn by hand, on this */
  screen = $state<HTMLCanvasElement | null>(null);
  drawn = $state(false);
  /** null: this camera has no light */
  torch = $state<boolean | null>(null);
  /** looking for a barcode has taken a while */
  slow = $state(false);
  macroId = $state<string | null>(null);
  macro = $state(false);
  zoom = $state(1);
  native = $state<{ min: number; max: number } | null>(null);
  min = $derived(this.native ? Math.max(1, this.native.min) : 1);
  max = $derived(this.native ? Math.min(this.native.max, 6) : 3); // a scaled frame past 3x has fewer pixels than the photo needs
  video: HTMLVideoElement | null = null;
  #stream: MediaStream | null = null;
  #run = 0; // a late answer from an earlier start is dropped

  constructor(private oncode: ((code: string) => void) | null, private photos: boolean) {}

  get seen() { return memory.seen; }

  stop() {
    this.#run++;
    if (this.shown && this.video && this.video.readyState >= 2) {
      const c = Object.assign(document.createElement('canvas'), { width: 27, height: 36 });
      c.getContext('2d')?.drawImage(this.video, 0, 0, 27, 36);
      glimpse(memory.seen = c.toDataURL('image/jpeg', 0.7));
    }
    this.#stream?.getTracks().forEach((t) => t.stop());
    this.#stream = null;
    this.live = this.shown = false;
  }
  get #track() { return this.#stream?.getVideoTracks()[0]; }

  async start(): Promise<void> {
    this.stop();
    const me = this.#run;
    this.problem = null;
    this.slow = false;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return void (this.problem = 'none');
    const reader = barcodeDetector().catch(() => null);
    const main = () => { this.macro = false; this.macroId = ''; this.zoom = 1; return this.start(); };
    let s: MediaStream;
    try {
      // 4:3 is the camera's whole field; a large frame, so a zoomed shot still has the pixels the photo needs
      const lens = this.macro && this.macroId ? { deviceId: { exact: this.macroId } } : { facingMode: { ideal: 'environment' } };
      s = await navigator.mediaDevices.getUserMedia({ video: { ...lens, width: { ideal: 1920 }, height: { ideal: 1440 }, aspectRatio: { ideal: 4 / 3 } }, audio: false });
    } catch (e) {
      if (me === this.#run && this.macro) return main();
      if (me === this.#run) this.problem = cameraProblem(e);
      return;
    }
    if (me !== this.#run) return void s.getTracks().forEach((t) => t.stop());
    this.#stream = s;
    const track = this.#track!;
    if (this.macro && track.getSettings?.().facingMode === 'user') return main();
    this.torch = lightOf(track);
    const z = (track.getCapabilities?.() as Caps | undefined)?.zoom;
    this.native = z && z.max > 1 ? { min: z.min, max: z.max } : null;
    // asked only when it is not there already: any change makes an iPhone set its camera up again
    if (this.native && (track.getSettings() as Sets).zoom !== this.zoom) this.#zoomTo(this.zoom);
    // lenses have names only once the camera is allowed: an iPhone's ultra-wide is the one that focuses close
    if (this.photos && this.macroId === null) void Promise.resolve().then(() => navigator.mediaDevices.enumerateDevices()).then((all) => {
      const wide = ultraWide(all);
      if (wide && wide !== track.getSettings?.().deviceId) this.macroId = wide;
    }, () => undefined);
    const v = this.video;
    if (v) {
      if (this.torch === null) v.addEventListener('playing', () => { if (me === this.#run && this.torch === null) this.torch = lightOf(track); }, { once: true });
      v.srcObject = s;
      void v.play().catch(() => undefined); // not awaited: a stalled play must not hold the reader
      void this.#show(v, me);
    }
    const detector = await reader;
    if (me !== this.#run) return;
    if (!detector && !this.photos) { this.stop(); return void (this.problem = 'reader'); }
    this.live = true;
    if (detector && this.oncode) void this.#watch(detector, me);
  }

  /** An iPhone's camera starts lying down and turns upright with its first frame, and iOS then shows the picture small, in the
      middle, for up to half a second. So its first second is drawn frame by frame on a canvas over it, at the right size. */
  async #show(v: HTMLVideoElement, me: number) {
    if (v.readyState < 2) await new Promise((r) => { v.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 3000); });
    if (me !== this.#run) return;
    this.shown = true;
    const c = this.screen, pen = c?.getContext('2d');
    if (!isIOS() || !c || !pen) return;
    const scale = Math.min(2, devicePixelRatio), until = performance.now() + 1100;
    c.width = c.clientWidth * scale;
    c.height = c.clientHeight * scale;
    this.drawn = true;
    const draw = () => {
      if (me !== this.#run || performance.now() > until) return void (this.drawn = false);
      const k = Math.max(c.width / v.videoWidth, c.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k;
      if (w) pen.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
      requestAnimationFrame(draw);
    };
    draw();
  }

  async #watch(d: Detector, me: number) {
    const since = Date.now();
    while (me === this.#run) {
      const v = this.video;
      if (v && v.readyState >= 2) {
        const found = await d.detect(v).catch(() => []);
        if (me !== this.#run) return;
        for (const b of found) {
          const code = productCode(b.rawValue, b.format);
          if (!code) continue;
          this.stop();
          haptic();
          return this.oncode!(code);
        }
      }
      this.slow = Date.now() - since > 8000;
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  async light() {
    const track = this.#track;
    if (!track || this.torch === null) return;
    const on = !this.torch;
    haptic();
    await ask(track, { torch: on }).catch(() => undefined);
    // a light that did not come on: the button goes, rather than doing nothing again
    const got = (track.getSettings() as Sets).torch;
    this.torch = got === undefined || got === on ? on : on ? null : false;
  }
  setZoom(z: number) {
    this.zoom = Math.round(Math.min(this.max, Math.max(this.min, z)) * 10) / 10;
    if (this.native) this.#zoomTo(this.zoom);
  }
  /** a camera that lists a zoom but does not move to it gets the scaled picture instead */
  #zoomTo(want: number) {
    const track = this.#track, me = this.#run, scaled = () => { if (me === this.#run) this.native = null; };
    if (track) void ask(track, { zoom: want }).then(() => {
      const got = (track.getSettings() as Sets).zoom;
      if (want === this.zoom && (got === undefined || Math.abs(got - want) > 0.05)) scaled();
    }, scaled);
  }
  /** the close-focusing lens, framed at 2x to match the main one, or back */
  toggleMacro() {
    haptic();
    this.macro = !this.macro;
    this.zoom = this.macro ? 2 : 1;
    void this.start();
  }

  /** What the viewfinder shows and no more, as a JPEG. The camera stops: the picture is taken from here. */
  async snap(): Promise<Blob | null> {
    const v = this.video, me = this.#run;
    if (!v) return null;
    if (v.readyState < 2) await new Promise((r) => { v.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 1500); });
    if (v.readyState < 2 || me !== this.#run) return null;
    const vw = v.videoWidth, vh = v.videoHeight, box = v.clientWidth / v.clientHeight || vw / vh, scale = this.native ? 1 : this.zoom;
    const [sw, sh] = (vw / vh > box ? [vh * box, vh] : [vw, vw / box]).map((n) => Math.round(n / scale));
    const c = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
    c.getContext('2d')?.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, sw, sh);
    const frame = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9));
    if (!frame || me !== this.#run) return null; // a barcode read while it encoded wins
    haptic();
    this.stop();
    return frame;
  }
}
