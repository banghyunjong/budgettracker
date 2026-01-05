import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useFamilyStore } from '@/store/familyStore'
import { Settings, UserCog, LogOut, Calculator } from 'lucide-react'
import CalendarView from '@/components/calendar/CalendarView'

export default function Dashboard() {
    const { user, signOut } = useAuthStore()
    const { loadFamily } = useFamilyStore()

    useEffect(() => {
        loadFamily()
    }, [])

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-white shadow-sm">
                <div className="mx-auto flex max-w-4xl items-center justify-between p-4">
                    <h1 className="text-xl font-bold">가계부</h1>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">{user?.email}</span>
                        <button
                            onClick={() => signOut()}
                            className="rounded-full p-2 hover:bg-gray-100"
                            aria-label="로그아웃"
                        >
                            <LogOut size={20} />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto max-w-4xl p-4 sm:p-6 pb-20">
                {/* 캘린더 */}
                <CalendarView />
            </main>

            {/* 하단 아이콘 네비게이션 */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
                <div className="mx-auto max-w-4xl flex justify-around items-center py-3">
                    <Link
                        to="/add-transaction"
                        className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors hover:bg-gray-100"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 text-white shadow-md">
                            <span className="text-2xl font-light">+</span>
                        </div>
                        <span className="text-xs text-gray-700">입력</span>
                    </Link>

                    <Link
                        to="/budget-management"
                        className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors hover:bg-gray-100"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                            <Calculator size={18} />
                        </div>
                        <span className="text-xs text-gray-700">예산관리</span>
                    </Link>

                    <Link
                        to="/budget"
                        className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors hover:bg-gray-100"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <Settings size={18} />
                        </div>
                        <span className="text-xs text-gray-700">고정내역</span>
                    </Link>

                    <Link
                        to="/admin"
                        className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors hover:bg-gray-100"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                            <UserCog size={18} />
                        </div>
                        <span className="text-xs text-gray-700">관리자</span>
                    </Link>
                </div>
            </div>
        </div>
    )
}
