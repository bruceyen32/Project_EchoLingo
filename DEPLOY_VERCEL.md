# Deploy to Vercel (quick guide)

1. Prerequisites

- You have a Vercel account and Git repo connected (GitHub/GitLab/Bitbucket).
- Node & npm installed locally.

2. Build & deploy (interactive)

```bash
npm install
npm run build
# first-time interactive deploy (you'll be prompted to login/confirm)
npx vercel
```

3. Non-interactive deploy using a Vercel Token

- Create a Vercel token: https://vercel.com/account/tokens
- In your shell (or CI), set `VERCEL_TOKEN` env var.

```bash
export VERCEL_TOKEN=your_token_here
npx vercel --prod --token $VERCEL_TOKEN
```

4. Recommended Vercel project settings

- Build Command: `npm run build` (or `vite build` to skip server bundling)
- Output Directory: `dist`
- Environment variables: add any Firebase keys or secrets in the Vercel Dashboard (Project -> Settings -> Environment Variables).

5. Notes about Firebase config

- `src/lib/firebase.ts` currently imports `firebase-applet-config.json`. For security, prefer using platform environment variables and `import.meta.env.VITE_*` in the client.
- If you keep `firebase-applet-config.json`, ensure it does not contain secrets with broad privileges.

6. Optional: I can update the project to read Firebase config from `VITE_*` env vars and add a sample `.env` file.
