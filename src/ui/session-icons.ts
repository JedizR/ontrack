// A drawing for each kind of session, the same wherever one is shown.
import type { Component } from 'svelte';
import Dumbbell from '@lucide/svelte/icons/dumbbell';
import Flower from '@lucide/svelte/icons/flower-2';
import Footprints from '@lucide/svelte/icons/footprints';
import HeartPulse from '@lucide/svelte/icons/heart-pulse';
import Repeat from '@lucide/svelte/icons/repeat';
import Volleyball from '@lucide/svelte/icons/volleyball';
import type { SessionType } from '$core/engine';

export const SESSION_ICONS: Record<SessionType, Component<{ size?: number; strokeWidth?: number }>> = { strength: Dumbbell, circuit: Repeat, cardio: HeartPulse, sport: Volleyball, mobility: Flower, walk: Footprints };
