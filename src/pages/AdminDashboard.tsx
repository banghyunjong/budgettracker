import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { Database } from '@/types/database'
import { ArrowLeft, LogOut } from 'lucide-react'

type UserProfile = Database['public']['Tables']['users']['Row']

export default function AdminDashboard() {
    const { user, signOut } = useAuthStore()
    const [users, setUsers] = useState<UserProfile[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchUsers()
    }, [])

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            if (data) setUsers(data)
        } catch (error) {
            console.error('Error fetching users:', error)
            alert('Error fetching users')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="border-b bg-white shadow-sm">
                <div className="container mx-auto flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                        <Link
                            to="/"
                            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                        >
                            <ArrowLeft size={20} />
                            <span>Back to Dashboard</span>
                        </Link>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600">{user?.email}</span>
                        <button
                            onClick={() => signOut()}
                            className="flex items-center gap-2 rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600"
                        >
                            <LogOut size={18} />
                            Sign Out
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="container mx-auto p-6">
                <h1 className="mb-6 text-3xl font-bold">Admin Dashboard</h1>

                <div className="rounded-md border">
                    <div className="border-b bg-muted/50 p-4">
                        <h2 className="text-lg font-semibold">User Management</h2>
                    </div>
                    <div className="p-4">
                        {loading ? (
                            <div className="py-4 text-center">Loading users...</div>
                        ) : users.length === 0 ? (
                            <div className="py-4 text-center text-muted-foreground">No users found</div>
                        ) : (
                            <div className="relative w-full overflow-auto">
                                <table className="w-full caption-bottom text-sm">
                                    <thead className="[&_tr]:border-b">
                                        <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                            <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Email</th>
                                            <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Full Name</th>
                                            <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Joined At</th>
                                            <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="[&_tr:last-child]:border-0">
                                        {users.map((user) => (
                                            <tr key={user.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                                <td className="p-4 align-middle">{user.email}</td>
                                                <td className="p-4 align-middle">{user.full_name || '-'}</td>
                                                <td className="p-4 align-middle">{new Date(user.created_at).toLocaleDateString()}</td>
                                                <td className="p-4 align-middle">
                                                    <button className="text-primary hover:underline">Manage</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
