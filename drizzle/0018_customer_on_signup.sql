INSERT INTO public.customers (auth_user_id, name, email, created_at)
SELECT id, name, lower(email), "createdAt" FROM neon_auth."user"
ON CONFLICT (auth_user_id) DO NOTHING;
