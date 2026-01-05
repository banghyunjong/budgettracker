import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { supabase } from '@/lib/supabase'
import { useFamilyStore } from '@/store/familyStore'
import { Loader2 } from 'lucide-react'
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

interface AddRecurringItemModalProps {
    open: boolean
    onClose: () => void
    onSuccess: () => void
}

interface FormData {
    type: 'income' | 'expense'
    amount: number
    description: string
    category_id: string
    day_of_month: number
}

export default function AddRecurringItemModal({
    open,
    onClose,
    onSuccess,
}: AddRecurringItemModalProps) {
    const { getFamilyId } = useFamilyStore()
    const [categories, setCategories] = useState<Category[]>([])
    const [loading, setLoading] = useState(false)

    const form = useForm<FormData>({
        defaultValues: {
            type: 'expense',
            amount: 0,
            description: '',
            category_id: '',
            day_of_month: 1,
        },
    })

    // Watch type change to filter categories
    const selectedType = form.watch('type')

    useEffect(() => {
        if (open) {
            fetchCategories()
        }
    }, [open, selectedType])

    const fetchCategories = async () => {
        try {
            console.log('Fetching categories for type:', selectedType)

            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .eq('type', selectedType)
                .order('name')

            console.log('Categories query result:', { data, error })

            if (error) {
                console.error('Error fetching categories:', error)
                alert('카테고리 로드 중 오류: ' + error.message)
                return
            }

            if (data) {
                console.log('Setting categories:', data)
                setCategories(data)
            }
        } catch (err) {
            console.error('Unexpected error:', err)
        }
    }

    const onSubmit = async (data: FormData) => {
        setLoading(true)
        try {
            const familyId = getFamilyId()
            console.log('Current family ID:', familyId)

            if (!familyId) {
                alert('가족이 설정되지 않았습니다. 관리자 페이지에서 가족을 생성하거나, 페이지를 새로고침해주세요.')
                setLoading(false)
                return
            }

            const { error } = await supabase.from('recurring_items').insert({
                family_id: familyId,
                type: data.type,
                amount: Number(data.amount),
                category_id: data.category_id,
                description: data.description,
                day_of_month: Number(data.day_of_month),
                active: true,
            })

            if (error) throw error

            onSuccess()
            onClose()
            form.reset()
        } catch (error) {
            console.error('Error adding item:', error)
            alert('Error adding item')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add Fixed Item</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Type</FormLabel>
                                    <Select
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="income">Income (수입)</SelectItem>
                                            <SelectItem value="expense">Expense (지출)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="category_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Category</FormLabel>
                                    <Select
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select category" />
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
                            name="amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Amount</FormLabel>
                                    <FormControl>
                                        <Input type="number" placeholder="0" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. Netflix Subscription" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="day_of_month"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Day of Month (1-31)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={31}
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Add Item
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
