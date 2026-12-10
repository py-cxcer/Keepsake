-- ==============================================================================
-- Keepsake: Supabase Database Schema & Row Level Security (RLS) Policies
-- ==============================================================================

-- 1. Create the artifacts table
CREATE TABLE IF NOT EXISTS public.artifacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    format TEXT NOT NULL,
    content JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    opened_at TIMESTAMPTZ
);

-- Add index on primary key (automatic) and created_at for performance
CREATE INDEX IF NOT EXISTS idx_artifacts_created_at ON public.artifacts (created_at DESC);

-- 2. Enable Row Level Security (RLS)
-- By default, enabling RLS denies ALL operations (SELECT, INSERT, UPDATE, DELETE)
-- until explicit policies are added.
ALTER TABLE public.artifacts ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Public INSERT
-- Allows any anonymous or authenticated user to create a new keepsake artifact.
DROP POLICY IF EXISTS "Allow public insert" ON public.artifacts;
CREATE POLICY "Allow public insert"
ON public.artifacts
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- 4. Read one artifact by ID
-- There is no SELECT policy, so the table cannot be listed or browsed. Reading
-- goes through this function, which needs the artifact's UUID.
CREATE OR REPLACE FUNCTION public.get_artifact(target_id UUID)
RETURNS SETOF public.artifacts
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT * FROM public.artifacts WHERE id = target_id LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_artifact(UUID) TO anon, authenticated;

-- 5. Remove the old policy that allowed listing every row.
-- On an existing database, run this only after the updated Netlify functions
-- are deployed: the previous functions stop working without it.
DROP POLICY IF EXISTS "Allow public select by id" ON public.artifacts;

-- 6. Short links
-- Share links carry this 10-character code instead of the UUID. Until this has
-- been run, new links keep using the UUID.
ALTER TABLE public.artifacts ADD COLUMN IF NOT EXISTS short_code TEXT UNIQUE;

CREATE OR REPLACE FUNCTION public.get_artifact_by_code(target_code TEXT)
RETURNS SETOF public.artifacts
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT * FROM public.artifacts WHERE short_code = target_code LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_artifact_by_code(TEXT) TO anon, authenticated;

-- Make the API see the new column and function straight away
NOTIFY pgrst, 'reload schema';
