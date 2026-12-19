import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type FAQ = { keywords: string[]; answer: string };

const FALLBACK =
  "I don't have a verified answer for that yet. Ask me about the St. John AI Club, joining, projects, research, events, or submissions. For anything not covered, please contact the club through https://ai.stjohn.edu.et/contact.";

const FAQS: FAQ[] = [
  {
    keywords: ["what is ai club", "about the club", "tell me about the club", "what is this club", "st john ai club", "who are you"],
    answer: "The St. John AI Club is a student community at St. John Baptist De La Salle Catholic School. We explore artificial intelligence, programming, scientific research, software engineering, robotics, data science, and emerging technologies through learning, collaboration, and practical projects. Our guiding idea is maximizing our knowledge using AI.",
  },
  {
    keywords: ["vision", "mission", "goal", "purpose", "why was the club created", "objective"],
    answer: "Our guiding idea is maximizing our knowledge using AI. We aim to help students learn about AI and related technologies, investigate meaningful questions, collaborate on research, and build useful projects responsibly.",
  },
  {
    keywords: ["join", "joining", "become a member", "membership", "register", "apply", "application"],
    answer: "You can find the club's joining information and submit an application on our Join page: https://ai.stjohn.edu.et/join. The club administrators provide the latest information about membership decisions and any current requirements.",
  },
  {
    keywords: ["project", "projects", "what are you building", "club work", "showcase"],
    answer: "The club shares student projects on its Projects page: https://ai.stjohn.edu.et/projects. One example is FraudX, a prototype concept for identifying possible telecom scam messages and call transcripts. It uses synthetic data and is not connected to real telecom networks.",
  },
  {
    keywords: ["fraudx", "fraud x", "telecom fraud", "scam detection"],
    answer: "FraudX is a St. John AI Club prototype focused on identifying possible telecom scams in messages and call transcripts. It explores multilingual scam detection, including Ethiopian-language contexts. It is a prototype using synthetic data, not a live system connected to telecom networks.",
  },
  {
    keywords: ["submit project", "submit a project", "upload project", "project submission", "share my work", "send my work"],
    answer: "Use the website's project submission option if it is available to you. Include a clear project title, what problem it addresses, your proposed solution, and relevant links or supporting material. Submissions are reviewed by club administrators; sending a submission does not automatically mean it is approved or published.",
  },
  {
    keywords: ["research", "research paper", "publish research", "research submission", "scientific writing"],
    answer: "The club's Research page shares published research and related work: https://ai.stjohn.edu.et/research. If you want to contribute research, prepare a clear question, explain your method and evidence, and use the site's research submission option when available.",
  },
  {
    keywords: ["event", "events", "meeting", "when do you meet", "schedule", "upcoming"],
    answer: "Published club activities and announcements are listed on the Events page: https://ai.stjohn.edu.et/events. I can't verify unpublished meeting times or future dates, so please check that page or contact the club administrators.",
  },
  {
    keywords: ["team", "leadership", "leaders", "who leads", "club president", "president"],
    answer: "The club's leadership team has responsibilities across research and innovation, scientific writing and documentation, communication and external relations, technology development, and strategy and operations. For the current official team listing, check the website's Team page or contact the administrators.",
  },
  {
    keywords: ["advisor", "teacher", "supervisor", "club teacher"],
    answer: "The club has an advisory teacher who supports its activities. For the current official advisor information, please check the Team page or contact the club administrators.",
  },
  {
    keywords: ["contact", "email", "reach you", "get in touch", "message the club", "feedback"],
    answer: "For questions, feedback, or other enquiries, use the club's Contact page: https://ai.stjohn.edu.et/contact. Please don't send passwords or private student information.",
  },
  {
    keywords: ["website", "site link", "url", "web address"],
    answer: "You can visit the St. John AI Club website at https://ai.stjohn.edu.et. The main sections include About, Projects, Research, Events, and Join.",
  },
  {
    keywords: ["what can i ask", "help", "topics", "what do you know", "what questions"],
    answer: "I answer prepared questions about the St. John AI Club: its mission, joining, projects such as FraudX, research, events, submissions, leadership, and contact information. I don't answer general-purpose questions or make up information. If a detail isn't in the prepared answers, I'll direct you to the club administrators.",
  },
];

const requestCounts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 20;

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\\s]/g, " ")
    .replace(/\\s+/g, " ")
    .trim();
}

function answerQuestion(question: string) {
  const q = normalize(question);
  if (!q) return FALLBACK;

  let best: FAQ | undefined;
  let bestScore = 0;

  for (const faq of FAQS) {
    let score = 0;
    for (const phrase of faq.keywords) {
      const keyword = normalize(phrase);
      if (q === keyword) score += 8;
      else if (q.includes(keyword)) score += keyword.includes(" ") ? 6 : 3;
      else {
        const words = keyword.split(" ").filter((word) => word.length > 2);
        const matched = words.filter((word) => q.split(" ").includes(word)).length;
        if (words.length && matched / words.length >= 0.75) score += matched;
      }
    }
    if (score > bestScore) {
      best = faq;
      bestScore = score;
    }
  }

  return best && bestScore >= 3 ? best.answer : FALLBACK;
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const now = Date.now();
  const current = requestCounts.get(ip);
  if (current && current.resetAt > now && current.count >= MAX_REQUESTS) {
    return NextResponse.json(
      { error: "You've reached the question limit for this hour. Please try again later." },
      { status: 429, headers: { "Retry-After": "3600", "Cache-Control": "no-store" } },
    );
  }
  requestCounts.set(
    ip,
    current && current.resetAt > now
      ? { count: current.count + 1, resetAt: current.resetAt }
      : { count: 1, resetAt: now + WINDOW_MS },
  );

  let body: { messages?: Array<{ role?: string; content?: string }> };
  try {
    const raw = await request.text();
    if (raw.length > 12000) {
      return NextResponse.json({ error: "Question is too long." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 10) {
    return NextResponse.json({ error: "Send one question to begin." }, { status: 400 });
  }

  const last = body.messages[body.messages.length - 1];
  if (
    !last ||
    last.role !== "user" ||
    typeof last.content !== "string" ||
    !last.content.trim() ||
    last.content.length > 500
  ) {
    return NextResponse.json({ error: "Please send a valid question (maximum 500 characters)." }, { status: 400 });
  }

  return NextResponse.json(
    { answer: answerQuestion(last.content) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
