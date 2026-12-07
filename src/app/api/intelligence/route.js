// src/app/api/intelligence/route.js
import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "Missing API Key" }, { status: 500 });
    }

    const { sightings } = await req.json();
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Force Gemini to return strictly formatted JSON
    const model = genAI.getGenerativeModel({ 
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const prompt = `You are a Senior Wildlife Data Analyst for the Mindoro Biodiversity Conservation Foundation Inc.
    Analyze the following recent wildlife sighting data collected by citizens:
    ${JSON.stringify(sightings)}

    Provide a professional, data-driven ecosystem report. 
    Return ONLY a valid JSON object matching this exact schema:
    {
      "executive_summary": "A brief 2-3 sentence overview of the current ecosystem state based on the data.",
      "hotspots": [
        { "location": "Area name", "predominant_species": "Species name", "activity_level": "High/Medium/Low", "analysis": "Brief reason for this concentration" }
      ],
      "conflict_alerts": [
        { "risk": "Description of potential human-wildlife conflict based on dangerous species or locations", "severity": "Critical/Moderate/Low", "mitigation": "Actionable advice" }
      ],
      "strategic_recommendations": [
        "Actionable patrol or conservation advice 1",
        "Actionable patrol or conservation advice 2"
      ]
    }`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    return NextResponse.json(JSON.parse(text));
  } catch (error) {
    console.error('Intelligence Generation Error:', error);
    return NextResponse.json({ error: "Failed to generate report." }, { status: 500 });
  }
}