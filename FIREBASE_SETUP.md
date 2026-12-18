# Firebase setup (one-time, ~10 minutes)

The app keeps all Firebase credentials on the server. Visitors and the browser never
receive them. All reads/writes go through Next.js API routes using the Firebase Admin SDK.

## 1. Create the project
1. https://console.firebase.google.com → Add project.
2. **Build → Firestore Database → Create database** (production mode, pick a region).
3. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable.**
4. **Authentication → Users → Add user**: use your admin email (same as `ADMIN_EMAILS`/`INITIAL_ADMIN_EMAIL`) and a strong password. This is your dashboard login.
5. **Build → Storage → Get started.** (Cloud Storage for Firebase requires the pay-as-you-go **Blaze** plan since Oct 2024; it has a free monthly quota. Without it, image/CV uploads will fail but everything else works.)

## 2. Get credentials
- **Service account:** Project settings → Service accounts → *Generate new private key*. From the JSON copy `project_id`, `client_email`, `private_key`.
- **Web API key:** Project settings → General → *Web API Key*.
- **Bucket name:** Storage → Files (e.g. `my-project.firebasestorage.app`).

## 3. Deploy the security rules
```
npm i -g firebase-tools
firebase login
firebase use <project-id>
firebase deploy --only firestore:rules,storage
```
(or paste `firestore.rules` / `storage.rules` into the console Rules tabs).

## 4. Vercel environment variables (Project → Settings → Environment Variables)
| Variable | Value | Sensitive | Scopes |
|---|---|---|---|
| `FIREBASE_PROJECT_ID` | service account `project_id` | no | Production, Preview, Development |
| `FIREBASE_CLIENT_EMAIL` | service account `client_email` | yes | Production, Preview, Development |
| `FIREBASE_PRIVATE_KEY` | service account `private_key` (keep the `\n`s) | yes | Production, Preview, Development |
| `FIREBASE_API_KEY` | Web API key | yes | Production, Preview, Development |
| `FIREBASE_STORAGE_BUCKET` | bucket name | no | Production, Preview, Development |
| `ADMIN_EMAILS` | your admin email(s), comma separated | no | Production, Preview, Development |
| `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/`SMTP_USER`/`SMTP_PASS`/`CONTACT_NOTIFICATION_EMAIL` | already set for Production | SMTP_PASS yes | add Preview/Development if wanted |
| `NEXT_PUBLIC_SITE_URL` | `https://anfal-portfolio-jtvo.vercel.app` | no | Production |

Existing `INITIAL_ADMIN_*` and `ADMIN_SESSION_SECRET` can stay (used only when Firebase is not configured).
Redeploy after saving variables.

## 5. First run
Open the site once. The first request seeds Firestore with your existing portfolio content
(same ids, `create()` only, run-once marker `meta/seed-v1`) so nothing is overwritten or duplicated.
Then sign in at `/admin/login` with the Firebase Auth user from step 1.

Local check: `npx tsx scripts/check-firebase.ts` (needs the variables in `.env.local`).
