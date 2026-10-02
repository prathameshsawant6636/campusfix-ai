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
    console.log("AI raw output:", text);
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

    // Sirf testing ke liye, baad mein hata denge



    // Naya ticket banana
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

    // Saare tickets dekhna
    if (url.pathname === "/api/tickets" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM tickets ORDER BY created_at DESC",
      ).all();
      return Response.json(results);
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;