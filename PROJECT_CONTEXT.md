# OTT App – Master Project Context

**Use this file when starting a new chat:** paste it (or the relevant sections) so the AI understands the project without reading all source code.

---

## 1. What This Project Is

**ott-app** is a **React Native (Expo)** mobile app that works like a small **streaming/OTT (Over-The-Top) platform**:

- **Users** sign in, browse movies, watch video (with region/subscription rules), use search, watchlist, and profile.
- **Admins** have a separate area to manage content and plans (partially built).
- **Backend:** Supabase (auth, Postgres, storage for posters/videos).

**Stack:** Expo SDK 54, expo-router (file-based routing), React 19, Supabase JS client, expo-av (video), AsyncStorage for session persistence (non-web).

---

## 2. App Structure (Expo Router)

```
app/
├── _layout.tsx              # Root: Supabase auth listener, PASSWORD_RECOVERY → resetpassword
├── index.tsx               # Entry: check session → login or role-based redirect (admin/user)
├── (auth)/                 # Auth group (Stack, no header)
│   ├── _layout.tsx
│   ├── login.tsx
│   ├── register.tsx
│   ├── forgotpassword.tsx
│   └── resetpassword.tsx
├── (user)/                 # Logged-in viewers
│   ├── _layout.tsx         # Stack (fade), session check, loading
│   ├── (tabs)/             # Bottom tab bar (Home, Search, Watchlist, Profile)
│   │   ├── _layout.tsx     # Tabs, fade animation, dark theme
│   │   ├── home.tsx
│   │   ├── search.tsx
│   │   ├── watchlist.tsx
│   │   └── profile.tsx
│   ├── moviedetails.tsx    # Stack screen
│   ├── player.tsx          # Video playback (expo-av)
│   └── subscription.tsx    # Stack screen (stub)
└── (admin)/                # Admin-only (Stack)
    ├── _layout.tsx         # Validates role === "admin"
    ├── dashboard.tsx
    ├── upload.tsx          # Stub
    ├── managecontent.tsx   # Stub
    └── manageplans.tsx     # Stub
```

**Navigation:** After login, `users.role` decides redirect: `admin` → `/(admin)/dashboard`, else → `/(user)/home`. User area uses **bottom tabs** (Home, Search, Watchlist, Profile) with **fade** transition; Movie details, Player, Subscription are **Stack** screens on top.

---

## 3. Data Model (Supabase)

- **users** – `id` (auth), `email`, `role` (`admin` | user), `preferred_genres[]`, `preferred_region`, `preferred_language` (or similar), `subscription_status`, `subscription_type`, `subscription_end_date`, `failed_attempts`, `lock_until`.
- **movies** – `id`, `title`, `description`, `genre[]`, `region[]`, `languages[]` (optional), `expiry_date`, `release_date`, `duration`, `poster_url`, `video_url`, `subscription_type` (`free` | `premium`), `view_count`.
- **watchlist** – `user_id`, `movie_id`.
- **watch_history** – `user_id`, `movie_id`, `last_position` (unique on user_id, movie_id).
- **RPC:** `increment_view_count(movie_id_param)` – called after 30s of playback to count a view.

**Env:** `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Supabase client: `services/supabase.ts` (AsyncStorage for non-web).

---

## 4. What Is Implemented

| Area | Status | Notes |
|------|--------|--------|
| **Auth** | Done | Login, Register (with genre/language/region preferences), Forgot/Reset password. Login: 3 failed attempts → 10 min lock (`failed_attempts`, `lock_until` in `users`). |
| **Root/Index** | Done | Session check; redirect by role; password recovery listener. |
| **User – Home** | Done | Sections: Continue Watching, Recommended, New Releases, Leaving Soon. Uses `preferred_region`, `expiry_date`, genres. |
| **User – Search** | Done | Case-insensitive partial title (`.ilike`), genre + language filters (AND). Live search (debounce 400ms), no “Search”/“Apply” click. Empty input = “Movies available” (default content). Loading, error, no-results, subscription badge. |
| **User – Watchlist** | Done | List from `watchlist` + `movies`, remove item, tap → moviedetails. Refreshes on focus. |
| **User – Profile** | Done | Email, role, subscription; Logout. |
| **Movie details** | Done | Play/Resume, Add to Watchlist. Access: not expired, region allowed, subscription (free or active premium). Else → subscription screen. |
| **Player** | Done | expo-av Video, resume from `watch_history`, save progress (every 5s + on pause), 30s view count, clear history at ~95% completion. |
| **Subscription screen** | Stub | Only placeholder UI. |
| **Admin – Dashboard** | Basic | Session check, logout. No links to upload/manage yet. |
| **Admin – Upload / Manage content / Manage plans** | Stubs | Placeholder screens only. |

**UI:** Dark theme (`#0f0f0f` bg), accent `#E50914`, premium badge amber. Shared patterns: poster cards, LinearGradient, StyleSheet in same file.

---

## 5. What Is NOT Done (TODO)

- **Subscription screen** – Real UI and flow (show plans, upgrade, maybe payment).
- **Admin – Upload** – Form to add movies (title, genre, region, languages, expiry, poster_url, video_url, subscription_type, etc.) and upload assets.
- **Admin – Manage content** – List/edit/delete movies (and possibly expiry, availability).
- **Admin – Manage plans** – CRUD for subscription plans (e.g. name, type, duration, price if any).
- **Dashboard links** – From admin dashboard, navigate to Upload, Manage content, Manage plans.
- **Optional:** `movies.languages` in DB if not present (search already supports it client-side); RLS policies if not already set; error handling/retry consistency.

---

## 6. Conventions & Tips

- **Paths:** User routes `/(user)/home`, `/(user)/search`, `/(user)/watchlist`, `/(user)/profile`, `/(user)/moviedetails`, `/(user)/player`, `/(user)/subscription`. Auth `/(auth)/login`, etc. Admin `/(admin)/dashboard`, etc.
- **Services:** Single Supabase client from `services/supabase.ts`. No other API layer.
- **Validation:** `utils/validation.ts` – `validateEmail`, `validatePasswordStrength` (used in auth).
- **Constants:** Register uses `GENRES`, `LANGUAGES`, `REGIONS` arrays; search uses same genre/language lists.
- **Styling:** Inline or StyleSheet in same file; no global theme file in use for these screens.

---

## 7. How to Run

- `npm install` then `npx expo start` (or `npm run start`).
- Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (e.g. `.env` or env vars).
- Supabase project needs: `users` table (synced with auth), `movies`, `watchlist`, `watch_history`, and RPC `increment_view_count` as used in the player.

---

## 8. Quick Reference for AI

- **Add a feature:** Follow existing patterns (session check in layouts, `router.replace`/`router.push`, Supabase from `services/supabase.ts`).
- **New user screen:** Under `app/(user)/` (or `(tabs)` if it should be a tab). Use `router.push("/(user)/moviedetails", { params: { id } })` style for params.
- **New admin screen:** Under `app/(admin)/`, ensure `(admin)/_layout.tsx` role check stays.
- **Search behavior:** Debounced input, genre/language filters applied automatically (AND). Default content when query and filters are empty.
- **Video:** expo-av in `player.tsx`; progress in `watch_history`; view count via RPC after 30s.

End of context. Use this file to onboard any new chat to the project.
