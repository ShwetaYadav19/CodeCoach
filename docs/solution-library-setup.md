# Solution Library setup

The public practice flow remains available without signing in. Google sign-in is only required to save and retrieve personal solutions.

## 1. Create Supabase project and enable Google

1. Create a project at https://supabase.com/dashboard.
2. In Authentication → Providers, enable Google and configure the Google OAuth client ID and secret.\n3. In the Google Cloud OAuth client, add the Supabase callback URL shown in the Supabase Google provider settings as an authorized redirect URI.\n4. In Authentication → URL Configuration, set the Site URL to your GitHub Pages URL.
3. In Authentication → URL Configuration, add the deployed GitHub Pages URL to the allowed redirect URLs (for example, https://shwetayadav19.github.io/CodeCoach/).
4. Copy the Project URL and anon/public key from Project Settings → API.

## 2. Configure frontend build variables

Set these GitHub Actions repository variables (not secrets; the anon key is designed for browser use when RLS and server-side authorization are correctly enforced):
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY
- VITE_API_BASE_URL (existing Cloudflare Worker URL)

Never put the Supabase service-role key in the frontend or Worker.

## 3. Create Cloudflare D1 database

Create a D1 database named codecoach-db, then run:
```bash
wrangler d1 execute codecoach-db --remote --file=cloudflare/migrations/0001_solutions.sql
```
Bind that database to the Worker using the binding name DB.

## 4. Configure Worker variables

Add these Worker variables:
- SUPABASE_URL
- SUPABASE_ANON_KEY

Keep OPENAI_API_KEY and ONLINECOMPILER_API_KEY as Worker secrets. Bind D1 as DB.

The Worker verifies every bearer token by calling Supabase Auth's /auth/v1/user endpoint. It derives owner_id from that verified response; it never trusts a user ID sent by the browser. Solution reads and writes are always scoped to that verified owner.

## 5. Deploy

Deploy the updated cloudflare/worker.js script and rebuild/redeploy the frontend through GitHub Actions. Test with two different Google accounts to confirm each account sees only its own saved solutions.

## Data behavior

Every Save action creates a new attempt; previous attempts are retained. The API currently returns the latest 200 attempts per account. Public problem parsing and code execution remain unauthenticated as before.
