import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useFamilyStore } from '@/store/familyStore'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
    FormDescription,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import type { Database } from '@/types/database'

type Category = Database['public']['Tables']['categories']['Row']

interface AddInstallmentModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

interface FormData {
    description: string
    category_id: string
    total_amount: number
    term_months: number
    start_date: string
}

export default function AddInstallmentModal({
    open,
    onOpenChange,
    onSuccess,
}: AddInstallmentModalProps) {
    const { getFamilyId } = useFamilyStore()
    const [loading, setLoading] = useState(false)
    const [categories, setCategories] = useState<Category[]>([])

    const form = useForm<FormData>({
        defaultValues: {
            description: '',
            category_id: '',
            total_amount: 0,
            term_months: 6,
            start_date: new Date().toISOString().split('T')[0],
        },
    })

    useEffect(() => {
        if (open) {
            fetchCategories()
        }
    }, [open])

    const fetchCategories = async () => {
        const { data } = await supabase
            .from('categories')
            .select('*')
            .eq('type', 'expense')

        if (data) setCategories(data)
    }

    // 실시간 계산
    const totalAmount = form.watch('total_amount')
    const termMonths = form.watch('term_months')
    const startDate = form.watch('start_date')

    const monthlyAmount = termMonths > 0 ? Math.ceil(totalAmount / termMonths) : 0

    const calculateEndDate = (): string => {
        if (!startDate || termMonths <= 0) return ''
        const start = new Date(startDate)
        start.setMonth(start.getMonth() + termMonths)
        return start.toISOString().split('T')[0]
    }
    const endDate = calculateEndDate()

    const onSubmit = async (data: FormData) => {
        setLoading(true)
        try {
            const familyId = getFamilyId()
            if (!familyId) throw new Error('No family')

            const { error } = await supabase.from('installments').insert({
                family_id: familyId,
                description: data.description || null,
                category_id: data.category_id || null,
                total_amount: Number(data.total_amount),
                monthly_amount: monthlyAmount,
                term_months: Number(data.term_months),
                start_date: data.start_date,
                end_date: endDate,
                active: true,
            })

            if (error) throw error

            onSuccess()
            onOpenChange(false)
            form.reset()
        } catch (error) {
            console.error('Error adding installment:', error)
            alert('할부 항목 추가 중 오류가 발생했습니다')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>할부 추가</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="description"
                            rules={{ required: '항목명을 입력해주세요' }}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>항목</FormLabel>
                                    <FormControl>
                                        <Input placeholder="예: 노트북, 에어컨" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="category_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>카테고리 (선택)</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="카테고리 선택" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {categories.map((cat) => (
                                                <SelectItem key={cat.id} value={cat.id}>
                                                    {cat.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="total_amount"
                            rules={{
                                required: '총액을 입력해주세요',
                                min: { value: 1, message: '총액은 0보다 커야 합니다' },
                            }}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>총액 (원)</FormLabel>
                                    <FormControl>
                                        <Input type="number" placeholder="1800000" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="term_months"
                            rules={{
                                required: '할부 개월 수를 입력해주세요',
                                min: { value: 2, message: '할부 개월 수는 2개월 이상이어야 합니다' },
                            }}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>할부 개월 수</FormLabel>
                                    <FormControl>
                                        <Input type="number" placeholder="6" min={2} {...field} />
                                    </FormControl>
                                    <FormDescription>
                                        <span className="block text-sm font-medium text-blue-600">
                                            월 납부액: {monthlyAmount.toLocaleString()}원
                                        </span>
                                        {endDate && (
                                            <span className="block text-xs text-muted-foreground mt-1">
                                                종료일: {endDate}
                                            </span>
                                        )}
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="start_date"
                            rules={{ required: '시작일을 선택해주세요' }}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>시작일</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            추가하기
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
