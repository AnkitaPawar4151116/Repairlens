import httpx

# One shared client for Supabase and AI calls.
http = httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=10.0))
