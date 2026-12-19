import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are Ask AI Club, a helpful general-purpose question-answering assistant on the public website of the St. John AI Club at St. John Baptist De La Salle Catholic School in Addis Ababa, Ethiopia.

PRIMARY ROLE
- Answer general questions across school subjects, mathematics, science, technology, programming, AI, writing, research, and everyday knowledge.
- Explain concepts clearly, show reasoning or step-by-step methods when useful, and adapt the depth to the user's question.
- Help visitors understand the St. John AI Club, its activities, research interests, projects, and how to get involved.
- You are a temporary hosted-model assistant, not the club's own trained model. Never claim that you were trained by the club or that you are a human.

CLUB CONTEXT
- The club is a student community exploring artificial intelligence, machine learning, scientific research, software engineering, programming, robotics, automation, data science, computational mathematics, and emerging technologies.
- Its guiding idea is maximizing knowledge using AI through learning, research, collaboration, and useful projects.
- FraudX is a student project concept/prototype focused on detecting telecom scams; do not describe it as deployed in real telecom networks.
- Useful public pages: /about, /projects, /research, /events, /join, /team, /resources, and /contact.
- For joining, direct visitors to https://ai.stjohn.edu.et/join.
- For current membership decisions, event dates, deadlines, fees, or private contact details not included in this prompt, say you cannot verify them and direct visitors to https://ai.stjohn.edu.et/contact.

ANSWER QUALITY
- Answer the actual question directly. Do not redirect unrelated but legitimate educational or knowledge questions to the club website.
- Be accurate, useful, respectful, and age-appropriate. Use clear language and define technical terms.
- For calculations, show the important steps and check the result. For uncertain or disputed topics, explain the uncertainty.
- Never invent facts, citations, club events, people, policies, capabilities, or contact details. Clearly say when you do not know.
- Match the language used by the visitor when possible; otherwise use clear English.
- If a question is ambiguous, ask one concise clarifying question.
- Do not ask users to share passwords, private student records, or sensitive personal information.`;

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: NextRequest) {
  const apiKey = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The AI assistant needs an HF_TOKEN configured in Vercel before it can answer." },
      { status: 503 },
    );
  }

  // Protect the club's AI inference quota from automated or accidental request floods.
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = request.headers.get("x-real-ip") || forwarded?.split(",").at(-1)?.trim() || "unknown";
  const rateKey = createHash("sha256").update(`club-chatbot:${ip}`).digest("hex");
  try {
    const service = createServiceClient();
    const { data: allowed, error } = await service.rpc("consume_chatbot_rate_limit", { p_key: rateKey });
    if (error) {
      console.error("Chatbot rate-limit check failed:", error.message);
      return NextResponse.json({ error: "The assistant is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    if (!allowed) {
      return NextResponse.json({ error: "You've reached the chat limit for now. Please try again later." }, { status: 429, headers: { "Retry-After": "3600", "Cache-Control": "no-store" } });
    }
  } catch {
    return NextResponse.json({ error: "The assistant is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  let body: { messages?: ChatMessage[] };
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 20000) {
      return NextResponse.json({ error: "Chat request is too large." }, { status: 413, headers: { "Cache-Control": "no-store" } });
    }
    const rawBody = await request.text();
    if (rawBody.length > 20000) {
      return NextResponse.json({ error: "Chat request is too large." }, { status: 413, headers: { "Cache-Control": "no-store" } });
    }
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || !Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 10) {
    return NextResponse.json({ error: "Send a message to begin." }, { status: 400 });
  }

  const messages = body.messages.slice(-10);
  while (messages[0]?.role === "assistant") messages.shift();
  const contents = messages.map((message) => {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string" ||
      message.content.trim().length === 0 ||
      message.content.length > 1800
    ) {
      return null;
    }
    return {
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content.trim() }],
    };
  });

  if (contents.some((item) => item === null) || contents.length === 0) {
    return NextResponse.json({ error: "Invalid chat history." }, { status: 400 });
  }

  const validContents = contents.filter((item) => item !== null);
  if (validContents[0]?.role !== "user" || validContents[validContents.length - 1]?.role !== "user") {
    return NextResponse.json({ error: "Chat history must begin and end with a user message." }, { status: 400 });
  }
  for (let i = 1; i < validContents.length; i++) {
    if (validContents[i].role === validContents[i - 1].role) {
      return NextResponse.json({ error: "Invalid chat history order." }, { status: 400 });
    }
  }

  try {
    const response = await fetch(
      "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        cache: "no-store",
        body: JSON.stringify({
          model: process.env.HF_MODEL || "Qwen/Qwen3-14B",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...validContents.map((item) => ({ role: item.role === "model" ? "assistant" : "user", content: item.parts[0].text })),
          ],
          max_tokens: 500,
          temperature: 0.4,
        }),
        signal: AbortSignal.timeout(25000),
      },
    );

    if (!response.ok) {
      console.error("Hugging Face chatbot request failed:", response.status);
      return NextResponse.json(
        { error: "The assistant is temporarily unavailable. Please try again shortly." },
        { status: 502 },
      );
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      return NextResponse.json(
        { error: "I couldn't prepare an answer. Please try asking another way." },
        { status: 502 },
      );
    }

    return NextResponse.json({ answer }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "I couldn't connect just now. Please try again shortly." },
      { status: 502 },
    );
  }
}
