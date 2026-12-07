import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  buildSpeciesKey,
  cleanSpeciesValue,
  SPECIES_QUIZ_LENGTH,
} from '../../../utils/speciesLesson';

export const maxDuration = 60;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

function cleanText(value, maxLength = 4000) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

function cleanStringList(value, maxItems = 6, maxLength = 400) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeSections(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((section) => ({
      heading: cleanText(section?.heading, 140),
      body: cleanText(section?.body, 4200),
      bullets: cleanStringList(section?.bullets, 5, 260),
    }))
    .filter((section) => section.heading && (section.body || section.bullets.length))
    .slice(0, 8);
}

function normalizeQuiz(value) {
  const items = Array.isArray(value) ? value : [];

  return items
    .map((item) => {
      const options = cleanStringList(item?.options, 4, 220);
      if (options.length !== 4) return null;

      const rawCorrect = cleanText(item?.correct_answer, 220);
      const correctAnswer =
        options.find((option) => option === rawCorrect) ||
        options.find(
          (option) => option.toLowerCase() === rawCorrect.toLowerCase()
        );

      if (!correctAnswer) return null;

      return {
        question: cleanText(item?.question, 500),
        options,
        correct_answer: correctAnswer,
        explanation: cleanText(item?.explanation, 600),
      };
    })
    .filter((item) => item && item.question)
    .slice(0, SPECIES_QUIZ_LENGTH);
}

/**
 * Normalize and validate BioBot's response so malformed model output never
 * reaches the lesson UI.
 */
function normalizeLesson(payload) {
  const sections = normalizeSections(payload?.sections);
  const howToHelp = cleanStringList(payload?.how_to_help, 6, 320);
  const quiz = normalizeQuiz(payload?.quiz);

  if (sections.length < 4) {
    throw new Error('BioBot did not return enough lesson sections.');
  }
  if (howToHelp.length < 3) {
    throw new Error('BioBot did not return the required How You Can Help tips.');
  }
  if (quiz.length !== SPECIES_QUIZ_LENGTH) {
    throw new Error('BioBot did not return the required 3-question quiz.');
  }

  const readingMinutes = Number(payload?.reading_minutes);
  return {
    lesson_title: cleanText(payload?.lesson_title, 180) || 'A BioSight Field Course',
    subtitle: cleanText(payload?.subtitle, 260),
    overview: cleanText(payload?.overview, 1400),
    reading_minutes: Number.isFinite(readingMinutes)
      ? Math.min(15, Math.max(5, Math.round(readingMinutes)))
      : 8,
    sections,
    how_to_help: howToHelp,
    quiz,
  };
}

