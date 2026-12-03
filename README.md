# NISHA & CO. — Premium Service Booking

A complete booking platform for Nisha's home cooking & makeup services:
Next.js 16 · TypeScript · Tailwind CSS 4 · Supabase (Postgres + Auth + RLS).

## Features

- **Public site** — editorial homepage, services, how-it-works, about, FAQ, contact, WhatsApp CTAs.
- **Customer auth** — email/password sign-up and sign-in with a persistent session; registration collects a 10-digit phone number without OTP; profiles, saved addresses, booking history.
- **Booking flow** — service → details → address → live date/time slots → review → submit as **PENDING**.
- **Availability engine** — weekly hours, slot intervals, blocked dates/slots, pending-hold expiry, overlap prevention via a transactional `create_booking` RPC.
- **Pricing** — service prices set by admin (blank = "on request"), travel charges (fixed / area-based / manual / TBC), per-booking manual overrides.
- **WhatsApp** — prefilled booking notification (`wa.me/919884443604`) on the success screen + status notifications from admin. Upgrade path: WhatsApp Business Cloud API (modular — see `src/lib/whatsapp.ts`).
- **Admin dashboard** — overview stats, booking accept/reject/reschedule/cancel/complete, pricing & notes, payments (cash), availability management, service CRUD, travel settings.
- **Payments** — cash-only tracking; only completed + paid bookings count as revenue.

## Setup

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/0001_init.sql` (creates tables, RLS, RPCs, seed services).
3. **Authentication → Providers → Email**: enable email/password sign-in and turn **Confirm email** off if new customers should be signed in immediately after registration. Phone/SMS authentication is not used. With email confirmation disabled, Supabase returns a session at sign-up and the app signs the customer in automatically.
4. **Authentication → URL Configuration**: set the Site URL to `http://localhost:3000` and allow `http://localhost:3000/auth/callback` as a redirect URL for email confirmation.
5. **Authentication → Users → Add user**: create Nisha's admin account (email + password), then run in SQL Editor:
   ```sql
   update public.profiles set role = 'admin', full_name = 'Nisha' where email = 'nisha@example.com';
   ```
6. Copy **Project Settings → API** keys.

### 2. Environment

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...        # server-only, never expose
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Run

```bash
npm install
npm run dev        # http://localhost:3000
```

> Note: the project lives in a folder containing `&` ("Nisha & co"), which breaks npm's
> cmd-based scripts on Windows. If `npm run dev` fails, run:
> `node node_modules/next/dist/bin/next dev`

## Routes

| Route | Purpose |
|---|---|
| `/` | Homepage |
| `/services` | Service catalog |
| `/book` | Booking wizard (login required) |
| `/auth/login` | Customer email/password login and sign-up |
| `/dashboard` | Customer bookings, addresses |
| `/admin/login` | Nisha's admin login |
| `/admin` | Overview, bookings, availability, services, payments, settings |

## Booking status flow

`PENDING → CONFIRMED → COMPLETED` (or `REJECTED` / `CANCELLED` / `EXPIRED`).
Pending requests hold the slot for `hold_duration_hours` (default 24h); expired holds release
the slot automatically via `expire_stale_holds()`.

## Going to production (Vercel)

1. Push to GitHub, import in Vercel.
2. Add the four env vars above.
3. Update `NEXT_PUBLIC_SITE_URL` to the production domain and re-run the SQL migration's
   auth redirect settings (Supabase → Authentication → URL Configuration).
