-- Drop the existing admin-only delete policy
DROP POLICY IF EXISTS "Admins can delete lembur records" ON public.lembur_posko;

-- Create new policy allowing all authenticated users to delete
CREATE POLICY "Authenticated users can delete lembur records"
ON public.lembur_posko
FOR DELETE
TO authenticated
USING (true);