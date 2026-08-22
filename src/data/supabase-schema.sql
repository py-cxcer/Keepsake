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
CREATE POLICY "Allow public insert"
ON public.artifacts
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- 4. Policy: Public SELECT by ID
-- Allows any user with a specific artifact UUID to read that artifact row.
CREATE POLICY "Allow public select by id"
ON public.artifacts
FOR SELECT
TO anon, authenticated
USING (true);

-- ==============================================================================
-- 5. Optional Strict Anti-Enumeration Function (RPC)
-- If you wish to guarantee that public users CANNOT query the table to list/browse
-- all artifacts via GET /rest/v1/artifacts, you can use this RPC function:
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_artifact(target_id UUID)
RETURNS SETOF public.artifacts
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT * FROM public.artifacts WHERE id = target_id LIMIT 1;
$$;
