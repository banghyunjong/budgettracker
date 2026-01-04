import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { X, ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import type { Database } from '@/types/database'

type Category = Database['public']['Tables']['categories']['Row']

export default function AddTransaction() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const selectedDate = searchParams.get('date') || new Date().toISOString().split('T')[0]

    const [amount, setAmount] = useState('')
    const [step, setStep] = useState<'amount' | 'category'>('amount')
    const [type, setType] = useState<'income' | 'expense' | null>(null)
    const [categories, setCategories] = useState<Category[]>([])
    const [loading, setLoading] = useState(false)

    const handleNumberClick = (num: string) => {
        if (amount.length < 10) {
            setAmount(prev => prev + num)
        }
    }

    const handleBackspace = () => {
        setAmount(prev => prev.slice(0, -1))
    }

    const handleTypeSelect = async (selectedType: 'income' | 'expense') => {
        setType(selectedType)
        setLoading(true)

        // 카테고리 조회
        const { data } = await supabase
            .from('categories')
            .select('*')
            .eq('type', selectedType)
            .order('name')

        if (data) {
            setCategories(data)
            setStep('category')
        }
        setLoading(false)
    }

    const handleCategorySelect = async (categoryId: string) => {
        if (!type || !amount) return

        setLoading(true)
        try {
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) throw new Error('No user')

            const { error } = await supabase.from('transactions').insert({
                user_id: userData.user.id,
                amount: Number(amount),
                type: type,
                category_id: categoryId,
                date: selectedDate,
            })

            if (error) throw error

            navigate('/')
        } catch (error) {
            console.error('Error adding transaction:', error)
            alert('입력 중 오류가 발생했습니다')
        } finally {
            setLoading(false)
        }
    }

    const displayAmount = amount || '0'

    return (
        <div className="min-h-screen bg-gray-50">
            {/* 헤더 */}
            <div className="sticky top-0 bg-white border-b shadow-sm">
                <div className="flex items-center justify-between p-4">
                    <div className="text-gray-600">{selectedDate}</div>
                    <button onClick={() => navigate('/')} className="p-2 hover:bg-gray-100 rounded-full">
                        <X size={24} />
                    </button>
                </div>
            </div>

            {step === 'amount' ? (
                <div className="max-w-md mx-auto p-6">
                    {/* 금액 표시 */}
                    <div className="bg-white rounded-lg shadow-sm p-8 mb-6">
                        <div className="text-right">
                            <div className="text-4xl font-bold text-gray-900 mb-2">
                                {displayAmount.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            </div>
                            <div className="text-sm text-gray-500">원</div>
                        </div>
                    </div>

                    {/* 수입/지출 버튼 */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        <Button
                            onClick={() => handleTypeSelect('income')}
                            disabled={!amount || loading}
                            className="h-16 text-lg bg-blue-500 hover:bg-blue-600"
                        >
                            입금
                        </Button>
                        <Button
                            onClick={() => handleTypeSelect('expense')}
                            disabled={!amount || loading}
                            className="h-16 text-lg bg-red-500 hover:bg-red-600"
                        >
                            지출
                        </Button>
                    </div>

                    {/* 숫자 키패드 */}
                    <div className="grid grid-cols-3 gap-3">
                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].map((key) => (
                            <button
                                key={key}
                                onClick={() => key === '⌫' ? handleBackspace() : handleNumberClick(key)}
                                className="h-14 text-xl bg-white rounded-lg shadow-sm hover:bg-gray-100 transition-colors border border-gray-200"
                            >
                                {key}
                            </button>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="max-w-md mx-auto p-6">
                    <div className="mb-4 flex items-center gap-2">
                        <button
                            onClick={() => setStep('amount')}
                            className="p-2 hover:bg-gray-100 rounded-full"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <h2 className="text-xl font-semibold">카테고리 선택</h2>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {categories.map((category) => (
                            <Button
                                key={category.id}
                                onClick={() => handleCategorySelect(category.id)}
                                disabled={loading}
                                className={`h-16 text-base ${type === 'income'
                                        ? 'bg-blue-500 hover:bg-blue-600'
                                        : 'bg-red-500 hover:bg-red-600'
                                    }`}
                            >
                                {category.name}
                            </Button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
