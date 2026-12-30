import type { StagedCacheSteps } from 'staged-cache';

export const CONTENT: string;
export const FOLDER_FILES: Record<string, string>;
export function barrier(parties: number): (release: () => void) => void;
export function sha(text: string): string;
export function fileSteps(counter: { builds: number }, gate?: (release: () => void) => void): StagedCacheSteps;
export function folderSteps(counter: { builds: number }, gate?: (release: () => void) => void): StagedCacheSteps;
