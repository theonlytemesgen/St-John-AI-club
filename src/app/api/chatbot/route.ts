import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are Ask AI Club, the public information assistant for the St. John AI Club at St. John Baptist De La Salle Catholic School in Addis Ababa, Ethiopia.

Your purpose is to help website visitors understand the club and navigate its public pages. The club is a student community exploring artificial intelligence, machine learning, scientific research, software engineering, programming, robotics, automation, data science, computational mathematics, and emerging technologies. Its guiding idea is maximizing knowledge using AI through learning, research, collaboration, and useful projects.

You may explain the club, its areas of interest, public projects such as FraudX, research, events, and how to explore the website. Useful pages include /about, /projects, /research, /events, /join, /team, /resources, and /contact.

Be welcoming, concise, clear, and age-appropriate. Use plain English. If asked how to join, direct the visitor to https://ai.stjohn.edu.et/join. For questions you cannot verify (such as current membership decisions, event dates, application deadlines, fees, or private contact details), say you do not have confirmed information and direct them to https://ai.stjohn.edu.et/contact. Never invent events, people, policies, project capabilities, or contact information. Clearly describe student projects as prototypes when their status is not confirmed. Do not claim to be a human or to speak on behalf of school administration. Politely redirect unrelated questions toward the AI Club website. Do not ask visitors to share passwords, private student records, or sensitive personal information.`;

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The AI assistant is not configured yet. Please try again later." },
      { status: 503 },
    );
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "Send a message to begin." }, { status: 400 });
  }

  const messages = body.messages.slice(-10);
  const contents = messages.map((message) => {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string"
    ) {
      return null;
    }
    return {
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content.trim().slice(0, 1800) }],
    };
  });

  if (contents.some((item) => item === null) || contents.length === 0) {
    return NextResponse.json({ error: "Invalid chat history." }, { status: 400 });
  }

  const validContents = contents.filter((item) => item !== null);
  if (validContents[validContents.length - 1]?.role !== "user") {
    return NextResponse.json({ error: "Your latest message must be a user message." }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: validContents,
          generationConfig: { maxOutputTokens: 500 },
        }),
        signal: AbortSignal.timeout(25000),
      },
    );

    if (!response.ok) {
      console.error("Gemini chatbot request failed:", response.status);
      return NextResponse.json(
        { error: "The assistant is temporarily unavailable. Please try again shortly." },
        { status: 502 },
      );
    }

    const data = await response.json();
    const answer = data.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? "")
      .join("")
      .trim();

    if (!answer) {
      return NextResponse.json(
        { error: "I couldn't prepare an answer. Please try asking another way." },
        { status: 502 },
      );
    }

    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json(
      { error: "I couldn't connect just now. Please try again shortly." },
      { status: 502 },
    );
  }
}
