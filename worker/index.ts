const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const CATEGORIES = [
  "wifi",
  "id_card",
  "certificate",
  "exam",
  "fees",
  "library",
  "technical",
  "other",
];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const STATUSES = ["open", "in_progress", "resolved"];

async function classifyTicket(env: Env, title: string, description: string) {
  const fallback = { category: "other", priority: "medium" };
  try {
    const result = (await (env.AI as any).run(MODEL, {
      messages: [
        {
          role: "system",
          content:
            "You classify college student support tickets. " +
            `Reply with ONLY a JSON object like {"category":"wifi","priority":"medium"}. ` +
            `category must be one of: ${CATEGORIES.join(", ")}. ` +
            `priority must be one of: ${PRIORITIES.join(", ")}.`,
        },
        {
          role: "user",
          content: `Title: ${title}\nDescription: ${description}`,
        },
      ],
      max_tokens: 60,
    })) as any;

    const text =
      typeof result.response === "string"
        ? result.response
        : JSON.stringify(result.response);
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return fallback;

    const parsed = JSON.parse(match[0]);
    return {
      category: CATEGORIES.includes(parsed.category)
        ? parsed.category
        : fallback.category,
      priority: PRIORITIES.includes(parsed.priority)
        ? parsed.priority
        : fallback.priority,
    };
  } catch (err) {
    console.error("AI classification failed", err);
    return fallback;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Create a new ticket
    if (url.pathname === "/api/tickets" && request.method === "POST") {
      const body = (await request.json()) as {
        title?: string;
        description?: string;
      };

      if (!body.title || !body.description) {
        return Response.json(
          { error: "title and description are required" },
          { status: 400 },
        );
      }

      const { category, priority } = await classifyTicket(
        env,
        body.title,
        body.description,
      );

      const id = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO tickets (id, title, description, category, priority) VALUES (?, ?, ?, ?, ?)",
      )
        .bind(id, body.title, body.description, category, priority)
        .run();

      return Response.json({ id, category, priority }, { status: 201 });
    }

    // List all tickets
    if (url.pathname === "/api/tickets" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM tickets ORDER BY created_at DESC",
      ).all();
      return Response.json(results);
    }

    // Comments on a ticket
    const commentsMatch = url.pathname.match(
      /^\/api\/tickets\/([^/]+)\/comments$/,
    );
    if (commentsMatch && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM ticket_comments WHERE ticket_id = ? ORDER BY created_at ASC",
      )
        .bind(commentsMatch[1])
        .all();
      return Response.json(results);
    }
    if (commentsMatch && request.method === "POST") {
      const body = (await request.json()) as {
        author?: string;
        message?: string;
      };
      if (!body.author || !body.message) {
        return Response.json(
          { error: "author and message are required" },
          { status: 400 },
        );
      }
      const ticket = await env.DB.prepare("SELECT id FROM tickets WHERE id = ?")
        .bind(commentsMatch[1])
        .first();
      if (!ticket) {
        return Response.json({ error: "Ticket not found" }, { status: 404 });
      }
      const commentId = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO ticket_comments (id, ticket_id, author, message) VALUES (?, ?, ?, ?)",
      )
        .bind(commentId, commentsMatch[1], body.author, body.message)
        .run();
      return Response.json({ id: commentId }, { status: 201 });
    }

    // Update ticket (status, assignment, department)
    const match = url.pathname.match(/^\/api\/tickets\/([^/]+)$/);
    if (match && request.method === "PATCH") {
      const id = match[1];
      const body = (await request.json()) as {
        status?: string;
        assigned_to?: string;
        department?: string;
      };

      if (body.status !== undefined && !STATUSES.includes(body.status)) {
        return Response.json(
          { error: `status must be one of: ${STATUSES.join(", ")}` },
          { status: 400 },
        );
      }

      const sets: string[] = [];
      const values: unknown[] = [];
      if (body.status !== undefined) {
        sets.push("status = ?");
        values.push(body.status);
      }
      if (body.assigned_to !== undefined) {
        sets.push("assigned_to = ?");
        values.push(body.assigned_to);
      }
      if (body.department !== undefined) {
        sets.push("department = ?");
        values.push(body.department);
      }
      if (sets.length === 0) {
        return Response.json({ error: "Nothing to update" }, { status: 400 });
      }

      const result = await env.DB.prepare(
        `UPDATE tickets SET ${sets.join(", ")} WHERE id = ?`,
      )
        .bind(...values, id)
        .run();

      if (result.meta.changes === 0) {
        return Response.json({ error: "Ticket not found" }, { status: 404 });
      }
      return Response.json({ id, ...body });
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;