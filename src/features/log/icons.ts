// How a meal was logged, as the icon on its row when it has no photo.
import Camera from '@lucide/svelte/icons/camera';
import Text from '@lucide/svelte/icons/text';
import Search from '@lucide/svelte/icons/search';
import Hash from '@lucide/svelte/icons/hash';
import Bookmark from '@lucide/svelte/icons/bookmark';
import ScanBarcode from '@lucide/svelte/icons/scan-barcode';
import type { Component } from 'svelte';
import Shaker from '$ui/ShakerIcon.svelte';
import type { Meal } from '$core/records';

export const ICON: Record<Meal['method'], Component<{ size?: number; strokeWidth?: number }>> = { photo: Camera, text: Text, search: Search, quick: Hash, saved: Bookmark, supplement: Shaker, barcode: ScanBarcode };
