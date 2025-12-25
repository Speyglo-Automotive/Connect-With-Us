# GitHub Sign-In (local)

This project demonstrates a minimal GitHub OAuth sign-in flow.

Steps to run locally:

1. Register a new OAuth App in GitHub (Settings → Developer settings → OAuth Apps).
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/auth/callback`

2. Create a `.env` file in the project root with:

```
GITHUB_CLIENT_ID=your_client_id_here
GITHUB_CLIENT_SECRET=your_client_secret_here
SESSION_SECRET=some_long_random_value
PORT=3000
```

3. Install deps and start:

```bash
npm install
npm start
```

4. Open `http://localhost:3000` and click "Sign in with GitHub".

Notes:
- The app stores session data in memory (not for production).
- Keep your `GITHUB_CLIENT_SECRET` private.
