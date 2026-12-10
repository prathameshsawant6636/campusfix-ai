import { useEffect, useState } from "react";

type Ticket = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string | null;
  category: string | null;
  assigned_to?: string | null;
  department?: string | null;
};

type Comment = {
  id: string;
  author: string;
  message: string;
  created_at: string;
};

const STATUSES = ["open", "in_progress", "resolved"];
const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
};
const DEPARTMENTS = ["IT", "Accounts", "Exam Cell", "Hostel", "Maintenance", "Academics"];

const box: React.CSSProperties = {
  border: "1px solid #555",
  borderRadius: 8,
  padding: 16,
  marginBottom: 12,
};
const input: React.CSSProperties = {
  width: "100%",
  padding: 8,
  marginBottom: 8,
  boxSizing: "border-box",
};

function TicketCard({ ticket, onChanged }: { ticket: Ticket; onChanged: () => void }) {
  const [assignee, setAssignee] = useState(ticket.assigned_to ?? "");
  const [department, setDepartment] = useState(ticket.department ?? "");
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function update(patch: Partial<Ticket>) {
    setError("");
    const res = await fetch(`/api/tickets/${ticket.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Update failed");
      return;
    }
    onChanged();
  }

  async function loadComments() {
    const res = await fetch(`/api/tickets/${ticket.id}/comments`);
    if (res.ok) setComments((await res.json()) as Comment[]);
  }

  async function addComment() {
    if (!author.trim() || !message.trim()) {
      setError("Name and comment are both required");
      return;
    }
    setError("");
    const res = await fetch(`/api/tickets/${ticket.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author, message }),
    });
    if (!res.ok) {
      setError("Comment could not be saved");
      return;
    }
    setMessage("");
    loadComments();
  }

  function toggleComments() {
    if (!showComments) loadComments();
    setShowComments(!showComments);
  }

  return (
    <div style={box}>
      <h3 style={{ margin: "0 0 4px" }}>{ticket.title}</h3>
      <p style={{ margin: "0 0 8px" }}>{ticket.description}</p>
      <p style={{ margin: "0 0 12px", opacity: 0.8 }}>
        Priority: {ticket.priority ?? "-"} | Category: {ticket.category ?? "-"}
        {ticket.assigned_to ? ` | Assigned to: ${ticket.assigned_to}` : ""}
        {ticket.department ? ` (${ticket.department})` : ""}
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <label>
          Status{" "}
          <select value={ticket.status} onChange={(e) => update({ status: e.target.value })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <input
          placeholder="Assign to (name)"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
        />
        <select value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="">Department</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button onClick={() => update({ assigned_to: assignee, department })}>Assign</button>
        <button onClick={toggleComments}>
          {showComments ? "Hide comments" : "Comments"}
        </button>
      </div>

      {error && <p style={{ color: "#f77" }}>{error}</p>}

      {showComments && (
        <div style={{ marginTop: 12, paddingLeft: 12, borderLeft: "2px solid #666" }}>
          {comments.length === 0 && (
            <p style={{ opacity: 0.7 }}>No comments yet. Add the first update below.</p>
          )}
          {comments.map((c) => (
            <p key={c.id} style={{ margin: "0 0 8px" }}>
              <strong>{c.author}</strong>{" "}
              <span style={{ opacity: 0.6, fontSize: 12 }}>{c.created_at}</span>
              <br />
              {c.message}
            </p>
          ))}
          <input style={input} placeholder="Your name" value={author} onChange={(e) => setAuthor(e.target.value)} />
          <input style={input} placeholder="Write a comment" value={message} onChange={(e) => setMessage(e.target.value)} />
          <button onClick={addComment}>Add comment</button>
        </div>
      )}
    </div>
  );
}

function Bars({ title, rows, total }: { title: string; rows: [string, number][]; total: number }) {
  return (
    <div style={{ flex: 1, minWidth: 220 }}>
      <h3 style={{ marginBottom: 8 }}>{title}</h3>
      {rows.map(([name, n]) => (
        <div key={name} style={{ marginBottom: 6 }}>
          <div style={{ fontSize: 14 }}>
            {name} ({n})
          </div>
          <div style={{ background: "#333", borderRadius: 4, height: 10 }}>
            <div
              style={{
                width: `${(n / total) * 100}%`,
                background: "#4f8cff",
                height: 10,
                borderRadius: 4,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Stats({ tickets }: { tickets: Ticket[] }) {
  if (tickets.length === 0) return null;

  const count = (key: "status" | "category" | "priority") => {
    const map: Record<string, number> = {};
    tickets.forEach((t) => {
      const k = t[key] || "none";
      map[k] = (map[k] ?? 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  };

  const byStatus = Object.fromEntries(count("status"));
  const urgent = tickets.filter((t) => t.priority === "urgent").length;
  const cards = [
    { label: "Total", value: tickets.length },
    { label: "Open", value: byStatus.open ?? 0 },
    { label: "In progress", value: byStatus.in_progress ?? 0 },
    { label: "Resolved", value: byStatus.resolved ?? 0 },
    { label: "Urgent", value: urgent },
  ];

  return (
    <div style={{ ...box, marginTop: 24 }}>
      <h2 style={{ marginTop: 0 }}>Dashboard</h2>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        {cards.map((c) => (
          <div
            key={c.label}
            style={{ border: "1px solid #555", borderRadius: 8, padding: "8px 16px", minWidth: 90 }}
          >
            <div style={{ fontSize: 28, fontWeight: 700 }}>{c.value}</div>
            <div style={{ opacity: 0.7, fontSize: 14 }}>{c.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <Bars title="By category" rows={count("category")} total={tickets.length} />
        <Bars title="By priority" rows={count("priority")} total={tickets.length} />
      </div>
    </div>
  );
}

export default function App() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  async function loadTickets() {
    const res = await fetch("/api/tickets");
    const data = (await res.json()) as Ticket[] | { tickets: Ticket[] };
    setTickets(Array.isArray(data) ? data : data.tickets ?? []);
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function createTicket() {
    if (!title.trim() || !description.trim()) {
      setNotice("Title and description are both required");
      return;
    }
    setLoading(true);
    setNotice("Submitting and classifying with AI...");
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });
      if (!res.ok) {
        setNotice("Ticket could not be created. Check the dev server window for errors.");
        return;
      }
      setTitle("");
      setDescription("");
      setNotice("Ticket created successfully!");
      loadTickets();
    } catch {
      setNotice("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const shown = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 24, textAlign: "left" }}>
      <h1>CampusFix AI</h1>
      <p>AI-powered student support and issue resolution platform</p>

      <h2>New ticket</h2>
      <input
        style={input}
        placeholder="Title (e.g. Wi-Fi not working)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        style={{ ...input, minHeight: 100 }}
        placeholder="Describe your problem..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <button onClick={createTicket} disabled={loading}>
        {loading ? "Submitting..." : "Submit"}
      </button>
      {notice && <p>{notice}</p>}

      <Stats tickets={tickets} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24 }}>
        <h2>All tickets ({shown.length})</h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {shown.length === 0 && <p style={{ opacity: 0.7 }}>No tickets here yet. Create one above.</p>}
      {shown.map((t) => (
        <TicketCard key={t.id} ticket={t} onChanged={loadTickets} />
      ))}
    </div>
  );
}