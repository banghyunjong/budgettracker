import { useEffect, useState } from 'react'
import { Plus, Calendar, TrendingUp, TrendingDown } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import AddRecurringItemModal from './AddRecurringItemModal'

type RecurringItem = Database['public']['Tables']['recurring_items']['Row']

export default function RecurringItemsManager() {
    const [items, setItems] = useState<RecurringItem[]>([])
    const [loading, setLoading] = useState(true)
    const [modalOpen, setModalOpen] = useState(false)

    const fetchItems = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('recurring_items')
                .select('*')
                .order('day_of_month', { ascending: true })

            if (error) throw error
            if (data) setItems(data)
        } catch (error) {
            console.error('Error fetching recurring items:', error)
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
                .from('recurring_items')
                .update({ active: !currentStatus })
                .eq('id', id)

            if (error) throw error
            fetchItems()
        } catch (error) {
            console.error('Error updating status:', error)
        }
    }

    const incomeItems = items.filter(item => item.type === 'income')
    const expenseItems = items.filter(item => item.type === 'expense')

    const renderItems = (filteredItems: RecurringItem[]) => {
        if (loading) {
            return <div className="py-8 text-center text-sm text-muted-foreground">로딩 중...</div>
        }

        if (filteredItems.length === 0) {
            return (
                <div className="py-12 text-center">
                    <p className="text-sm text-muted-foreground">등록된 항목이 없습니다</p>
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
                {filteredItems.map((item) => (
                    <div
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                    >
                        <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-base leading-tight">
                                    {item.description}
                                </h4>
                                {!item.active && (
                                    <Badge variant="secondary" className="text-xs">비활성</Badge>
                                )}
                            </div>
                            <div className="flex items-center gap-3 text-sm">
                                <span className={`font-bold ${item.type === 'income' ? 'text-blue-600' : 'text-red-600'}`}>
                                    {item.amount.toLocaleString()}원
                                </span>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>매월 {item.day_of_month}일</span>
                                </div>
                            </div>
                        </div>
                        <Switch
                            checked={item.active}
                            onCheckedChange={() => toggleActive(item.id, item.active)}
                            className="ml-4"
                        />
                    </div>
                ))}
            </div>
        )
    }

    return (
        <Card className="w-full">
            <CardHeader className="space-y-3 pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xl">고정 수입·지출</CardTitle>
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
                <Tabs defaultValue="expense" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                        <TabsTrigger value="income" className="flex items-center gap-1.5">
                            <TrendingUp className="h-4 w-4" />
                            <span>수입</span>
                            {incomeItems.length > 0 && (
                                <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-xs">
                                    {incomeItems.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="expense" className="flex items-center gap-1.5">
                            <TrendingDown className="h-4 w-4" />
                            <span>지출</span>
                            {expenseItems.length > 0 && (
                                <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-xs">
                                    {expenseItems.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="income" className="mt-0">
                        {renderItems(incomeItems)}
                    </TabsContent>

                    <TabsContent value="expense" className="mt-0">
                        {renderItems(expenseItems)}
                    </TabsContent>
                </Tabs>
            </CardContent>

            <AddRecurringItemModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={fetchItems}
            />
        </Card>
    )
}
