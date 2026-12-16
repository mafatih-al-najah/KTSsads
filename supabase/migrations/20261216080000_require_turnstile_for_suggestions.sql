/*
# Require Cloudflare Turnstile Verification via Edge Function for Suggestion Inserts

1. `public.suggestions`
- Revoke direct `INSERT` privileges from `anon` and `authenticated` roles so unverified clients cannot bypass Turnstile and insert directly into the table.
- Drop the permissive `public_insert_pending_suggestions` / `anon_insert_suggestions` RLS policies.
- Keep `SELECT`, column-restricted public voting `UPDATE`, and owner-only `UPDATE` / `DELETE` RLS policies and triggers completely intact.
- Only the `submit-suggestion` Supabase Edge Function (running with `service_role` after Cloudflare `siteverify` returns `success: true`) can insert new pending suggestions (`is_approved = false`).
*/

DO $$
BEGIN
  IF to_regclass('public.suggestions') IS NOT NULL THEN
    ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;

    REVOKE INSERT ON TABLE public.suggestions FROM PUBLIC, anon, authenticated;

    DROP POLICY IF EXISTS "public_insert_pending_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "anon_insert_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "authenticated_insert_suggestions" ON public.suggestions;
  END IF;
END
$$;
