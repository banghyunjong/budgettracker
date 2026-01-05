import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type Family = Database['public']['Tables']['families']['Row']
type FamilyMember = Database['public']['Tables']['family_members']['Row'] & {
    users?: { email: string; full_name: string | null }
}

type ViewMode = 'individual' | 'combined'

interface FamilyState {
    family: Family | null
    members: FamilyMember[]
    viewMode: ViewMode
    loading: boolean

    loadFamily: () => Promise<void>
    setViewMode: (mode: ViewMode) => void
    getFamilyId: () => string | null
}

export const useFamilyStore = create<FamilyState>((set, get) => ({
    family: null,
    members: [],
    viewMode: 'individual',
    loading: false,

    loadFamily: async () => {
        try {
            set({ loading: true })
            const { data: userData } = await supabase.auth.getUser()
            if (!userData.user) return

            // 현재 사용자의 가족 정보 조회
            const { data: user } = await supabase
                .from('users')
                .select('family_id')
                .eq('id', userData.user.id)
                .single()

            if (!user?.family_id) {
                console.log('No family assigned to user')
                return
            }

            // 가족 정보 조회
            const { data: familyData } = await supabase
                .from('families')
                .select('*')
                .eq('id', user.family_id)
                .single()

            // 가족 구성원 조회
            const { data: membersData, error: membersError } = await supabase
                .from('family_members')
                .select('*')
                .eq('family_id', user.family_id)

            if (membersError) {
                console.error('Members query error:', membersError)
            }

            // 각 구성원의 사용자 정보 조회
            const membersWithUsers = await Promise.all(
                (membersData || []).map(async (member) => {
                    const { data: userData } = await supabase
                        .from('users')
                        .select('email, full_name')
                        .eq('id', member.user_id)
                        .single()

                    return {
                        ...member,
                        users: userData || { email: '알 수 없음', full_name: null }
                    }
                })
            )

            set({
                family: familyData,
                members: membersWithUsers
            })
        } catch (error) {
            console.error('Error loading family:', error)
        } finally {
            set({ loading: false })
        }
    },

    setViewMode: (mode: ViewMode) => {
        set({ viewMode: mode })
    },

    getFamilyId: () => {
        return get().family?.id || null
    }
}))
