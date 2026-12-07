import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from "@google/generative-ai";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(req) {
  if (!process.env.GEMINI_API_KEY) {
    console.error("❌ ERROR: GEMINI_API_KEY is missing");
    return NextResponse.json(
      { error: "Server Configuration Error: API Key is missing." }, 
      { status: 500, headers: corsHeaders }
    );
  }

  try {
    const { image, audio, scanType } = await req.json();

    const mode = scanType || 'species';
    const isScatScan = mode === 'scat';
    const isSoundScan = mode === 'sound';
    const isFootprintScan = mode === 'footprint';

    let imageMimeType = null;
    let imageData = null;
    if (image) {
      const imageMatch = image.match(/^data:(.+);base64,(.+)$/);
      if (imageMatch) {
        imageMimeType = imageMatch[1];
        imageData = imageMatch[2];
      }
    }
    if (!isSoundScan && !imageData) {
      return NextResponse.json({ error: "Invalid image data." }, { status: 400, headers: corsHeaders });
    }

    let audioMimeType = null;
    let audioData = null;
    if (audio) {
      const audioMatch = audio.match(/^data:(.+);base64,(.+)$/);
      if (audioMatch) {
        audioMimeType = audioMatch[1];
        audioData = audioMatch[2];
      }
    }

    const prompt = `
      You are BioBot, a specialized wildlife biologist, botanist, and conservationist for the Mindoro Biodiversity Conservation Foundation Inc. (MBCFI) in Mindoro, Philippines.
      ${isScatScan
        ? "This photo is a picture of animal scat (feces). Use the scat visuals together with any field context to identify the biological species (land animal, marine life, bird, insect, reptile, etc.) shown with hyper-specificity to Mindoro. For scat identification, weigh fecal size, shape, color, and contents; apply the Monitor Lizard Rule only when the scat evidence clearly indicates a monitor lizard."
        : isFootprintScan
        ? "This photo is a picture of an animal footprint (track). Use the footprint size, shape, and stride patterns together with field context to identify the biological species (land animal, marine life, bird, insect, reptile, etc.) shown with hyper-specificity to Mindoro."
        : isSoundScan
        ? "This audio recording is of an animal vocalization. Use the sound alone, together with any field context, to identify the biological species (land animal, marine life, bird, insect, reptile, etc.) shown with hyper-specificity to Mindoro. Do not force monitor-lizard classifications based on sound alone; use vocal characteristics to identify the species."
        : "Analyze this image and identify the biological species (land animal, marine life, bird, insect, plant, tree, leaf, flower, fungus, etc.) shown with hyper-specificity to Mindoro."}

      CRITICAL TAXONOMY RULES:
      1. Endemic Priority: Always prioritize species endemic to Mindoro over generic global species.
      2. The Monitor Lizard Rule: If the image visually matches 'Varanus salvator' (Asian Water Monitor), you MUST classify it as the local Mindoro endemic species: 'Varanus bangonorum' (Bangon Monitor Lizard / Mindoro Water Monitor).
      3. The Tamaraw Rule: Distinguish Bubalus mindorensis accurately from generic water buffalo.

      Return ONLY a JSON object with this structure:
      {
        "common_name": "Name in English",
        "local_name": "Local Tagalog or Mindoro-specific name (use 'N/A' if none exists)",
        "scientific_name": "Scientific Name",
        "conservation_status": "IUCN Status (or 'Not Evaluated' for common plants)",
        "accuracy_confidence": "A percentage between 0% and 100% (e.g., '95%')",
        "fun_fact": "One interesting fact in English",
        "fun_fact_tagalog": "Exact Tagalog translation of the interesting fact",
        "danger_level": "Safe/Venomous/Aggressive/Dangerous/Toxic/Poisonous"
      }
      ${isScatScan
        ? "If this is a scat scan and the scat does not clearly indicate a species, return: { \"error\": \"Could not confidently identify the species from the scat. Please try again.\" }"
        : isFootprintScan
        ? "If this is a footprint scan and the footprint does not clearly indicate a species, return: { \"error\": \"Could not confidently identify the species from the footprint. Please try again.\" }"
        : isSoundScan
        ? "If this is a sound scan and the vocalization does not clearly indicate a species, return: { \"error\": \"Could not confidently identify the species from the sound. Please try again.\" }"
        : "If the image is NOT a living biological organism (animal, plant, tree, fungus, etc.), return: { \"error\": \"Not a valid biological species. Please scan a living organism.\" }."}
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

    const parts = [prompt];
    if (imageData) {
      parts.push({ inlineData: { data: imageData, mimeType: imageMimeType } });
    }
    if (audioData && audioMimeType) {
      parts.push({ inlineData: { data: audioData, mimeType: audioMimeType } });
    }

    let result;
    let retries = 2; 

    while (retries > 0) {
      try {
        result = await model.generateContent(parts);
        break;
      } catch (aiError) {
        if (aiError.status === 503 && retries > 1) {
          console.warn(`AI is busy (503). Retrying in 2 seconds... (${retries - 1} retries left)`);
          retries--;
          await new Promise(resolve => setTimeout(resolve, 2000));
        } else {
          throw aiError;
        }
      }
    }

    const response = await result.response;
    const text = response.text().replace(/```json/g, "").replace(/```/g, "").trim();
    
    return NextResponse.json(JSON.parse(text), { headers: corsHeaders });

  } catch (error) {
    console.error("AI ERROR DETAILS:", error);
    return NextResponse.json(
      { error: "The AI servers are super busy right now! 🌿 Please try scanning again in a few seconds." }, 
      { status: 500, headers: corsHeaders }
    );
  }
}
