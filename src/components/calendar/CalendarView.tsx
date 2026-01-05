import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

type Transaction = Database['public']['Tables']['transactions']['Row']
type RecurringItem = Database['public']['Tables']['recurring_items']['Row']
type Installment = Database['public']['Tables']['installments']['Row']

interface DailySummary {
    income: number
    expense: number
}

export default function CalendarView() {
    const navigate = useNavigate()
    const [currentDate, setCurrentDate] = useState(new Date())
    const [dailySummaries, setDailySummaries] = useState<Record<string, DailySummary>>({})
    const [loading, setLoading] = useState(true)
    const [selectedDate, setSelectedDate] = useState<string | null>(null)
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [longPressTimer, setLongPressTimer] = useState<number | null>(null)

    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    useEffect(() => {
        fetchMonthData()
    }, [year, month])

    const fetchMonthData = async () => {
        try {
            setLoading(true)
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) return

            const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`
            const lastDay = new Date(year, month + 1, 0).getDate()
            const endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

            // 1. 거래 내역 조회
            const { data: transactions } = await supabase
                .from('transactions')
                .select('date, amount, type')
                .gte('date', startDate)
                .lte('date', endDate)

            // 2. 고정 수입/지출 조회 (활성화된 것만)
            const { data: recurringItems } = await supabase
                .from('recurring_items')
                .select('day_of_month, amount, type, active')
                .eq('active', true)

            // 3. 할부 조회 (활성화된 것만)
            const { data: installments } = await supabase
                .from('installments')
                .select('start_date, end_date, monthly_amount, active')
                .eq('active', true)

            // 날짜별 집계
            const summaries: Record<string, DailySummary> = {}

            // 거래 내역 집계
            transactions?.forEach((t) => {
                if (!summaries[t.date]) {
                    summaries[t.date] = { income: 0, expense: 0 }
                }
                if (t.type === 'income') {
                    summaries[t.date].income += t.amount
                } else {
                    summaries[t.date].expense += t.amount
                }
            })

            // 고정 수입/지출 집계 (해당 월의 day_of_month에 추가)
            recurringItems?.forEach((item) => {
                if (item.day_of_month <= lastDay) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(item.day_of_month).padStart(2, '0')}`
                    if (!summaries[dateStr]) {
                        summaries[dateStr] = { income: 0, expense: 0 }
                    }
                    if (item.type === 'income') {
                        summaries[dateStr].income += item.amount
                    } else {
                        summaries[dateStr].expense += item.amount
                    }
                }
            })

            // 할부 집계 (매월 1일에 monthly_amount 추가)
            installments?.forEach((inst) => {
                const startDate = new Date(inst.start_date)
                const endDate = new Date(inst.end_date)
                const currentMonthFirstDay = new Date(year, month, 1)

                // 현재 월이 할부 기간 내인지 확인
                if (currentMonthFirstDay >= startDate && currentMonthFirstDay <= endDate) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-01`
                    if (!summaries[dateStr]) {
                        summaries[dateStr] = { income: 0, expense: 0 }
                    }
                    summaries[dateStr].expense += inst.monthly_amount
                }
            })

            setDailySummaries(summaries)
        } catch (error) {
            console.error('Error fetching calendar data:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchDateTransactions = async (dateStr: string) => {
        try {
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) return

            const date = new Date(dateStr)
            const dayOfMonth = date.getDate()

            // 1. 일반 거래 내역
            const { data: transactionData, error: transError } = await supabase
                .from('transactions')
                .select('*, categories(name)')
                .eq('date', dateStr)
                .order('created_at', { ascending: false })

            if (transError) throw transError

            // 2. 고정 수입/지출 (해당 날짜와 일치하는 것)
            const { data: recurringData } = await supabase
                .from('recurring_items')
                .select('*')
                .eq('day_of_month', dayOfMonth)
                .eq('active', true)

            // 3. 할부 (1일인 경우만)
            const { data: installmentData } = await supabase
                .from('installments')
                .select('*')
                .eq('active', true)

            // 할부 필터링 (현재 월이 할부 기간 내인지 확인)
            const validInstallments = installmentData?.filter(inst => {
                const startDate = new Date(inst.start_date)
                const endDate = new Date(inst.end_date)
                const currentMonthFirstDay = new Date(date.getFullYear(), date.getMonth(), 1)

                return dayOfMonth === 1 &&
                    currentMonthFirstDay >= startDate &&
                    currentMonthFirstDay <= endDate
            }) || []

            // 모든 내역 합치기
            const allTransactions = [
                ...(transactionData || []).map(t => ({
                    ...t,
                    source: 'transaction' as const
                })),
                ...(recurringData || []).map(r => ({
                    id: `recurring-${r.id}`,
                    amount: r.amount,
                    type: r.type,
                    categories: { name: r.description },
                    description: r.description,
                    source: 'recurring' as const
                })),
                ...validInstallments.map(i => ({
                    id: `installment-${i.id}`,
                    amount: i.monthly_amount,
                    type: 'expense' as const,
                    categories: { name: i.description },
                    description: i.description,
                    source: 'installment' as const
                }))
            ]

            setTransactions(allTransactions)
        } catch (error) {
            console.error('Error fetching transactions:', error)
        }
    }

    const handleDateClick = (dateStr: string) => {
        setSelectedDate(dateStr)
        fetchDateTransactions(dateStr)
    }

    const handleMouseDown = (dateStr: string) => {
        const timer = setTimeout(() => {
            navigate(`/add-transaction?date=${dateStr}`)
        }, 500) // 500ms long press
        setLongPressTimer(timer)
    }

    const handleMouseUp = () => {
        if (longPressTimer) {
            clearTimeout(longPressTimer)
            setLongPressTimer(null)
        }
    }

    const handleMouseLeave = () => {
        if (longPressTimer) {
            clearTimeout(longPressTimer)
            setLongPressTimer(null)
        }
    }

    // 금액 포맷: 만원/천만 단위
    const formatAmount = (amount: number): string => {
        if (amount === 0) return '0'

        // 1000만원 이상: 천만 단위
        if (amount >= 10000000) {
            const cheonMan = amount / 10000000
            if (cheonMan % 1 === 0) {
                return `${cheonMan}천만`
            }
            return `${cheonMan.toFixed(1)}천만`
        }

        // 1000만원 미만: 만원 단위
        const man = amount / 10000
        if (man % 1 === 0) {
            return `${man}만`
        }
        return `${man.toFixed(1)}만`
    }

    // 캘린더 렌더링을 위한 날짜 배열 생성
    const generateCalendarDays = () => {
        const firstDay = new Date(year, month, 1).getDay()
        const lastDate = new Date(year, month + 1, 0).getDate()
        const days: (number | null)[] = []

        // 이전 달 빈 칸
        for (let i = 0; i < firstDay; i++) {
            days.push(null)
        }

        // 현재 달 날짜
        for (let i = 1; i <= lastDate; i++) {
            days.push(i)
        }

        return days
    }

    const days = generateCalendarDays()
    const weekDays = ['일', '월', '화', '수', '목', '금', '토']

    const changeMonth = (delta: number) => {
        setCurrentDate(new Date(year, month + delta, 1))
    }

    // 실제 예산 데이터 생성
    const generateBudgetData = async () => {
        try {
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) return []

            // 확정된 월별 예산 조회
            const { data: budgetData, error } = await supabase
                .from('monthly_budgets')
                .select('total_budget, confirmed')
                .eq('year', year)
                .eq('month', month + 1)
                .eq('confirmed', true)
                .maybeSingle()

            if (error) {
                console.error('Budget query error:', error)
                return []
            }

            if (!budgetData) {
                // 확정된 예산이 없으면 빈 배열 반환
                return []
            }

            const lastDay = new Date(year, month + 1, 0).getDate()
            const data: number[] = []
            let balance = budgetData.total_budget

            // 월초부터 월말까지 일별 잔액 계산
            for (let day = 1; day <= lastDay; day++) {
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const summary = dailySummaries[dateStr] || { income: 0, expense: 0 }

                // 일반 거래만 반영 (고정지출/할부는 이미 예산에 포함됨)
                // 당일 거래만 조회
                const { data: dayTransactions } = await supabase
                    .from('transactions')
                    .select('amount, type')
                    .eq('date', dateStr)

                const dayIncome = dayTransactions?.filter(t => t.type === 'income')
                    .reduce((sum, t) => sum + t.amount, 0) || 0
                const dayExpense = dayTransactions?.filter(t => t.type === 'expense')
                    .reduce((sum, t) => sum + t.amount, 0) || 0

                balance = balance - dayExpense + dayIncome
                data.push(Math.max(balance, 0))
            }

            return data
        } catch (error) {
            console.error('Error generating budget data:', error)
            return []
        }
    }

    const [budgetData, setBudgetData] = useState<number[]>([])

    useEffect(() => {
        if (!loading && Object.keys(dailySummaries).length > 0) {
            generateBudgetData().then(data => setBudgetData(data))
        }
    }, [loading, dailySummaries, year, month])

    const maxBudget = Math.max(...budgetData, 1)

    return (
        <Card className="w-full">
            {/* 예산 잔액 그래프 */}
            <div className="px-4 pt-4 pb-2 border-b">
                <div className="mb-2">
                    <h3 className="text-sm font-semibold text-gray-700">예산 잔액</h3>
                </div>
                <div className="flex gap-2">
                    {/* Y축 (잔액) */}
                    <div className="flex flex-col justify-between text-[9px] text-gray-500 h-24 py-1">
                        <span>{formatAmount(maxBudget)}</span>
                        <span>{formatAmount(maxBudget / 2)}</span>
                        <span>0</span>
                    </div>

                    {/* 그래프 영역 */}
                    <div className="flex-1">
                        <div className="relative h-24 flex items-end gap-[2px]">
                            {budgetData.map((balance, index) => {
                                const height = (balance / maxBudget) * 100
                                const isLow = balance < maxBudget * 0.3

                                return (
                                    <div
                                        key={index}
                                        className="flex-1 relative group"
                                        style={{ height: '100%' }}
                                    >
                                        <div
                                            className={`absolute bottom-0 w-full rounded-t transition-all ${isLow ? 'bg-red-500' : 'bg-green-500'
                                                } opacity-80 hover:opacity-100`}
                                            style={{ height: `${height}%` }}
                                        >
                                            {/* 툴팁 */}
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-10">
                                                {index + 1}일: {balance.toFixed(0)}만
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        {/* X축 레이블 (날짜) */}
                        <div className="flex justify-between text-[9px] text-gray-500 mt-1">
                            <span>1일</span>
                            <span>{Math.floor(budgetData.length / 2)}일</span>
                            <span>{budgetData.length}일</span>
                        </div>
                    </div>
                </div>
            </div>

            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => changeMonth(-1)}
                        className="h-8 w-8"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <h2 className="text-lg font-bold">
                        {year}년 {month + 1}월
                    </h2>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => changeMonth(1)}
                        className="h-8 w-8"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="px-2 pb-2">
                {/* 요일 헤더 */}
                <div className="grid grid-cols-7 gap-1 mb-1">
                    {weekDays.map((day, index) => (
                        <div
                            key={day}
                            className={`text-center text-xs font-medium py-1 ${index === 0 ? 'text-red-600' : index === 6 ? 'text-blue-600' : 'text-gray-600'
                                }`}
                        >
                            {day}
                        </div>
                    ))}
                </div>

                {/* 날짜 그리드 */}
                {loading ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">로딩 중...</div>
                ) : (
                    <div className="grid grid-cols-7 gap-1">
                        {days.map((day, index) => {
                            if (day === null) {
                                return <div key={`empty-${index}`} className="aspect-square" />
                            }

                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                            const summary = dailySummaries[dateStr] || { income: 0, expense: 0 }
                            const isToday =
                                day === new Date().getDate() &&
                                month === new Date().getMonth() &&
                                year === new Date().getFullYear()

                            return (
                                <div
                                    key={day}
                                    onClick={() => handleDateClick(dateStr)}
                                    onMouseDown={() => handleMouseDown(dateStr)}
                                    onMouseUp={handleMouseUp}
                                    onMouseLeave={handleMouseLeave}
                                    onTouchStart={() => handleMouseDown(dateStr)}
                                    onTouchEnd={handleMouseUp}
                                    className={`h-13 rounded border p-1 text-center cursor-pointer transition-colors hover:bg-gray-50 ${selectedDate === dateStr ? 'border-green-500 bg-green-50' :
                                        isToday ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                                        }`}
                                >
                                    <div className="text-xs font-bold mb-0.5">{day}</div>
                                    {summary.income > 0 && (
                                        <div className="text-[10px] font-medium text-blue-600 leading-tight">
                                            +{formatAmount(summary.income)}
                                        </div>
                                    )}
                                    {summary.expense > 0 && (
                                        <div className="text-[10px] font-medium text-red-600 leading-tight">
                                            -{formatAmount(summary.expense)}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </CardContent>

            {/* 선택된 날짜의 내역 리스트 */}
            {selectedDate && transactions.length > 0 && (
                <div className="px-4 pb-4">
                    <div className="bg-gray-50 rounded-lg p-3">
                        <div className="space-y-1.5">
                            {transactions.map((transaction: any) => (
                                <div
                                    key={transaction.id}
                                    className="flex items-center justify-between py-2 px-3 bg-white rounded-lg shadow-sm"
                                >
                                    <div className="flex items-center gap-2">
                                        {transaction.source === 'recurring' && (
                                            <span className="text-[10px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded">
                                                고정
                                            </span>
                                        )}
                                        {transaction.source === 'installment' && (
                                            <span className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">
                                                할부
                                            </span>
                                        )}
                                        <span className="text-sm text-gray-700">
                                            {transaction.categories?.name || transaction.description || '미분류'}
                                        </span>
                                    </div>
                                    <div className={`text-sm font-semibold ${transaction.type === 'income'
                                        ? 'text-blue-600'
                                        : 'text-red-600'
                                        }`}>
                                        {transaction.type === 'income' ? '+' : '-'}
                                        {transaction.amount.toLocaleString()}원
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </Card>
    )
}
