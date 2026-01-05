import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { useFamilyStore } from '@/store/familyStore'
import type { Database } from '@/types/database'
import { ArrowLeft, LogOut, ChevronRight, Users, Tag, CreditCard, LayoutGrid } from 'lucide-react'
import { Button } from '@/components/ui/button'

type UserProfile = Database['public']['Tables']['users']['Row']
type Category = Database['public']['Tables']['categories']['Row']

export default function AdminDashboard() {
    const { user, signOut } = useAuthStore()
    const { family, members, loadFamily } = useFamilyStore()

    // View state: 'menu' | 'family' | 'categories' | 'users'
    const [currentView, setCurrentView] = useState<'menu' | 'family' | 'categories' | 'users'>('menu')

    // Data state
    const [users, setUsers] = useState<UserProfile[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [loading, setLoading] = useState(false)

    // Family state
    const [familyName, setFamilyName] = useState('')
    const [memberEmail, setMemberEmail] = useState('')
    const [isEditingFamily, setIsEditingFamily] = useState(false)
    const [editedFamilyName, setEditedFamilyName] = useState('')

    // Category state
    const [newCategoryName, setNewCategoryName] = useState('')
    const [newCategoryType, setNewCategoryType] = useState<'income' | 'expense'>('expense')
    const [editingCategory, setEditingCategory] = useState<string | null>(null)
    const [editedCategoryName, setEditedCategoryName] = useState('')

    useEffect(() => {
        fetchUsers()
        loadFamily()
        fetchCategories()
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
        } finally {
            setLoading(false)
        }
    }

    const fetchCategories = async () => {
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('type', { ascending: false })
                .order('name')

            if (error) throw error
            setCategories(data || [])
        } catch (error) {
            console.error('Error fetching categories:', error)
        }
    }

    // --- Family Management Functions ---
    const createFamily = async () => {
        if (!familyName.trim()) {
            alert('가족 이름을 입력하세요')
            return
        }
        try {
            const { data: newFamily, error } = await supabase
                .from('families')
                .insert({ name: familyName, created_by: user?.id })
                .select()
                .single()

            if (error) throw error
            if (!newFamily) throw new Error('Failed to create family')

            // Add creator as admin
            await supabase.from('family_members').insert({
                family_id: newFamily.id,
                user_id: user?.id,
                role: 'admin'
            })

            // Update user's family_id
            await supabase.from('users').update({ family_id: newFamily.id }).eq('id', user?.id)

            alert('가족이 생성되었습니다!')
            setFamilyName('')
            loadFamily()
        } catch (error: any) {
            console.error('Error creating family:', error)
            alert('오류: ' + error.message)
        }
    }

    const addMember = async () => {
        if (!memberEmail.trim()) { alert('이메일을 입력하세요'); return }
        if (!family) return

        try {
            // Find user by email
            const { data: targetUser, error: userError } = await supabase
                .from('users').select('*').eq('email', memberEmail).single()

            if (userError || !targetUser) { alert('사용자를 찾을 수 없습니다'); return }
            if (targetUser.family_id) { alert('이미 가족에 속한 사용자입니다'); return }

            await supabase.from('family_members').insert({
                family_id: family.id,
                user_id: targetUser.id,
                role: 'member'
            })

            await supabase.from('users').update({ family_id: family.id }).eq('id', targetUser.id)

            alert('구성원이 추가되었습니다')
            setMemberEmail('')
            loadFamily()
        } catch (error) {
            console.error('Error adding member:', error)
            alert('추가 중 오류 발생')
        }
    }

    const removeMember = async (memberId: string, userId: string) => {
        if (!confirm('정말 삭제하시겠습니까?')) return
        try {
            await supabase.from('family_members').delete().eq('id', memberId)
            await supabase.from('users').update({ family_id: null }).eq('id', userId)
            loadFamily()
        } catch (error) {
            console.error('Error removing member:', error)
        }
    }

    const deleteFamily = async () => {
        if (!confirm('정말 가족을 삭제하시겠습니까?')) return
        if (!family) return
        try {
            await supabase.from('families').delete().eq('id', family.id)
            await supabase.from('users').update({ family_id: null }).eq('id', user?.id)
            loadFamily()
            alert('가족이 삭제되었습니다')
        } catch (error) {
            console.error('Error deleting family:', error)
        }
    }

    // --- Category Management Functions ---
    const addCategory = async () => {
        if (!newCategoryName.trim()) return
        try {
            const { error } = await supabase.from('categories').insert({
                name: newCategoryName,
                type: newCategoryType
            })
            if (error) throw error
            setNewCategoryName('')
            fetchCategories()
        } catch (error) {
            console.error('Error adding category:', error)
        }
    }

    const updateCategory = async (id: string) => {
        if (!editedCategoryName.trim()) return
        try {
            await supabase.from('categories').update({ name: editedCategoryName }).eq('id', id)
            setEditingCategory(null)
            fetchCategories()
        } catch (error) {
            console.error('Error updating category:', error)
        }
    }

    const deleteCategory = async (id: string) => {
        if (!confirm('삭제하시겠습니까?')) return
        try {
            await supabase.from('categories').delete().eq('id', id)
            fetchCategories()
        } catch (error) {
            console.error('Error deleting category:', error)
        }
    }


    // --- UI Components ---
    const MenuList = () => (
        <div className="space-y-6">
            <h2 className="text-xl font-bold px-2">설정</h2>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden divide-y divide-gray-100">
                <button
                    onClick={() => setCurrentView('family')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                            <Users size={20} />
                        </div>
                        <span className="font-medium text-gray-900">가족 관리</span>
                    </div>
                    <div className="flex items-center gap-2">
                        {family && <span className="text-sm text-gray-500">{family.name}</span>}
                        <ChevronRight size={20} className="text-gray-400" />
                    </div>
                </button>

                <button
                    onClick={() => setCurrentView('categories')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                            <Tag size={20} />
                        </div>
                        <span className="font-medium text-gray-900">카테고리 관리</span>
                    </div>
                    <ChevronRight size={20} className="text-gray-400" />
                </button>

                <button
                    onClick={() => setCurrentView('users')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                            <Users size={20} />
                        </div>
                        <span className="font-medium text-gray-900">전체 사용자</span>
                    </div>
                    <ChevronRight size={20} className="text-gray-400" />
                </button>
            </div>
        </div>
    )

    const FamilyView = () => (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-bold mb-4">가족 설정</h3>

                {!family ? (
                    <div className="flex gap-2">
                        <input
                            value={familyName}
                            onChange={(e) => setFamilyName(e.target.value)}
                            placeholder="가족 이름 입력"
                            className="flex-1 px-4 py-2 border rounded-lg"
                        />
                        <Button onClick={createFamily}>생성</Button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                            <div>
                                <p className="font-medium text-lg">{family.name}</p>
                                <p className="text-sm text-gray-500">생성일: {new Date(family.created_at).toLocaleDateString()}</p>
                            </div>
                            <Button variant="destructive" size="sm" onClick={deleteFamily}>가족 삭제</Button>
                        </div>

                        <div>
                            <h4 className="font-medium mb-3">구성원 ({members.length}명)</h4>
                            <div className="space-y-2">
                                {members.map((m) => (
                                    <div key={m.id} className="flex items-center justify-between p-3 bg-white border rounded-lg">
                                        <span>{m.users?.email}</span>
                                        {m.user_id !== user?.id && (
                                            <button onClick={() => removeMember(m.id, m.user_id)} className="text-red-500 text-sm">삭제</button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="pt-4 border-t">
                            <h4 className="font-medium mb-3">구성원 초대</h4>
                            <div className="flex gap-2">
                                <input
                                    value={memberEmail}
                                    onChange={(e) => setMemberEmail(e.target.value)}
                                    placeholder="이메일 주소"
                                    className="flex-1 px-4 py-2 border rounded-lg"
                                />
                                <Button onClick={addMember} variant="outline">초대</Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )

    const CategoryView = () => (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-bold mb-4">카테고리 설정</h3>

                <div className="flex gap-2 mb-6">
                    <select
                        className="px-3 py-2 border rounded-lg bg-white"
                        value={newCategoryType}
                        onChange={(e: any) => setNewCategoryType(e.target.value)}
                    >
                        <option value="expense">지출</option>
                        <option value="income">수입</option>
                    </select>
                    <input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="새 카테고리 이름"
                        className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <Button onClick={addCategory}>추가</Button>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    {['income', 'expense'].map((type) => (
                        <div key={type}>
                            <h4 className={`font-medium mb-3 ${type === 'income' ? 'text-blue-600' : 'text-red-600'}`}>
                                {type === 'income' ? '수입' : '지출'}
                            </h4>
                            <div className="space-y-2">
                                {categories.filter(c => c.type === type).map((cat) => (
                                    <div key={cat.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg group">
                                        {editingCategory === cat.id ? (
                                            <div className="flex gap-2 w-full">
                                                <input
                                                    value={editedCategoryName}
                                                    onChange={(e) => setEditedCategoryName(e.target.value)}
                                                    className="flex-1 px-2 py-1 border rounded bg-white"
                                                    autoFocus
                                                />
                                                <button onClick={() => updateCategory(cat.id)} className="text-green-600 text-sm">저장</button>
                                                <button onClick={() => setEditingCategory(null)} className="text-gray-500 text-sm">취소</button>
                                            </div>
                                        ) : (
                                            <>
                                                <span>{cat.name}</span>
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => {
                                                            setEditingCategory(cat.id)
                                                            setEditedCategoryName(cat.name)
                                                        }}
                                                        className="text-blue-500 text-sm"
                                                    >수정</button>
                                                    <button onClick={() => deleteCategory(cat.id)} className="text-red-500 text-sm">삭제</button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b">
                <div className="container mx-auto px-4 h-14 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        {currentView === 'menu' ? (
                            <Link to="/" className="text-gray-600 hover:text-gray-900">
                                <ArrowLeft size={20} />
                            </Link>
                        ) : (
                            <button onClick={() => setCurrentView('menu')} className="text-gray-600 hover:text-gray-900">
                                <ArrowLeft size={20} />
                            </button>
                        )}
                        <h1 className="font-semibold text-lg">
                            {currentView === 'menu' && '관리자 설정'}
                            {currentView === 'family' && '가족 관리'}
                            {currentView === 'categories' && '카테고리 관리'}
                            {currentView === 'users' && '사용자 목록'}
                        </h1>
                    </div>
                </div>
            </header>

            <main className="container mx-auto p-4 max-w-2xl">
                {currentView === 'menu' && <MenuList />}
                {currentView === 'family' && <FamilyView />}
                {currentView === 'categories' && <CategoryView />}
                {currentView === 'users' && (
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="text-lg font-bold mb-4">전체 사용자</h2>
                        <div className="divide-y">
                            {users.map(u => (
                                <div key={u.id} className="py-3 flex justify-between">
                                    <span>{u.email}</span>
                                    <span className="text-sm text-gray-500">{new Date(u.created_at).toLocaleDateString()}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}
