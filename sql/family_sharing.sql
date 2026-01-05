-- ============================================
-- 가족 공유 가계부 데이터베이스 스키마
-- ============================================

-- 1. families 테이블 생성
CREATE TABLE IF NOT EXISTS public.families (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. family_members 테이블 생성
CREATE TABLE IF NOT EXISTS public.family_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(family_id, user_id)
);

-- 3. users 테이블에 family_id 컬럼 추가 (이미 있다면 건너뜀)
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES public.families(id);

-- 4. 기존 RLS 정책 삭제 (컬럼 변경 전)
DROP POLICY IF EXISTS "Users can crud their own recurring items" ON public.recurring_items;
DROP POLICY IF EXISTS "Users can manage their own recurring items" ON public.recurring_items;
DROP POLICY IF EXISTS "Users can view their own recurring items" ON public.recurring_items;
DROP POLICY IF EXISTS "Users can insert recurring items" ON public.recurring_items;
DROP POLICY IF EXISTS "Users can update recurring items" ON public.recurring_items;
DROP POLICY IF EXISTS "Users can delete recurring items" ON public.recurring_items;

DROP POLICY IF EXISTS "Users can manage their own budgets" ON public.monthly_budgets;
DROP POLICY IF EXISTS "Users can view their budgets" ON public.monthly_budgets;

DROP POLICY IF EXISTS "Users can manage their own installments" ON public.installments;
DROP POLICY IF EXISTS "Users can view their installments" ON public.installments;

DROP POLICY IF EXISTS "Users can view their own categories" ON public.categories;
DROP POLICY IF EXISTS "Users can manage their own categories" ON public.categories;

-- 5. 기존 테이블 수정 - recurring_items
-- 기존 데이터 삭제 (테스트 데이터)
TRUNCATE TABLE public.recurring_items CASCADE;

-- user_id를 family_id로 변경
ALTER TABLE public.recurring_items 
DROP COLUMN IF EXISTS user_id CASCADE,
ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES public.families(id);

ALTER TABLE public.recurring_items
ALTER COLUMN family_id SET NOT NULL;

-- 6. 기존 테이블 수정 - monthly_budgets
TRUNCATE TABLE public.monthly_budgets CASCADE;

ALTER TABLE public.monthly_budgets 
DROP COLUMN IF EXISTS user_id CASCADE,
ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES public.families(id);

ALTER TABLE public.monthly_budgets
ALTER COLUMN family_id SET NOT NULL;

-- 7. installments 테이블도 family_id로 변경
TRUNCATE TABLE public.installments CASCADE;

ALTER TABLE public.installments 
DROP COLUMN IF EXISTS user_id CASCADE,
ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES public.families(id);

ALTER TABLE public.installments
ALTER COLUMN family_id SET NOT NULL;

-- 8. categories 테이블도 family_id로 변경
TRUNCATE TABLE public.categories CASCADE;

ALTER TABLE public.categories
DROP COLUMN IF EXISTS user_id CASCADE,
ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES public.families(id);

ALTER TABLE public.categories
ALTER COLUMN family_id SET NOT NULL;

