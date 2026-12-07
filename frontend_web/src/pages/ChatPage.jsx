import { useState } from "react";
import { askChat } from "../api.js";
import Icon from "../Icons.jsx";

export default function ChatPage() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || loading) return;

    setMessages((current) => [...current, { role: "user", text }]);
    setQuestion("");
    setLoading(true);
    setError("");
    try {
      const payload = await askChat(text);
      setMessages((current) => [
        ...current,
        { role: "assistant", text: payload.data || payload.message || "No answer returned." },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="stack">
      <div className="hero">
        <div className="title-row">
          <span className="icon-badge">
            <Icon name="chat" size={22} />
          </span>
          <div>
            <h1>Hospital assistant</h1>
            <p className="meta">Answers come from the hospital knowledge base.</p>
          </div>
        </div>
      </div>

      <form className="card stack" onSubmit={onSubmit}>
        <div className="chat-thread" aria-live="polite">
          {messages.length === 0 && !loading && (
            <p className="muted">Ask about booking, prescriptions, or hospital visits.</p>
          )}
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`bubble ${message.role}`}>
              <span className="bubble-label">
                <Icon name={message.role === "user" ? "user" : "chat"} size={14} />
                {message.role === "user" ? "You" : "Assistant"}
              </span>
              <p>{message.text}</p>
            </div>
          ))}
          {loading && (
            <div className="bubble assistant" role="status" aria-label="Looking up an answer">
              <span className="bubble-label">
                <Icon name="chat" size={14} /> Assistant
              </span>
              <div className="loader">
                <span />
                <span />
                <span />
              </div>
              <p className="meta">Looking through the hospital guide…</p>
            </div>
          )}
        </div>
        {error && <div className="alert">{error}</div>}
        <label>
          Question
          <textarea
            rows="3"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="How do I book an appointment?"
            required
          />
        </label>
        <div className="actions">
          <button className="btn" type="submit" disabled={loading}>
            <Icon name="chat" /> {loading ? "Waiting for an answer…" : "Ask"}
          </button>
        </div>
      </form>
    </section>
  );
}
