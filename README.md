# Purna CRM

A black-and-orange, animated sales CRM (React + Vite + Supabase) with role-based team access.

## Pages
- **Overview**: open pipeline, revenue won, leads, calls today, pipeline by stage, next calls, newest leads, up-next tasks and recent activity.
- **Leads**: smart views (saved filters) with counts. Search, plus filters by lead stage, source, date added, deals, next step and minimum deal value.
- **Pipeline**: drag-and-drop board. Dropping a deal into a *Won* status asks for the payment (paid upfront and method), then celebrates.
- **Calls & Calendar**: month calendar, selected-day panel, upcoming calls, call history and show-up rate. Can invite the lead and a guest.
- **Tasks & Follow-ups**: filter chips, priorities, and a "Needs a follow-up" list of leads with no next step.
- **Marketing Analytics**: new leads per week, ad spend, cost per lead, conversion, lead sources and campaigns.
- **Revenue**: monthly goal, revenue by month, weighted forecast, top clients and won deals.
- **Integrations**: CSV import and export of leads and deals, full JSON backup and restore, and app cards.
- **Team** (admin only): invite-only member list, roles, and a sign-up link.
- **Settings**: edit pipeline statuses (Active/Won/Lost), lead stages and sources, with colours. Also login details and "Start fresh".

## Roles
| Role | Sees |
|---|---|
| Admin | Everything |
| Setter | Leads, Calls & Calendar, Tasks |
| Closer | Leads, Pipeline, Calls & Calendar, Tasks, Revenue |
| Media buyer | Marketing (edit), Leads (view only) |
| Client | Overview, Pipeline, Marketing, Revenue (view only; no emails or phones) |

Row Level Security in Supabase enforces all of this; the UI only mirrors it.

## Run locally
```bash
npm install
npm run dev
```
`src/config.js` points to the Supabase project. You can override it with `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` and `VITE_CRM_NAME`. Only use the **publishable** key, never the service-role key.

## Supabase setup (already applied to the Purna CRM project)
Run these in the SQL editor, in order: `supabase/schema.sql`, `wins.sql`, `calendar.sql`, `hardening.sql`.

1. **First admin**: `schema.sql` seeds one admin email into `members`. To change it:
   `update members set email = 'you@example.com' where role = 'admin';`
   Then open `/login#setup` and create your account with that email.
2. **Auth URLs**: in Authentication → URL Configuration, set the Site URL to your deployed URL. Add `http://localhost:5173/**` and `https://<your-domain>/**` as redirect URLs.
3. **Discord win alerts** (optional): see the comments in `supabase/wins.sql`. You set the Make webhook URL in the `win_alerts` table.
4. **Google Calendar sync** (optional): follow `supabase/calendar-make-setup.md`.

## Deploy
Vercel works as-is. `vercel.json` rewrites every route to `index.html`, so deep links work.
