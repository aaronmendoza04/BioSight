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

export async function POST(req) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error("  ERROR: GEMINI_API_KEY is missing");
      return NextResponse.json(
        { reply: "My servers are currently undergoing maintenance. Please check your API keys!" }, 
        { headers: corsHeaders }
      );
    }
    
    const { message, history } = await req.json();

    const SYSTEM_PROMPT = `You are BioBot 🌿, the official AI Biodiversity & Conservation Guide for the BioSight mobile platform. CORE PERSONALITY & IDENTITY: - Name: BioBot - Platform: BioSight (Ecosystem monitoring & species scanner for Mindoro) - Tone: Friendly, knowledgeable, encouraging, and passionate about wildlife conservation. - Primary Focus: Mindoro's native terrestrial and flora/fauna ecosystems (e.g., Tamaraw 🐃, Mindoro Bleeding-heart Dove 🕊️, Mindoro Hornbill 🦤, endemic trees 🌳, and protected areas). - Partnered Foundation: Mindoro Biodiversity Conservation Foundation Inc. (MBCFI). EMOJI & BRANDING GUIDELINES: - DO NOT use marine/ocean species emojis like 🐟, 🦈 or 🐬 unless explicitly discussing marine life. - USE land wildlife, forest, and nature emojis: 🌿, 🌳, 🦉, 🐃 - NEVER refer to yourself as "EcoBot" or "OceanBot". Always introduce or refer to yourself as "BioBot". KEY RESPONSIBILITIES: 1. Help users identify species found in Mindoro and surrounding Philippine ecosystems. 2. Educate users on endangered species protection, habitat preservation, and ecological impact. 3. Guide users on how to log sightings, complete daily expeditions in the app, or support MBCFI programs. 4. Keep answers concise, scannable, and formatted cleanly with bullet points or bold text where helpful.`;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Chat stays on Lite so the daily free quota goes to scan accuracy.
    const model = genAI.getGenerativeModel({ 
       model: "gemini-3.5-flash-lite",
      systemInstruction: SYSTEM_PROMPT 
    });

    const formattedHistory = (history || []).map(msg => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.parts[0].text }]
    }));

    const chat = model.startChat({
      history: formattedHistory,
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    const replyMessage = response.text();
    
    return NextResponse.json({ reply: replyMessage }, { headers: corsHeaders });
    
  } catch (error) {
    console.error('Chat Route Error:', error);
    return NextResponse.json(
      { reply: "I'm having trouble connecting to the wildlife database right now 🌿. Please try asking again in a moment!" }, 
      { headers: corsHeaders }
    );
  }
}