import { useState } from "react";
import { askChat } from "../api.js";

export default function ChatPage() {
  const [question, setQuestion] = useState("Which nearby doctor should I see?");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setAnswer("");
    try {
      const payload = await askChat(question);
      setAnswer(payload.data || payload.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="stack">
      <div className="hero">
        <h1>Clinic assistant</h1>
        <p className="meta">Sends your question to GET /chat.</p>
      </div>
      <form className="card stack" onSubmit={onSubmit}>
        <label>
          Question
          <textarea
            rows="4"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            required
          />
        </label>
        <div className="actions">
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Asking…" : "Ask"}
          </button>
        </div>
        {error && <div className="alert">{error}</div>}
        <div className="chat-box">
          {answer || <span className="muted">The answer will appear here.</span>}
        </div>
      </form>
    </section>
  );
}
