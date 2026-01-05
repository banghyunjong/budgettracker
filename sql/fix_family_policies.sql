-- ============================================
-- RLS 정책 완전 재설정 (무한 재귀 해결)
-- ============================================

-- 모든 정책 삭제
DROP POLICY IF EXISTS "Family members can view members" ON public.family_members;
DROP POLICY IF EXISTS "Admins can manage members" ON public.family_members;
DROP POLICY IF EXISTS "Family creators can add members" ON public.family_members;
DROP POLICY IF EXISTS "Family creators can update members" ON public.family_members;
DROP POLICY IF EXISTS "Family creators can delete members" ON public.family_members;

-- SELECT: users 테이블의 family_id 사용 (재귀 방지)
CREATE POLICY "Family members can view members"
ON public.family_members FOR SELECT
TO authenticated
USING (
    family_id IN (
        SELECT family_id FROM public.users WHERE id = auth.uid() AND family_id IS NOT NULL
    )
);

-- INSERT: 가족 생성자만 가능
CREATE POLICY "Family creators can add members"
ON public.family_members FOR INSERT
TO authenticated
WITH CHECK (
    family_id IN (
        SELECT id FROM public.families WHERE created_by = auth.uid()
    )
);

-- UPDATE: 가족 생성자만 가능
CREATE POLICY "Family creators can update members"
ON public.family_members FOR UPDATE
TO authenticated
USING (
    family_id IN (
        SELECT id FROM public.families WHERE created_by = auth.uid()
    )
);

-- DELETE: 가족 생성자만 가능
CREATE POLICY "Family creators can delete members"
ON public.family_members FOR DELETE
TO authenticated
USING (
    family_id IN (
        SELECT id FROM public.families WHERE created_by = auth.uid()
    )
);
