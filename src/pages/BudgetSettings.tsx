import { Link } from 'react-router-dom'
import { ArrowLeft, LogOut } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import RecurringItemsManager from '@/components/budget/RecurringItemsManager'
import InstallmentsManager from '../components/budget/InstallmentsManager' // Context: switched to relative import to resolve module detection issue

export default function BudgetSettings() {
    const { user, signOut } = useAuthStore()

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
                <div className="flex items-center justify-between px-3 py-3 sm:px-4 sm:py-4">
                    <Link
                        to="/"
                        className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 sm:gap-2"
                    >
                        <ArrowLeft size={20} />
                        <span className="text-sm sm:text-base">뒤로</span>
                    </Link>
                    <div className="flex items-center gap-2 sm:gap-4">
                        <span className="hidden text-sm text-gray-600 sm:inline">{user?.email}</span>
                        <button
                            onClick={() => signOut()}
                            className="flex items-center gap-1.5 rounded bg-red-500 px-3 py-1.5 text-sm text-white hover:bg-red-600 sm:gap-2 sm:px-4 sm:py-2"
                        >
                            <LogOut size={16} className="sm:h-[18px] sm:w-[18px]" />
                            <span className="hidden sm:inline">Sign Out</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="mx-auto max-w-2xl p-3 sm:p-4">
                <h1 className="mb-4 text-2xl font-bold sm:mb-6 sm:text-3xl">예산 관리</h1>

                <Tabs defaultValue="recurring" className="w-full">
                    <TabsList className="mb-3 grid w-full grid-cols-2 sm:mb-4">
                        <TabsTrigger value="recurring" className="text-sm sm:text-base">
                            고정 항목
                        </TabsTrigger>
                        <TabsTrigger value="installments" className="text-sm sm:text-base">
                            할부
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="recurring" className="mt-0">
                        <RecurringItemsManager />
                    </TabsContent>
                    <TabsContent value="installments" className="mt-0">
                        <InstallmentsManager />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    )
}
