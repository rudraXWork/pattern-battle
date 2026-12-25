# Sign-in and verification

The public landing page is at `/`. Sign-in, registration and password recovery use `/login`. Guest practice works without mail or social credentials.

## Local email tests

Use a disposable local database. Set `MAIL_MODE=local` in the root `.env`, start Docker Desktop, then run `docker compose --profile mail up -d mailpit` and restart the app. If the preview mailbox is already running on these ports, use it directly.

Open [the app](http://127.0.0.1:5173/) and [Mailpit](http://127.0.0.1:18025/) on the same Mac. Register with a test address, copy the six-digit code from Mailpit and finish registration. Test password recovery using **Forgot your password?**. No messages leave the machine. Anyone with access to Mailpit can read reset codes. Keep this setup private and never connect it to production accounts.

## Real email

Set `MAIL_MODE=resend`, `RESEND_API_KEY` and `MAIL_FROM` in the backend environment. Use a sender on a [verified Resend domain](https://resend.com/domains). Restart the backend. Production ignores local capture mode. Password resets invalidate all prior sessions. Codes expire after ten minutes, allow five guesses and can be resent after a minute.

## Google and GitHub

Register a [Google web OAuth client](https://console.cloud.google.com/auth/clients) and a [GitHub OAuth app](https://github.com/settings/developers). Set `APP_ORIGIN=http://127.0.0.1:5173` with no trailing slash. Use exactly that hostname in the browser, including during the callback.

| Provider | Authorized callback URL | Server variables |
| --- | --- | --- |
| Google | `http://127.0.0.1:5173/api/auth/google/callback` | `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` |
| GitHub | `http://127.0.0.1:5173/api/auth/github/callback` | `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` |

For deployment replace the local origin in both callbacks with your HTTPS origin and proxy `/api` to Express, as Vite does locally. Keep credentials in server-only environment variables. Do not commit them or prefix them with `VITE_`.

The first sign-in through a provider needs a verified email and a separate email code before a new account is created or an existing verified account is linked. Google must return a verified email and GitHub must return a verified primary email. Existing password accounts created before verification can still sign in with their password. To link an older account, first reset its password by email. Later sign-ins use the linked provider ID.

Run `node --env-file-if-exists=.env --test backend/test/integration/auth.test.js` against a test database. This captures mail and simulates provider identity responses. Validate each provider with a real test account after configuring credentials.
