/**
 * Shared helpers for the BioSight Species Academy.
 *
 * Lessons are generated once by BioBot, stored in the global
 * `species_lessons` table, and reused by every explorer who scans the same
 * species. Progress and the "Species Expert" badge live in per-user tables.
 */

export const SPECIES_PASS_SCORE = 2;
export const SPECIES_QUIZ_LENGTH = 3;

export function cleanSpeciesValue(value, maxLength = 180) {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/\s+/g, ' ').trim();
  if (!text || text.toLowerCase() === 'n/a' || text.toLowerCase() === 'null') {
    return '';
  }
  return text.slice(0, maxLength);
}

export function buildSpeciesKey({ scientificName, commonName } = {}) {
  const raw =
    cleanSpeciesValue(scientificName) || cleanSpeciesValue(commonName);
  if (!raw) return '';

  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

export function getSpeciesMetadata(source = {}) {
  const commonName =
    cleanSpeciesValue(source.commonName) ||
    cleanSpeciesValue(source.common_name) ||
    'Unknown species';
  const scientificName =
    cleanSpeciesValue(source.scientificName) ||
    cleanSpeciesValue(source.scientific_name);
  const localName =
    cleanSpeciesValue(source.localName) ||
    cleanSpeciesValue(source.local_name);
  const conservationStatus =
    cleanSpeciesValue(source.conservationStatus) ||
    cleanSpeciesValue(source.conservation_status) ||
    'Not Evaluated';
  const dangerLevel =
    cleanSpeciesValue(source.dangerLevel) ||
    cleanSpeciesValue(source.danger_level) ||
    'Unknown';

  return {
    common_name: commonName,
    scientific_name: scientificName,
    local_name: localName,
    conservation_status: conservationStatus,
    danger_level: dangerLevel,
    species_key: buildSpeciesKey({ scientificName, commonName }),
  };
}

export function buildSpeciesLessonHref(source = {}) {
  const metadata = getSpeciesMetadata(source);
  const params = new URLSearchParams();

  if (metadata.common_name && metadata.common_name !== 'Unknown species') {
    params.set('common', metadata.common_name);
  }
  if (metadata.scientific_name) params.set('scientific', metadata.scientific_name);
  if (metadata.local_name) params.set('local', metadata.local_name);
  if (metadata.conservation_status) params.set('status', metadata.conservation_status);
  if (metadata.danger_level) params.set('danger', metadata.danger_level);

  const query = params.toString();
  return query ? `/species?${query}` : '/species';
}

function getApiBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return 'https://biosight-psi-beryl.vercel.app';
}

async function requestGeneratedLesson(metadata) {
  const endpoint = `${getApiBaseUrl()}/api/species-lesson`;
  const payload = {
    commonName: metadata.common_name,
    scientificName: metadata.scientific_name,
    localName: metadata.local_name,
    conservationStatus: metadata.conservation_status,
    dangerLevel: metadata.danger_level,
    speciesKey: metadata.species_key,
  };

  let result;

  try {
    const { Capacitor, CapacitorHttp } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const response = await CapacitorHttp.post({
        url: endpoint,
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });

      if (response.status < 200 || response.status >= 300) {
        throw new Error(
          response.data?.error || `Native HTTP Error ${response.status}`
        );
      }

      result =
        typeof response.data === 'string'
          ? JSON.parse(response.data)
          : response.data;
    }
  } catch (nativeError) {
    // If Capacitor is unavailable (web), fall through to fetch. If the native
    // request itself failed, the fetch fallback below still gives it a chance.
    if (
      nativeError?.message &&
      !/Cannot find module|Capacitor|native/i.test(nativeError.message)
    ) {
      console.warn('Native lesson request failed, falling back:', nativeError);
    }
  }

  if (!result) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('The lesson service returned an unexpected response.');
    }

    result = await response.json();
    if (!response.ok) {
      throw new Error(result?.error || 'Could not generate the species lesson.');
    }
  }

  if (!result?.lesson) {
    throw new Error('BioBot returned an incomplete lesson. Please try again.');
  }

  return result.lesson;
}

/**
 * Loads a cached species lesson or generates and caches a new one.
 * Returns the row shape used by `species_lessons`.
 */
export async function getOrCreateSpeciesLesson(supabase, source = {}) {
  const metadata = getSpeciesMetadata(source);
  if (!metadata.species_key) {
    throw new Error('This sighting does not have enough species information.');
  }

  // 1. Fast path: the lesson already exists globally.
  const { data: cachedLesson, error: cacheReadError } = await supabase
    .from('species_lessons')
    .select('*')
    .eq('species_key', metadata.species_key)
    .maybeSingle();

  if (cachedLesson) return cachedLesson;

  if (cacheReadError && cacheReadError.code !== 'PGRST116') {
    // A missing table should not block the learner. The SQL migration creates
    // it; generation can still succeed before the migration is applied.
    console.warn('Species lesson cache read failed:', cacheReadError.message);
  }

  // 2. Generate once through the deployed Gemini endpoint.
  const generated = await requestGeneratedLesson(metadata);

  // The API checks the global cache too, so it may return an existing row.
  if (generated?.id) return generated;

  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;

  // 3. Persist the generated course globally so other students get it free.
  if (user) {
    const row = {
      species_key: metadata.species_key,
      common_name: metadata.common_name,
      scientific_name: metadata.scientific_name || null,
      local_name: metadata.local_name || null,
      conservation_status: metadata.conservation_status || null,
      danger_level: metadata.danger_level || null,
      lesson_title: generated.lesson_title,
      subtitle: generated.subtitle || null,
      overview: generated.overview || null,
      reading_minutes: generated.reading_minutes || 8,
      sections: generated.sections || [],
      how_to_help: generated.how_to_help || [],
      quiz: generated.quiz || [],
      model: 'gemini-3.5-flash-lite',
    };

    const { data: insertedLesson, error: insertError } = await supabase
      .from('species_lessons')
      .insert(row)
      .select('*')
      .single();

    if (insertedLesson) return insertedLesson;

    if (insertError?.code === '23505') {
      const { data: existingLesson } = await supabase
        .from('species_lessons')
        .select('*')
        .eq('species_key', metadata.species_key)
        .maybeSingle();
      if (existingLesson) return existingLesson;
    }

    if (insertError) {
      console.warn('Species lesson cache write failed:', insertError.message);
    }
  }

  // The lesson is still usable even if persistence is temporarily unavailable.
  return { id: null, ...metadata, ...generated };
}

export function normalizeStoredQuiz(lesson) {
  if (!lesson) return [];
  if (Array.isArray(lesson.quiz)) return lesson.quiz;
  if (Array.isArray(lesson.quiz?.items)) return lesson.quiz.items;
  return [];
}

export function scoreSpeciesQuiz(quiz, answers) {
  if (!Array.isArray(quiz)) return { score: 0, total: 0, passed: false };

  const score = quiz.reduce((total, question, index) => {
    const answer = answers?.[index];
    return total + (answer === question.correct_answer ? 1 : 0);
  }, 0);

  const total = quiz.length;
  const needed = Math.min(SPECIES_PASS_SCORE, total);
  return { score, total, passed: total > 0 && score >= needed };
}
