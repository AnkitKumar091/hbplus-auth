# HBPlus Auth

Cross-platform app (Android / iOS / Web) built with **React Native (Expo) + React Native Web** that signs users in with **Google OAuth** and allows access **only to users from a specified email domain** (default: `@hbplus.fit`).

**Live demo:** https://taupe-cascaron-366a5b.netlify.app/

## Features

- Google Sign-In (OAuth 2.0) via Supabase Auth
- Email domain validation (client check + database trigger)
- Protected Dashboard, with redirect to Login when not authenticated
- Logout, loading state, and error handling
- Role-based access (Admin / User); admins see a list of all users
- User data stored in a `profiles` table in Supabase (Postgres)
- Responsive UI, same codebase for mobile and web

## Tech Stack

React Native (Expo), React Native Web, expo-router, TypeScript, Supabase (Auth + Postgres + RLS), Google OAuth 2.0, Netlify

## Folder Structure

```
app/
  _layout.tsx      # auth gate (route protection)
  login.tsx        # login page
  index.tsx        # dashboard (protected)
src/
  context/AuthContext.tsx   # session, profile, sign-in/out logic
  lib/supabase.ts           # Supabase client + token storage
  lib/domain.ts             # allowed domain config + validation
public/_redirects           # SPA fallback for Netlify
```

## Setup

1. **Clone and install**
   ```bash
   git clone https://github.com/AnkitKumar091/hbplus-auth.git
   cd hbplus-auth
   npm install
   ```
2. **Environment variables:** copy `.env.example` to `.env` and fill in:
   ```
   EXPO_PUBLIC_SUPABASE_URL=
   EXPO_PUBLIC_SUPABASE_ANON_KEY=
   EXPO_PUBLIC_ALLOWED_DOMAIN=hbplus.fit
   ```
3. **Supabase:** create a project, then run the SQL from `supabase/schema.sql` in the SQL Editor (profiles table, RLS policies, domain trigger).
4. **Google OAuth:** in Google Cloud Console create an OAuth client (Web application). Add this authorized redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`
   Then enable the Google provider in Supabase (Authentication → Providers) with the Client ID and Secret.
5. **Redirect URLs** (Supabase → Authentication → URL Configuration): add `http://localhost:8081`, your Netlify URL, `hbplus://**` and `exp://**`.
6. **Run**
   ```bash
   npx expo start --web      # browser
   npx expo start            # scan QR with Expo Go (Android/iOS)
   ```

To make a user an admin:
```sql
update public.profiles set role = 'admin' where email = 'you@hbplus.fit';
```

## Authentication Flow

1. User taps **Login with Google**; a loading state is shown.
2. App starts the Supabase OAuth flow; Google shows the account chooser (restricted to the allowed domain via the `hd` hint).
3. Google redirects back to Supabase, which creates the session (access + refresh token).
4. The app checks the email domain. If it does not match, the user is signed out immediately and sees: *"Access restricted. Please login using your official domain email."*
5. If it matches, the profile (including role) is loaded from the database and the user is sent to the Dashboard.
6. Logout clears the session and returns to Login.

## How Domain Restriction Works

Restriction is enforced in layers:

1. **Google `hd` parameter:** a UX hint that pre-selects the organisation's accounts. It is *not* a security control, as it can be bypassed.
2. **Client-side check** (`src/lib/domain.ts`): `email.endsWith('@hbplus.fit')`. Gives a friendly error message and signs the user out.
3. **Database trigger (real enforcement):** a Postgres trigger on `auth.users` rejects any signup whose email is not `@hbplus.fit`, so a user from another domain is never created, even if the frontend is bypassed.

## Security

- **Protected routes:** a root layout gate redirects unauthenticated users to `/login`, and logged-in users away from it. Direct URL access without a session is not possible.
- **Token handling:** sessions are managed by Supabase (stored in AsyncStorage on mobile and browser storage on web), with auto-refresh and cleanup on logout. Only the public (publishable) key is used in the client; no secret keys are in the repo.
- **Roles:** the role comes from the database, not the client. Row Level Security lets users read only their own profile; admins can read all.

## Screenshots

| Login | Access restricted | Dashboard (user) |
|---|---|---|
| ![](screenshots/login.png.png) | ![](screenshots/restricted..png.png) | ![](screenshots/user.png.png) |

| Admin panel | Mobile | profiles table |
|---|---|---|
| ![](screenshots/admin.png.png) | ![](screenshots/mobile.png.png) | ![](screenshots/db.png.png) |

## Deployment

Deployed on Netlify. Build command: `npx expo export -p web`, publish directory: `dist`. Environment variables are set in the Netlify dashboard.

## Notes for Reviewers

- Google may show a "Google hasn't verified this app" screen. Choose **Advanced → Continue**.
- The allowed flow was verified with a temporary domain override during development; use any `@hbplus.fit` account to log in.