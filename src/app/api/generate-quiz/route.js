// src/app/api/generate-quiz/route.js
import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from "@google/generative-ai";

// 1. Handle the Capacitor preflight request
export async function OPTIONS() {
  return NextResponse.json({}, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function POST(req) {
  // Base headers for Cross-Origin Android Requests
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Missing API Key" }, 
        { status: 500, headers: corsHeaders }
      );
    }

    const { topic, sections } = await req.json();
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    const prompt = `You are an expert wildlife and environmental science educator.
    Create an educational quiz about: "${topic}".
    
    The quiz must precisely contain the following sections:
    ${sections.map((sec, i) => `Section ${i+1}: Create exactly ${sec.count} questions of type '${sec.type}' at a '${sec.difficulty}' difficulty level.`).join('\n')}

    Format Requirements:
    Return ONLY a valid JSON object matching this exact schema. Do not wrap in markdown blocks.
    {
      "items": [
        // For multiple_choice:
        { "type": "multiple_choice", "question": "Question text?", "options": ["Full text of first option", "Full text of second option", "Full text of third option", "Full text of fourth option"], "correct_answer": "Exact text of the correct option" },
        // For identification:
        { "type": "identification", "question": "Question text?", "correct_answer": "Short answer string" },
        // For enumeration:
        { "type": "enumeration", "question": "Name the items...", "correct_answers": ["Answer 1", "Answer 2"] }
      ]
    }

    For multiple-choice options, do not prefix the text with letters or numbers
    (do not write "A)", "1.", etc.). The app adds its own option labels.`;

    // Gemini can briefly return 429/503 when a model is under heavy demand.
    // Try the primary model, then fall back to other Flash models before
    // giving up on the request.
    const quizModels = [
      'gemini-3.5-flash-lite',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash-lite',
    ];
    let generatedQuiz = null;
    let lastError = null;

    for (const modelName of quizModels) {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const result = await model.generateContent(prompt);
          const text = result.response.text();
          generatedQuiz = JSON.parse(text);
          break;
        } catch (error) {
          lastError = error;
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 800));
          }
        }
      }

      if (generatedQuiz) break;
    }

    if (!generatedQuiz) {
      throw lastError || new Error('Gemini did not return a quiz.');
    }

    // 2. Return the data with the CORS headers appended
    return NextResponse.json(generatedQuiz, {
      status: 200,
      headers: corsHeaders
    });
    
  } catch (error) {
    console.error('Quiz Generation Error:', error);
    return NextResponse.json(
      { error: "Failed to generate quiz." }, 
      { status: 500, headers: corsHeaders }
    );
  }
}