# CampusFix AI

An AI-powered student support and issue resolution platform for colleges. Students raise a ticket in plain language, and AI automatically sorts it by category and priority so the right team can act quickly.

**Live demo:** https://campusfix-ai.prathameshsawant.workers.dev

![CampusFix AI animated flow](docs/flow.svg)

## Features

- **AI ticket classification:** every ticket gets a category (wifi, exam, fees, library, ID card, certificate, technical, other) and a priority (low, medium, high, urgent) using Llama 3.3 70B on Cloudflare Workers AI.
- **Understands urgency:** a ticket like "last date is tomorrow" is marked urgent.
- **Ticket assignment:** assign a ticket to a staff member and a department (IT, Accounts, Exam Cell, Hostel, Maintenance, Academics).
- **Status tracking:** move tickets through Open, In progress and Resolved.
- **Comments:** a timeline of updates on every ticket.
- **Filter by status:** quickly see what is open or in progress.
- **Dashboard:** ticket counts with category and priority charts.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Vite |
| Backend | Cloudflare Workers |
| Database | Cloudflare D1 (SQLite) |
| AI | Cloudflare Workers AI (Llama 3.3 70B) |

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/tickets` | Create a ticket (AI classifies it) |
| `GET` | `/api/tickets` | List all tickets |
| `PATCH` | `/api/tickets/:id` | Update status, assignee or department |
| `GET` | `/api/tickets/:id/comments` | List comments on a ticket |
| `POST` | `/api/tickets/:id/comments` | Add a comment |

## Run locally

```bash
git clone https://github.com/prathameshsawant6636/campusfix-ai.git
cd campusfix-ai
npm install
npx wrangler login
npx wrangler d1 migrations apply campusfix-db --local
npm run dev
```

Open http://localhost:5173

## Deploy

```bash
npx wrangler d1 migrations apply campusfix-db --remote
npm run deploy
```

## Roadmap

- [x] Admin dashboard with charts
- [ ] Student and admin login with roles
- [ ] Duplicate ticket detection with embeddings
- [ ] Email notifications on status change
- [ ] Image upload for tickets (Cloudflare R2)

## Author

**Prathamesh Sawant** · [GitHub](https://github.com/prathameshsawant6636)
## Architecture & Tech Stack

* **Frontend**: React + TypeScript + Vite (client-side image compression before upload)
* **Backend & AI**: Cloudflare Workers + Workers AI (Llama 3.3 70B for category & priority triage)
* **Database**: Cloudflare D1 (tickets, assignments, comments, and ticket image data)
## Local Development

```cmd
npm install
npx wrangler d1 migrations apply --local
npm run dev
```
## Interactive Walkthrough

<details>
<summary><strong>Click to view AI Triage & Urgency Examples</strong></summary>

* **Urgent deadline ticket** (*"Exam form last date is tomorrow"*) -> Automatically flagged with high/urgent priority for fast routing
* **Campus facility issue + photo** (*"Lab projector flickering"* + compressed image) -> Categorized cleanly with visual context attached
* **Department handoff** -> Assigned to the right owner and department (`IT`, `Accounts`, `Exam Cell`, `Hostel`, `Maintenance`, `Academics`) with live comment updates

</details>

<details>
<summary><strong>Click to view Local Setup & D1 Migration Commands</strong></summary>

```cmd
npm install
npx wrangler d1 migrations apply --local
npm run dev
```

</details>
## Cloudflare Workflow

![Cloudflare Workflow](docs/cloudflare-flow.svg)
