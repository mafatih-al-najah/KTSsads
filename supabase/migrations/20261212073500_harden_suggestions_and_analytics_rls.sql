/*
# Harden Row Level Security (RLS) for suggestions and site_analytics

1. `public.suggestions`
- Enable RLS and revoke overly broad table privileges.
- `SELECT`:
  - `anon`: only `is_approved = true` rows are visible.
  - `authenticated`: `is_approved = true` rows, or all rows if JWT email matches owner (`sx97623@gmail.com`).
- `INSERT`:
  - `anon`, `authenticated`: allowed only with `is_approved = false`, `likes_count = 0`, `dislikes_count = 0`.
- `UPDATE`:
  - `anon`: column-restricted to `(likes_count, dislikes_count)` only on `is_approved = true` rows (for public voting).
  - `authenticated`: full update restricted strictly to owner (`sx97623@gmail.com`), backed by a BEFORE UPDATE trigger preventing non-owners from changing `is_approved`, `content`, `author_name`, `id`, or `created_at`.
- `DELETE`:
  - Restricted strictly to authenticated owner (`sx97623@gmail.com`).

2. `public.site_analytics`
- Re-enforces RLS with `SELECT` strictly restricted to authenticated owner (`sx97623@gmail.com`), and revokes direct `INSERT`, `UPDATE`, `DELETE` from `anon` and `authenticated`.
*/

DO $$
BEGIN
  IF to_regclass('public.suggestions') IS NOT NULL THEN
    ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;

    REVOKE ALL ON TABLE public.suggestions FROM PUBLIC, anon, authenticated;
    GRANT SELECT, INSERT ON TABLE public.suggestions TO anon, authenticated;
    GRANT UPDATE (likes_count, dislikes_count) ON TABLE public.suggestions TO anon;
    GRANT UPDATE, DELETE ON TABLE public.suggestions TO authenticated;

    DROP POLICY IF EXISTS "public_read_approved_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "anon_read_approved_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "authenticated_read_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "owner_read_all_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "public_insert_pending_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "anon_insert_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "anon_vote_approved_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "owner_update_suggestions" ON public.suggestions;
    DROP POLICY IF EXISTS "owner_delete_suggestions" ON public.suggestions;

    CREATE POLICY "anon_read_approved_suggestions"
    ON public.suggestions FOR SELECT
    TO anon
    USING (is_approved = true);

    CREATE POLICY "authenticated_read_suggestions"
    ON public.suggestions FOR SELECT
    TO authenticated
    USING (
      is_approved = true
      OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com'
    );

    CREATE POLICY "public_insert_pending_suggestions"
    ON public.suggestions FOR INSERT
    TO anon, authenticated
    WITH CHECK (
      is_approved = false
      AND coalesce(likes_count, 0) = 0
      AND coalesce(dislikes_count, 0) = 0
    );

    CREATE POLICY "anon_vote_approved_suggestions"
    ON public.suggestions FOR UPDATE
    TO anon
    USING (is_approved = true)
    WITH CHECK (
      is_approved = true
      AND likes_count >= 0
      AND dislikes_count >= 0
    );

    CREATE POLICY "owner_update_suggestions"
    ON public.suggestions FOR UPDATE
    TO authenticated
    USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com')
    WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com');

    CREATE POLICY "owner_delete_suggestions"
    ON public.suggestions FOR DELETE
    TO authenticated
    USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com');
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.enforce_suggestion_update_security()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
BEGIN
  IF v_email = 'sx97623@gmail.com' OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF OLD.is_approved IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Only approved suggestions can be voted on';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.content IS DISTINCT FROM OLD.content
     OR NEW.author_name IS DISTINCT FROM OLD.author_name
     OR NEW.is_approved IS DISTINCT FROM OLD.is_approved
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Unauthorized modification of suggestion fields';
  END IF;

  IF NEW.likes_count < 0 OR NEW.dislikes_count < 0 THEN
    RAISE EXCEPTION 'Vote counts cannot be negative';
  END IF;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.suggestions') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_enforce_suggestion_update_security ON public.suggestions;
    CREATE TRIGGER trg_enforce_suggestion_update_security
    BEFORE UPDATE ON public.suggestions
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_suggestion_update_security();
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.site_analytics') IS NOT NULL THEN
    ALTER TABLE public.site_analytics ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON TABLE public.site_analytics FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.site_analytics TO authenticated;

    DROP POLICY IF EXISTS "owner_select_site_analytics" ON public.site_analytics;
    CREATE POLICY "owner_select_site_analytics"
    ON public.site_analytics FOR SELECT
    TO authenticated
    USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com');
  END IF;
END
$$;