-- 9. RLS 활성화
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- 8. RLS 정책 - families
DROP POLICY IF EXISTS "Users can view their family" ON public.families;
CREATE POLICY "Users can view their family"
ON public.families FOR SELECT
TO authenticated
USING (
    id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can create families" ON public.families;
CREATE POLICY "Users can create families"
ON public.families FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Admins can update family" ON public.families;
CREATE POLICY "Admins can update family"
ON public.families FOR UPDATE
TO authenticated
USING (
    id IN (
        SELECT family_id FROM public.family_members 
        WHERE user_id = auth.uid() AND role = 'admin'
    )
);

-- 9. RLS 정책 - family_members
DROP POLICY IF EXISTS "Family members can view members" ON public.family_members;
CREATE POLICY "Family members can view members"
ON public.family_members FOR SELECT
TO authenticated
USING (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
);

-- INSERT: 가족의 생성자(admin)만 추가 가능
DROP POLICY IF EXISTS "Family creators can add members" ON public.family_members;
CREATE POLICY "Family creators can add members"
ON public.family_members FOR INSERT
TO authenticated
WITH CHECK (
    family_id IN (
        SELECT id FROM public.families WHERE created_by = auth.uid()
    )
);

-- UPDATE: 가족의 생성자만 수정 가능
DROP POLICY IF EXISTS "Family creators can update members" ON public.family_members;
CREATE POLICY "Family creators can update members"
ON public.family_members FOR UPDATE
TO authenticated
USING (
    family_id IN (
        SELECT id FROM public.families WHERE created_by = auth.uid()
    )
);

-- DELETE: 가족의 생성자만 삭제 가능
DROP POLICY IF EXISTS "Family creators can delete members" ON public.family_members;
CREATE POLICY "Family creators can delete members"
ON public.family_members FOR DELETE
TO authenticated
USING (
    family_id IN (
        SELECT id FROM public.families WHERE created_by = auth.uid()
    )
);

-- 10. RLS 정책 업데이트 - recurring_items
DROP POLICY IF EXISTS "Users can manage their own recurring items" ON public.recurring_items;
CREATE POLICY "Family members can manage recurring items"
ON public.recurring_items FOR ALL
TO authenticated
USING (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
);

-- 11. RLS 정책 업데이트 - monthly_budgets
DROP POLICY IF EXISTS "Users can manage their own budgets" ON public.monthly_budgets;
CREATE POLICY "Family members can manage budgets"
ON public.monthly_budgets FOR ALL
TO authenticated
USING (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
);

-- 12. RLS 정책 업데이트 - installments
DROP POLICY IF EXISTS "Users can manage their own installments" ON public.installments;
CREATE POLICY "Family members can manage installments"
ON public.installments FOR ALL
TO authenticated
USING (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    family_id IN (
        SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
    )
);

-- 13. transactions 테이블 RLS 정책 업데이트 (합산 모드를 위한 조회 권한)
DROP POLICY IF EXISTS "Users can select their own transactions" ON public.transactions;
CREATE POLICY "Family members can view all transactions"
ON public.transactions FOR SELECT
TO authenticated
USING (
    -- 본인 거래는 항상 조회 가능
    user_id = auth.uid()
    OR
    -- 같은 가족 구성원의 거래도 조회 가능 (프라이버시는 앱 레벨에서 처리)
    user_id IN (
        SELECT fm.user_id 
        FROM public.family_members fm
        WHERE fm.family_id IN (
            SELECT family_id FROM public.family_members WHERE user_id = auth.uid()
        )
    )
);

-- 인덱스 추가
CREATE INDEX IF NOT EXISTS idx_family_members_family_id ON public.family_members(family_id);
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON public.family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_users_family_id ON public.users(family_id);
CREATE INDEX IF NOT EXISTS idx_recurring_items_family_id ON public.recurring_items(family_id);
CREATE INDEX IF NOT EXISTS idx_monthly_budgets_family_id ON public.monthly_budgets(family_id);
CREATE INDEX IF NOT EXISTS idx_installments_family_id ON public.installments(family_id);

-- ============================================
-- 초기 설정 함수
-- ============================================
-- 사용자 등록 시 자동으로 개인 가족 생성 및 멤버 추가하는 함수
CREATE OR REPLACE FUNCTION public.create_user_family()
RETURNS TRIGGER AS $$
DECLARE
    new_family_id UUID;
BEGIN
    -- 개인 가족 생성
    INSERT INTO public.families (name, created_by)
    VALUES (NEW.email || '의 가계부', NEW.id)
    RETURNING id INTO new_family_id;
    
    -- 가족 구성원으로 추가 (admin)
    INSERT INTO public.family_members (family_id, user_id, role)
    VALUES (new_family_id, NEW.id, 'admin');
    
    -- users 테이블에 family_id 업데이트
    UPDATE public.users
    SET family_id = new_family_id
    WHERE id = NEW.id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 트리거 생성 (이미 있다면 삭제 후 재생성)
DROP TRIGGER IF EXISTS on_auth_user_created_family ON public.users;
CREATE TRIGGER on_auth_user_created_family
    AFTER INSERT ON public.users
    FOR EACH ROW
    EXECUTE FUNCTION public.create_user_family();
