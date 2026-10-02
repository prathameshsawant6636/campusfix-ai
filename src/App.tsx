import { useEffect, useState } from "react";

type Ticket = {
  id: string;
  title: string;
  description: string;
  category: string | null;
  priority: string;
  status: string;
  created_at: string;
};

function App() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [message, setMessage] = useState("");

  async function loadTickets() {
    const res = await fetch("/api/tickets");
    const data = await res.json();
    setTickets(data);
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function handleSubmit() {
    if (!title || !description) {
      setMessage("Title aur description dono bharo");
      return;
    }
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
    if (res.ok) {
      setTitle("");
      setDescription("");
      setMessage("Ticket ban gaya!");
      loadTickets();
    } else {
      setMessage("Kuch galat hua");
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: "40px auto", padding: 16, textAlign: "left" }}>
      <h1>CampusFix AI</h1>

      <h2>Naya Ticket</h2>
      <input
        placeholder="Title (jaise: Wi-Fi issue)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{ width: "100%", padding: 8, marginBottom: 8 }}
      />
      <textarea
        placeholder="Problem likho..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={4}
        style={{ width: "100%", padding: 8, marginBottom: 8 }}
      />
      <button onClick={handleSubmit}>Submit</button>
      <p>{message}</p>

      <h2>Saare Tickets ({tickets.length})</h2>
      {tickets.map((t) => (
        <div
          key={t.id}
          style={{ border: "1px solid #888", borderRadius: 8, padding: 12, marginBottom: 8 }}
        >
          <strong>{t.title}</strong>
          <p>{t.description}</p>
          <small>
            Status: {t.status} | Priority: {t.priority} | Category: {t.category ?? "-"}
          </small>
        </div>
      ))}
    </div>
  );
}

export default App;