async function readCachedLesson(speciesKey) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || !speciesKey) return null;

  try {
    const response = await fetch(
      `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/species_lessons?species_key=eq.${encodeURIComponent(
        speciesKey
      )}&select=*&limit=1`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
        cache: 'no-store',
      }
    );

    if (!response.ok) return null;
    const rows = await response.json();
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.warn('Species lesson cache lookup failed:', error.message);
    return null;
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const commonName = cleanSpeciesValue(body?.commonName);
    const scientificName = cleanSpeciesValue(body?.scientificName);
    const localName = cleanSpeciesValue(body?.localName);
    const conservationStatus = cleanSpeciesValue(body?.conservationStatus) || 'Not Evaluated';
    const dangerLevel = cleanSpeciesValue(body?.dangerLevel) || 'Unknown';
    const speciesKey =
      cleanSpeciesValue(body?.speciesKey) ||
      buildSpeciesKey({ scientificName, commonName });

    if (!commonName && !scientificName) {
      return NextResponse.json(
        { error: 'A species name is required to build a lesson.' },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!speciesKey) {
      return NextResponse.json(
        { error: 'Invalid species information.' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Always check the global cache before spending a Gemini call. This also
    // protects the app if a client's local cache check races another request.
    const cachedLesson = await readCachedLesson(speciesKey);
    if (cachedLesson) {
      return NextResponse.json(
        { lesson: cachedLesson, cached: true },
        { headers: corsHeaders }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'The BioBot lesson service is missing its API key.' },
        { status: 500, headers: corsHeaders }
      );
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash-lite',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.65,
        maxOutputTokens: 4096,
      },
    });

    const prompt = `You are BioBot, BioSight's expert wildlife and conservation educator for Mindoro, Philippines, partnered with the Mindoro Biodiversity Conservation Foundation Inc. (MBCFI).

Create a detailed, engaging micro-course for this species:
- Common name: ${commonName || 'Unknown'}
- Scientific name: ${scientificName || 'Unknown'}
- Local name: ${localName || 'None provided'}
- Conservation status: ${conservationStatus}
- Danger level: ${dangerLevel}

This course is for Filipino students using the BioSight app. They just scanned this species. Make the lesson feel like a guided field adventure, not a textbook chapter.

COURSE DESIGN RULES:
1. Write 5 or 6 sections. Each section must have a short heading, a body of 2-3 short paragraphs (2-3 sentences each), and optional "bullets" (2-4 practical details).
2. Use friendly, vivid, conversational language. Avoid academic jargon. Explain any scientific term immediately.
3. Keep momentum: use a story, a surprising field observation, or a "pause and wonder" moment in the ecology section. Do not repeat the same fact.
4. Include accurate natural history: identity, habitat, diet, behavior, role in the ecosystem, threats, and conservation. Use Mindoro/Philippine context whenever relevant.
5. Never invent statistics, local names, or exact population numbers. If a detail is uncertain, say "researchers believe" or "recorded in some areas."
6. End with a section heading exactly "How You Can Help" in the how_to_help field. Give 4-6 concrete, realistic conservation actions a student can take. Make them specific to this species and Mindoro (for example: protecting riparian forest, avoiding wildlife trade, responsible photography, supporting local conservation groups, reducing pesticide runoff). Do not use vague advice like "save the earth."
7. Create exactly 3 multiple-choice quiz questions that check understanding of the lesson, not trivia. Each question must have exactly 4 options and one exact correct answer. Include a short explanation for each.
8. The quiz pass mark is 2 out of 3, so questions should be fair but meaningful.
9. Do not use markdown code fences, HTML, or text outside the JSON.

Return ONLY valid JSON with this exact shape:
{
  "lesson_title": "A memorable course title, e.g. Inside the World of the Tamaraw",
  "subtitle": "One sentence hook for the course",
  "reading_minutes": 8,
  "overview": "2-3 sentences introducing the species and why the learner should care.",
  "sections": [
    {
      "heading": "Meet the Tamaraw",
      "body": "Paragraph one.\\n\\nParagraph two.",
      "bullets": ["A concrete detail", "Another concrete detail"]
    }
  ],
  "how_to_help": [
    "A specific action a student can take in Mindoro.",
    "A second action.",
    "A third action."
  ],
  "quiz": [
    {
      "question": "A question about the lesson?",
      "options": ["A", "B", "C", "D"],
      "correct_answer": "The exact correct option text",
      "explanation": "Why that answer is correct."
    }
  ]
}`;

    let result;
    let retries = 2;

    while (retries > 0) {
      try {
        result = await model.generateContent(prompt);
        break;
      } catch (aiError) {
        if (aiError.status === 503 && retries > 1) {
          retries -= 1;
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } else {
          throw aiError;
        }
      }
    }

    const text = result.response
      .text()
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const lesson = normalizeLesson(JSON.parse(text));

    return NextResponse.json({ lesson, cached: false }, { headers: corsHeaders });
  } catch (error) {
    console.error('Species lesson generation error:', error);
    return NextResponse.json(
      {
        error:
          error.message?.includes('BioBot') ||
          error.message?.includes('lesson') ||
          error.message?.includes('quiz')
            ? 'BioBot could not finish this field course. Please try again.'
            : 'The lesson service is busy right now. Please try again in a moment.',
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
