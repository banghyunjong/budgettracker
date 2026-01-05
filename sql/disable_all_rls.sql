-- ============================================
-- 모든 가족 관련 테이블 RLS 완전 비활성화
-- ============================================

-- 1. families
ALTER TABLE public.families DISABLE ROW LEVEL SECURITY;

-- 2. family_members
ALTER TABLE public.family_members DISABLE ROW LEVEL SECURITY;

-- 3. recurring_items
ALTER TABLE public.recurring_items DISABLE ROW LEVEL SECURITY;

-- 4. monthly_budgets
ALTER TABLE public.monthly_budgets DISABLE ROW LEVEL SECURITY;

-- 5. installments
ALTER TABLE public.installments DISABLE ROW LEVEL SECURITY;

-- 6. categories
ALTER TABLE public.categories DISABLE ROW LEVEL SECURITY;

-- 7. transactions (이미 비활성화되어 있을 수 있음)
ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;

-- 8. users
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- 확인 쿼리 - 모두 false여야 함
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('families', 'family_members', 'recurring_items', 'monthly_budgets', 'installments', 'categories', 'transactions', 'users')
ORDER BY tablename;
