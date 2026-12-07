/**
 * Offline library for BioBot species field courses.
 *
 * A downloaded course contains the full lesson JSON (sections, help tips and
 * quiz), so the /downloads reader never needs Supabase or the AI endpoint.
 * Everything is stored in the same IndexedDB database as the scan vault.
 */

import { get, set, del, keys } from 'idb-keyval';
import {
  cleanSpeciesValue,
  getSpeciesMetadata,
  normalizeStoredQuiz,
} from './speciesLesson';

const LESSON_PREFIX = 'lesson_';

function isBrowser() {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

function resolveSpeciesKey(source = {}) {
  const explicit = cleanSpeciesValue(
    source.species_key || source.speciesKey,
    140
  );
  if (explicit) return explicit;

  return getSpeciesMetadata(source).species_key;
}

function resolveStorageKey(source = {}) {
  if (!source) return '';

  if (typeof source === 'string') {
    return source.startsWith(LESSON_PREFIX)
      ? source
      : `${LESSON_PREFIX}${source}`;
  }

  if (source.storage_key) return source.storage_key;

  const speciesKey = resolveSpeciesKey(source);
  if (speciesKey) return `${LESSON_PREFIX}${speciesKey}`;

  const lessonId = source.lesson_id || source.id;
  return lessonId ? `${LESSON_PREFIX}id-${lessonId}` : '';
}

export function buildOfflineLesson(source = {}, lesson = {}, options = {}) {
  const metadata = getSpeciesMetadata({
    ...source,
    commonName:
      source.commonName || source.common_name || lesson.common_name,
    scientificName:
      source.scientificName || source.scientific_name || lesson.scientific_name,
    localName: source.localName || source.local_name || lesson.local_name,
    conservationStatus:
      source.conservationStatus ||
      source.conservation_status ||
      lesson.conservation_status,
    dangerLevel:
      source.dangerLevel || source.danger_level || lesson.danger_level,
  });

  const speciesKey =
    resolveSpeciesKey(source) || resolveSpeciesKey(lesson) || '';

  return {
    storage_key: resolveStorageKey({ ...lesson, ...source }),
    species_key: speciesKey,
    lesson_id: lesson.id ?? source.lesson_id ?? source.id ?? null,
    common_name:
      cleanSpeciesValue(lesson.common_name) || metadata.common_name,
    scientific_name:
      cleanSpeciesValue(lesson.scientific_name) || metadata.scientific_name,
    local_name: cleanSpeciesValue(lesson.local_name) || metadata.local_name,
    conservation_status:
      cleanSpeciesValue(lesson.conservation_status) ||
      metadata.conservation_status,
    danger_level:
      cleanSpeciesValue(lesson.danger_level) || metadata.danger_level,
    lesson_title:
      cleanSpeciesValue(lesson.lesson_title) ||
      `A field course about ${metadata.common_name}`,
    subtitle: cleanSpeciesValue(lesson.subtitle),
    overview: cleanSpeciesValue(lesson.overview, 2000),
    reading_minutes: Number(lesson.reading_minutes) || 8,
    sections: Array.isArray(lesson.sections) ? lesson.sections : [],
    how_to_help: Array.isArray(lesson.how_to_help) ? lesson.how_to_help : [],
    quiz: normalizeStoredQuiz(lesson),
    model: cleanSpeciesValue(lesson.model) || 'gemini-3.5-flash-lite',
    downloaded_at: Date.now(),
    source: options.source || 'scanner',
    progress: null,
  };
}

/** Saves (or refreshes) a full species lesson for offline reading. */
export async function saveDownloadedLesson(source, lesson, options = {}) {
  if (!isBrowser()) return null;

  const record = buildOfflineLesson(source, lesson, options);
  if (!record.storage_key || !record.species_key) {
    throw new Error('This course does not have enough species information.');
  }

  const previous = await get(record.storage_key);
  if (previous?.progress) record.progress = previous.progress;
  if (previous?.downloaded_at) record.first_downloaded_at = previous.downloaded_at;
  record.first_downloaded_at = record.first_downloaded_at || record.downloaded_at;

  await set(record.storage_key, record);
  return record;
}

/** Returns one downloaded lesson, or null when it is not saved. */
export async function getDownloadedLesson(source) {
  if (!isBrowser()) return null;

  const storageKey = resolveStorageKey(source);
  if (!storageKey) return null;

  return (await get(storageKey)) || null;
}

/** Lists every downloaded lesson, newest first. */
export async function getDownloadedLessons() {
  if (!isBrowser()) return [];

  const allKeys = await keys();
  const lessonKeys = allKeys.filter((key) =>
    String(key).startsWith(LESSON_PREFIX)
  );

  const items = await Promise.all(lessonKeys.map((key) => get(key)));
  return items
    .filter(Boolean)
    .sort((a, b) => (b.downloaded_at || 0) - (a.downloaded_at || 0));
}

/** True when this species already has an offline copy. */
export async function isLessonDownloaded(source) {
  const record = await getDownloadedLesson(source);
  return Boolean(record);
}

/** Removes the offline copy for a species. */
export async function removeDownloadedLesson(source) {
  if (!isBrowser()) return;

  const storageKey = resolveStorageKey(source);
  if (storageKey) await del(storageKey);
}

/**
 * Keeps a locally scored quiz attempt in the downloaded record. This is what
 * lets an explorer finish a course while completely offline.
 */
export async function saveOfflineQuizResult(source, progress = {}) {
  if (!isBrowser()) return null;

  const storageKey = resolveStorageKey(source);
  if (!storageKey) return null;

  const existing = await get(storageKey);
  if (!existing) return null;

  const previousProgress = existing.progress || {};
  const bestScore = Math.max(
    Number(previousProgress.best_score) || 0,
    Number(progress.best_score) || 0
  );

  const updated = {
    ...existing,
    progress: {
      ...previousProgress,
      ...progress,
      best_score: bestScore,
      passed: Boolean(previousProgress.passed || progress.passed),
      attempts:
        Number(progress.attempts) ||
        (Number(previousProgress.attempts) || 0) + 1,
    },
    last_opened_at: Date.now(),
  };

  await set(storageKey, updated);
  return updated;
}

/** Tracks the last time a module was opened from the offline library. */
export async function markOfflineLessonOpened(source) {
  if (!isBrowser()) return null;

  const storageKey = resolveStorageKey(source);
  if (!storageKey) return null;

  const existing = await get(storageKey);
  if (!existing) return null;

  const updated = { ...existing, last_opened_at: Date.now() };
  await set(storageKey, updated);
  return updated;
}
