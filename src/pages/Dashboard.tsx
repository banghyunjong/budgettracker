import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Settings, UserCog, LogOut } from 'lucide-react'
import CalendarView from '@/components/calendar/CalendarView'

export default function Dashboard() {
    const { user, signOut } = useAuthStore()

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="sticky top-0 z-10 border-b bg-white shadow-sm">
                <div className="flex items-center justify-between px-3 py-3 sm:px-4 sm:py-4">
                    <h1 className="text-lg font-bold sm:text-2xl">가계부</h1>
                    <div className="flex items-center gap-2 sm:gap-4">
                        <span className="hidden max-w-[150px] truncate text-sm text-gray-600 sm:inline sm:max-w-none">
                            {user?.email}
                        </span>
                        <button
                            onClick={() => signOut()}
                            className="flex items-center gap-1.5 rounded bg-red-500 px-3 py-1.5 text-sm text-white hover:bg-red-600 sm:gap-2 sm:px-4 sm:py-2"
                        >
                            <LogOut size={16} className="sm:h-[18px] sm:w-[18px]" />
                            <span className="hidden sm:inline">로그아웃</span>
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
                        to="/budget"
                        className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors hover:bg-gray-100"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <Settings size={18} />
                        </div>
                        <span className="text-xs text-gray-700">예산관리</span>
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
