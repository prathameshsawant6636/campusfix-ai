export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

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

      const id = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO tickets (id, title, description) VALUES (?, ?, ?)",
      )
        .bind(id, body.title, body.description)
        .run();

      return Response.json({ id }, { status: 201 });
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