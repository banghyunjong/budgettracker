-- ============================================
-- 임시 해결책: RLS 비활성화 후 테스트
-- ============================================
-- 주의: 프로덕션 환경에서는 사용하지 마세요!
-- 개발/테스트 목적으로만 사용

-- 1. family_members RLS 임시 비활성화
ALTER TABLE public.family_members DISABLE ROW LEVEL SECURITY;

-- 2. families RLS 임시 비활성화
ALTER TABLE public.families DISABLE ROW LEVEL SECURITY;

-- ============================================
-- 테스트 후 다시 활성화하려면:
-- ============================================
-- ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
