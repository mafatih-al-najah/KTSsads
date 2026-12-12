/*
# Decouple unique visits (visits_count) and page views (views_count) via track_site_visit RPC

1. Table (`public.site_analytics`)
- Ensures singleton row (`id = 1`) has distinct `visits_count` and `views_count` columns.

2. RPCs
- `public.track_site_visit(is_new_visitor boolean DEFAULT false)`:
  - Unconditionally increments `views_count` by +1 on every call.
  - Increments `visits_count` by +1 ONLY when `is_new_visitor IS TRUE`.
- `public.increment_page_view()` / `public.increment_visit()`:
  - Independent single-purpose RPCs for decoupled increments.

3. Security (RLS)
- RLS remains enabled on `public.site_analytics`.
- Direct INSERT/UPDATE/DELETE is revoked from `PUBLIC`, `anon`, and `authenticated`.
- `SELECT` on `public.site_analytics` is strictly restricted to authenticated owner (`Sx97623@gmail.com`).
- Public visitors can only invoke the `void`-returning tracking RPCs.
*/

CREATE TABLE IF NOT EXISTS public.site_analytics (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  visits_count bigint NOT NULL DEFAULT 0,
  views_count bigint NOT NULL DEFAULT 0,
  total_views bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS visits_count bigint NOT NULL DEFAULT 0;

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS views_count bigint NOT NULL DEFAULT 0;

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS total_views bigint NOT NULL DEFAULT 0;

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

INSERT INTO public.site_analytics (id, visits_count, views_count, total_views)
VALUES (1, 0, 0, 0)
ON CONFLICT (id) DO NOTHING;

UPDATE public.site_analytics
SET
  views_count = CASE WHEN views_count = 0 AND total_views > 0 THEN total_views ELSE views_count END,
  updated_at = now()
WHERE id = 1
  AND views_count = 0
  AND total_views > 0;

ALTER TABLE public.site_analytics ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.site_analytics FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_analytics TO authenticated;

DROP POLICY IF EXISTS "owner_select_site_analytics" ON public.site_analytics;
CREATE POLICY "owner_select_site_analytics"
ON public.site_analytics FOR SELECT
TO authenticated
USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com');

CREATE OR REPLACE FUNCTION public.track_site_visit(is_new_visitor boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.site_analytics (id, visits_count, views_count, total_views, updated_at)
  VALUES (
    1,
    CASE WHEN is_new_visitor IS TRUE THEN 1 ELSE 0 END,
    1,
    1,
    now()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    views_count = public.site_analytics.views_count + 1,
    total_views = public.site_analytics.views_count + 1,
    visits_count = CASE
      WHEN is_new_visitor IS TRUE THEN public.site_analytics.visits_count + 1
      ELSE public.site_analytics.visits_count
    END,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_page_view()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.track_site_visit(false);
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_visit(p_visitor_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.site_analytics (id, visits_count, views_count, total_views, updated_at)
  VALUES (1, 1, 0, 0, now())
  ON CONFLICT (id) DO UPDATE
  SET
    visits_count = public.site_analytics.visits_count + 1,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.track_site_visit(boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_site_visit(boolean) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.increment_page_view() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_page_view() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.increment_visit(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_visit(text) TO anon, authenticated;
