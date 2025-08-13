# Roadmap Vibe (Next.js)

A minimal, **drag-and-drop timeline** you can deploy to **Vercel** for planning your project activities. 
- Drag items to reschedule
- Drag to another lane (Deployment/QA/Development/Design/Strategy)
- Drag edges to change duration
- Add items via form
- Auto-saves to `localStorage`
- Import/Export JSON

## Local Run

```bash
npm install
npm run dev
```
Open http://localhost:3000

## Deploy to Vercel
1. Create a new GitHub repo and push this project.
2. Go to https://vercel.com → New Project → Import your repo → Deploy.
3. Done.

## Tech
- Next.js 14 (App Router)
- vis-timeline (no backend needed)
