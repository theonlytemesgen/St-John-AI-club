"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Send, X } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

const starter: Message = {
  role: "assistant",
  content: "Welcome to Ask AI Club. I answer prepared questions about our club, membership, projects, research, events, and submissions. Choose a topic below or type your question.",
};

const suggestions = ["What is the AI Club's mission?", "How can I join the club?", "Tell me about FraudX.", "How do I submit a project?"];

export function ClubChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([starter]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  async function sendMessage(event?: FormEvent, text = input) {
    event?.preventDefault();
    const content = text.trim();
    if (!content || loading) return;

    const nextMessages: Message[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content }] }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The assistant is unavailable.");
      setMessages([...nextMessages, { role: "assistant", content: data.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="club-chatbot">
      {open && (
        <section className="club-chat-panel" aria-label="Ask AI Club chatbot">
          <header className="club-chat-header">
            <div className="club-chat-avatar"><Bot size={20} /></div>
            <div className="club-chat-heading">
              <strong>Ask AI Club</strong>
              <span>Club information · Prepared answers</span>
            </div>
            <button className="club-chat-close" type="button" onClick={() => setOpen(false)} aria-label="Close chat">
              <X size={19} />
            </button>
          </header>

          <div className="club-chat-messages" ref={listRef} aria-live="polite">
            <div className="club-chat-note">Answers are prepared by the club and limited to verified club information. Up to 20 questions per hour.</div>
            {messages.map((message, index) => (
              <div className={`club-chat-row ${message.role}`} key={index}>
                <div className="club-chat-bubble">{message.content}</div>
              </div>
            ))}
            {messages.length === 1 && (
              <div className="club-chat-suggestions">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => sendMessage(undefined, suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {loading && <div className="club-chat-typing">Finding the best prepared answer…</div>}
            {error && <div className="club-chat-error">{error}</div>}
          </div>

          <form className="club-chat-form" onSubmit={(event) => sendMessage(event)}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about the AI Club…"
              aria-label="Your question"
              maxLength={500}
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send question">
              <Send size={17} />
            </button>
          </form>
          <div className="club-chat-footer">Please don't share private or sensitive information.</div>
        </section>
      )}
      <button
        className="club-chat-launcher"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close Ask AI Club" : "Open Ask AI Club"}
        aria-expanded={open}
      >
        {open ? <X size={23} /> : <><MessageCircle size={21} /><span>Ask AI Club</span></>}
      </button>
    </div>
  );
}
