import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useFamilyStore } from '@/store/familyStore'
import { Button } from '@/components/ui/button'
import type { Database } from '@/types/database'

type Category = Database['public']['Tables']['categories']['Row']
type MonthlyBudget = Database['public']['Tables']['monthly_budgets']['Row']

interface BudgetLine {
    id: string
    category_id: string
    category_name: string
    amount: number
}

export default function BudgetManagement() {
    const navigate = useNavigate()
    const { getFamilyId } = useFamilyStore()
    const today = new Date()
    const currentYear = today.getFullYear()
    const currentMonth = today.getMonth() + 1

    const [loading, setLoading] = useState(true)
    const [previousSalary, setPreviousSalary] = useState(0)
    const [monthlyFixedExpense, setMonthlyFixedExpense] = useState(0)
    const [budgetLines, setBudgetLines] = useState<BudgetLine[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [existingBudget, setExistingBudget] = useState<MonthlyBudget | null>(null)
    const [confirmed, setConfirmed] = useState(false)

    useEffect(() => {
        loadData()
    }, [])

    const loadData = async () => {
        try {
            setLoading(true)
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) return

            // 카테고리 조회 (expense만)
            const { data: categoriesData } = await supabase
                .from('categories')
                .select('*')
                .eq('type', 'expense')
                .order('name')

            setCategories(categoriesData || [])

            // 고정 수입 조회 (월급)
            const { data: recurringIncomeData, error: incomeError } = await supabase
                .from('recurring_items')
                .select('amount')
                .eq('type', 'income')
                .eq('active', true)

            if (incomeError) {
                console.error('Income query error:', incomeError)
                setPreviousSalary(0)
            } else {
                const totalIncome = recurringIncomeData?.reduce((sum, item) => sum + item.amount, 0) || 0
                console.log('Fixed income:', totalIncome)
                setPreviousSalary(totalIncome)
            }

            // 당월 고정지출 합계
            const { data: recurringData } = await supabase
                .from('recurring_items')
                .select('amount')
                .eq('type', 'expense')
                .eq('active', true)

            const fixedTotal = recurringData?.reduce((sum, item) => sum + item.amount, 0) || 0
            setMonthlyFixedExpense(fixedTotal)

            // 기존 예산 조회 (nested select 제거)
            const { data: budgetData, error: budgetError } = await supabase
                .from('monthly_budgets')
                .select('*')
                .eq('year', currentYear)
                .eq('month', currentMonth)
                .maybeSingle()

            if (budgetError) {
                console.error('Budget query error:', budgetError)
            }

            if (budgetData) {
                setExistingBudget(budgetData)
                setConfirmed(budgetData.confirmed)

                // 예산 할당 별도 조회
                const { data: allocationsData } = await supabase
                    .from('budget_allocations')
                    .select('*, categories(name)')
                    .eq('budget_id', budgetData.id)

                if (allocationsData) {
                    setBudgetLines(allocationsData.map((a: any) => ({
                        id: a.id,
                        category_id: a.category_id,
                        category_name: a.categories?.name || '',
                        amount: a.allocated_amount
                    })))
                }
            }
        } catch (error) {
            console.error('Error loading budget data:', error)
        } finally {
            setLoading(false)
        }
    }

    const availableBalance = previousSalary - monthlyFixedExpense -
        budgetLines.reduce((sum, line) => sum + line.amount, 0)

    const addBudgetLine = () => {
        setBudgetLines([...budgetLines, {
            id: `new-${Date.now()}`,
            category_id: '',
            category_name: '',
            amount: 0
        }])
    }

    const removeBudgetLine = (id: string) => {
        setBudgetLines(budgetLines.filter(line => line.id !== id))
    }

    const updateBudgetLine = (id: string, field: 'category_id' | 'amount', value: any) => {
        setBudgetLines(budgetLines.map(line => {
            if (line.id === id) {
                if (field === 'category_id') {
                    const category = categories.find(c => c.id === value)
                    return { ...line, category_id: value, category_name: category?.name || '' }
                }
                return { ...line, [field]: value }
            }
            return line
        }))
    }

    const confirmBudget = async () => {
        try {
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) throw new Error('No user')

            const totalBudget = previousSalary - monthlyFixedExpense

            // 예산 저장 또는 업데이트
            let budgetId = existingBudget?.id

            if (existingBudget) {
                await supabase
                    .from('monthly_budgets')
                    .update({
                        total_budget: totalBudget,
                        confirmed: true,
                        confirmed_at: new Date().toISOString()
                    })
                    .eq('id', existingBudget.id)
            } else {
                const familyId = getFamilyId()
                if (!familyId) throw new Error('No family')

                const { data: newBudget } = await supabase
                    .from('monthly_budgets')
                    .insert({
                        family_id: familyId,
                        year: currentYear,
                        month: currentMonth,
                        total_budget: totalBudget,
                        confirmed: true,
                        confirmed_at: new Date().toISOString()
                    })
                    .select()
                    .single()

                budgetId = newBudget?.id
            }

            if (!budgetId) throw new Error('Budget ID not found')

            // 기존 할당 삭제
            await supabase
                .from('budget_allocations')
                .delete()
                .eq('budget_id', budgetId)

            // 새 할당 저장
            if (budgetLines.length > 0) {
                await supabase
                    .from('budget_allocations')
                    .insert(
                        budgetLines
                            .filter(line => line.category_id && line.amount > 0)
                            .map(line => ({
                                budget_id: budgetId,
                                category_id: line.category_id,
                                allocated_amount: line.amount
                            }))
                    )
            }

            alert('예산이 확정되었습니다!')
            navigate('/')
        } catch (error) {
            console.error('Error confirming budget:', error)
            alert('예산 확정 중 오류가 발생했습니다')
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <p className="text-gray-500">로딩 중...</p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-white shadow-sm">
                <div className="mx-auto flex max-w-4xl items-center justify-between p-4">
                    <div className="flex items-center gap-2">
                        <button onClick={() => navigate('/')} className="p-2 hover:bg-gray-100 rounded-full">
                            <ArrowLeft size={20} />
                        </button>
                        <h1 className="text-xl font-bold">예산 관리</h1>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto max-w-4xl p-6 pb-24">
                {/* 가용 잔액 */}
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <h2 className="text-sm font-semibold text-gray-700 mb-4">가용 잔액</h2>
                    <div className="space-y-2 text-sm mb-4">
                        <div className="flex justify-between">
                            <span className="text-gray-600">
                                고정 수입 (월급)
                            </span>
                            <span className="font-medium text-blue-600">+{previousSalary.toLocaleString()}원</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">당월 고정지출</span>
                            <span className="font-medium text-red-600">-{monthlyFixedExpense.toLocaleString()}원</span>
                        </div>
                        {budgetLines.length > 0 && (
                            <div className="flex justify-between">
                                <span className="text-gray-600">할당된 예산</span>
                                <span className="font-medium text-gray-600">
                                    -{budgetLines.reduce((sum, line) => sum + line.amount, 0).toLocaleString()}원
                                </span>
                            </div>
                        )}
                        <div className="border-t pt-2 mt-2"></div>
                        <div className="flex justify-between text-lg">
                            <span className="font-semibold">잔액</span>
                            <span className={`font-bold ${availableBalance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {availableBalance.toLocaleString()}원
                            </span>
                        </div>
                    </div>
                </div>

                {/* 카테고리별 예산 할당 */}
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold text-gray-700">카테고리별 예산</h2>
                        {!confirmed && (
                            <Button
                                onClick={addBudgetLine}
                                size="sm"
                                className="bg-blue-500 hover:bg-blue-600"
                            >
                                <Plus size={16} className="mr-1" />
                                추가
                            </Button>
                        )}
                    </div>

                    <div className="space-y-3">
                        {budgetLines.map((line) => (
                            <div key={line.id} className="flex gap-2">
                                <select
                                    value={line.category_id}
                                    onChange={(e) => updateBudgetLine(line.id, 'category_id', e.target.value)}
                                    disabled={confirmed}
                                    className="flex-1 px-3 py-2 border rounded-lg disabled:bg-gray-100"
                                >
                                    <option value="">카테고리 선택</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    value={line.amount || ''}
                                    onChange={(e) => updateBudgetLine(line.id, 'amount', Number(e.target.value))}
                                    disabled={confirmed}
                                    placeholder="금액"
                                    className="w-32 px-3 py-2 border rounded-lg disabled:bg-gray-100"
                                />
                                {!confirmed && (
                                    <button
                                        onClick={() => removeBudgetLine(line.id)}
                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                    >
                                        <Trash2 size={20} />
                                    </button>
                                )}
                            </div>
                        ))}

                        {budgetLines.length === 0 && (
                            <p className="text-center text-gray-500 py-8">
                                카테고리별 예산을 추가하세요
                            </p>
                        )}
                    </div>
                </div>

                {/* 예산 확정 버튼 */}
                {!confirmed && (
                    <Button
                        onClick={confirmBudget}
                        className="w-full h-12 bg-green-500 hover:bg-green-600 text-lg"
                    >
                        예산 확정
                    </Button>
                )}

                {confirmed && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                        <p className="text-green-700 font-semibold">이미 확정된 예산입니다</p>
                    </div>
                )}
            </main>
        </div>
    )
}
