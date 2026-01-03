import { useEffect, useState } from 'react'
import { Plus, Calendar, CreditCard } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import AddInstallmentModal from './AddInstallmentModal'

type Installment = Database['public']['Tables']['installments']['Row']

export default function InstallmentsManager() {
    const [items, setItems] = useState<Installment[]>([])
    const [loading, setLoading] = useState(true)
    const [modalOpen, setModalOpen] = useState(false)

    const fetchItems = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('installments')
                .select('*')
                .order('start_date', { ascending: false })

            if (error) throw error
            if (data) setItems(data)
        } catch (error) {
            console.error('Error fetching installments:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchItems()
    }, [])

    const toggleActive = async (id: string, currentStatus: boolean) => {
        try {
            const { error } = await supabase
                .from('installments')
                .update({ active: !currentStatus })
                .eq('id', id)

            if (error) throw error
            fetchItems()
        } catch (error) {
            console.error('Error updating status:', error)
        }
    }

    const calculateMonthsRemaining = (endDate: string): number => {
        const end = new Date(endDate)
        const now = new Date()
        const diffTime = end.getTime() - now.getTime()
        const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30))
        return Math.max(0, diffMonths)
    }

    const formatDate = (dateString: string): string => {
        const date = new Date(dateString)
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        return `${year}.${month}`
    }

    const renderItems = () => {
        if (loading) {
            return <div className="py-8 text-center text-sm text-muted-foreground">로딩 중...</div>
        }

        if (items.length === 0) {
            return (
                <div className="py-12 text-center">
                    <p className="text-sm text-muted-foreground">등록된 할부가 없습니다</p>
                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => setModalOpen(true)}
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        추가하기
                    </Button>
                </div>
            )
        }

        return (
            <div className="space-y-3">
                {items.map((item) => {
                    const monthsRemaining = calculateMonthsRemaining(item.end_date)
                    const isExpired = monthsRemaining === 0

                    return (
                        <div
                            key={item.id}
                            className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                        >
                            <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-base leading-tight">
                                        {item.description || '할부 항목'}
                                    </h4>
                                    {!item.active && (
                                        <Badge variant="secondary" className="text-xs">비활성</Badge>
                                    )}
                                    {isExpired && item.active && (
                                        <Badge variant="destructive" className="text-xs">완료</Badge>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-sm">
                                        <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                                        <span className="font-bold text-blue-600">
                                            월 {item.monthly_amount.toLocaleString()}원
                                        </span>
                                        <span className="text-muted-foreground">
                                            / 총 {item.total_amount.toLocaleString()}원
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Calendar className="h-3.5 w-3.5" />
                                        <span>
                                            {formatDate(item.start_date)} ~ {formatDate(item.end_date)}
                                        </span>
                                        {!isExpired && (
                                            <span className="text-xs">
                                                ({monthsRemaining}개월 남음)
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <Switch
                                checked={item.active}
                                onCheckedChange={() => toggleActive(item.id, item.active)}
                                className="ml-4"
                            />
                        </div>
                    )
                })}
            </div>
        )
    }

    return (
        <Card className="w-full">
            <CardHeader className="space-y-3 pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xl">할부 관리</CardTitle>
                    <Button
                        size="sm"
                        onClick={() => setModalOpen(true)}
                        className="h-9 px-4"
                    >
                        <Plus className="mr-1.5 h-4 w-4" />
                        <span className="font-medium">추가</span>
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="px-4 pb-4">
                {renderItems()}
            </CardContent>

            <AddInstallmentModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                onSuccess={fetchItems}
            />
        </Card>
    )
}
