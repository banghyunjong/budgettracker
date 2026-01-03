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
            <main className="mx-auto max-w-4xl p-4 sm:p-6">
                {/* 캘린더 */}
                <CalendarView />

                {/* 빠른 액션 */}
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <Link
                        to="/budget"
                        className="flex items-center gap-3 rounded-lg border bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <Settings size={20} />
                        </div>
                        <div>
                            <h3 className="font-semibold">예산 관리</h3>
                            <p className="text-xs text-gray-600">고정 항목 및 카테고리 설정</p>
                        </div>
                    </Link>

                    <Link
                        to="/admin"
                        className="flex items-center gap-3 rounded-lg border bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                            <UserCog size={20} />
                        </div>
                        <div>
                            <h3 className="font-semibold">관리자</h3>
                            <p className="text-xs text-gray-600">사용자 관리</p>
                        </div>
                    </Link>
                </div>
            </main>
        </div>
    )
}
