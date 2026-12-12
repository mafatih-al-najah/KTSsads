/*
# Split site analytics into page views (views_count) and unique visits (visits_count)

1. Tables & Columns
- `public.site_analytics` (singleton row `id = 1`)
  - `views_count` (bigint, incremented by +1 on every page view/navigation)
  - `visits_count` (bigint, incremented by +1 only once per distinct visitor_id)
  - Preserves `total_views` for backward compatibility and seeds `views_count` / `visits_count` from existing `total_views` if both are 0.
- `public.site_visitors`
  - `visitor_id` (text primary key, validated identifier from client localStorage)
  - `first_seen_at`, `last_seen_at` (timestamptz)

2. Security (RLS)
- `public.site_analytics`: RLS enabled; only the authenticated owner (`Sx97623@gmail.com`) can SELECT. Direct INSERT/UPDATE/DELETE revoked from `anon` and `authenticated`.
- `public.site_visitors`: RLS enabled; all direct table privileges revoked from `anon` and `authenticated` so visitors cannot read visitor logs.
- Public tracking RPCs (`increment_page_view`, `increment_visit`) use `SECURITY DEFINER` with locked `search_path = public` and return `void` so visitors cannot read counters or modify arbitrary rows.
*/

CREATE TABLE IF NOT EXISTS public.site_analytics (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  total_views bigint NOT NULL DEFAULT 0,
  views_count bigint NOT NULL DEFAULT 0,
  visits_count bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS total_views bigint NOT NULL DEFAULT 0;

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS views_count bigint NOT NULL DEFAULT 0;

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS visits_count bigint NOT NULL DEFAULT 0;

ALTER TABLE public.site_analytics
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

INSERT INTO public.site_analytics (id, total_views, views_count, visits_count)
VALUES (1, 0, 0, 0)
ON CONFLICT (id) DO NOTHING;

UPDATE public.site_analytics
SET
  views_count = CASE WHEN views_count = 0 AND total_views > 0 THEN total_views ELSE views_count END,
  visits_count = CASE WHEN visits_count = 0 AND total_views > 0 THEN total_views ELSE visits_count END,
  updated_at = now()
WHERE id = 1
  AND views_count = 0
  AND visits_count = 0
  AND total_views > 0;

CREATE TABLE IF NOT EXISTS public.site_visitors (
  visitor_id text PRIMARY KEY CHECK (visitor_id ~ '^[A-Za-z0-9_-]{8,128}$'),
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_visitors ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.site_visitors FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.site_analytics FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_analytics TO authenticated;

DROP POLICY IF EXISTS "owner_select_site_analytics" ON public.site_analytics;
CREATE POLICY "owner_select_site_analytics"
ON public.site_analytics FOR SELECT
TO authenticated
USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'sx97623@gmail.com');

CREATE OR REPLACE FUNCTION public.increment_page_view()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.site_analytics (id, total_views, views_count, visits_count, updated_at)
  VALUES (1, 1, 1, 0, now())
  ON CONFLICT (id) DO UPDATE
  SET
    views_count = public.site_analytics.views_count + 1,
    total_views = public.site_analytics.views_count + 1,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_visit(p_visitor_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_id text := NULLIF(btrim(p_visitor_id), '');
  v_inserted_id text;
BEGIN
  INSERT INTO public.site_analytics (id, total_views, views_count, visits_count, updated_at)
  VALUES (1, 0, 0, 0, now())
  ON CONFLICT (id) DO NOTHING;

  IF v_clean_id IS NULL THEN
    UPDATE public.site_analytics
    SET
      visits_count = public.site_analytics.visits_count + 1,
      updated_at = now()
    WHERE id = 1;
    RETURN;
  END IF;

  IF v_clean_id !~ '^[A-Za-z0-9_-]{8,128}$' THEN
    RAISE EXCEPTION 'Invalid visitor identifier';
  END IF;

  INSERT INTO public.site_visitors (visitor_id, first_seen_at, last_seen_at)
  VALUES (v_clean_id, now(), now())
  ON CONFLICT (visitor_id) DO NOTHING
  RETURNING visitor_id INTO v_inserted_id;

  IF v_inserted_id IS NOT NULL THEN
    UPDATE public.site_analytics
    SET
      visits_count = public.site_analytics.visits_count + 1,
      updated_at = now()
    WHERE id = 1;
  ELSE
    UPDATE public.site_visitors
    SET last_seen_at = now()
    WHERE visitor_id = v_clean_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_site_views()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.increment_page_view();
END;
$$;

REVOKE ALL ON FUNCTION public.increment_page_view() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_page_view() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.increment_visit(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_visit(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.increment_site_views() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_site_views() TO anon, authenticated;
