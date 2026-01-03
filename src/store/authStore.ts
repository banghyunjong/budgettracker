import { create } from 'zustand'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface AuthState {
    user: User | null
    session: Session | null
    isLoading: boolean
    isAdmin: boolean
    setUser: (user: User | null) => void
    setSession: (session: Session | null) => void
    setIsAdmin: (isAdmin: boolean) => void
    checkSession: () => Promise<void>
    signOut: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    session: null,
    isLoading: true,
    isAdmin: false,
    setUser: (user) => set({ user }),
    setSession: (session) => set({ session }),
    setIsAdmin: (isAdmin) => set({ isAdmin }),
    checkSession: async () => {
        try {
            set({ isLoading: true })
            const { data: { session } } = await supabase.auth.getSession()

            if (session) {
                // Ensure user exists in public.users table
                const { error: upsertError } = await supabase
                    .from('users')
                    .upsert({
                        id: session.user.id,
                        email: session.user.email || '',
                        full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || null,
                        avatar_url: session.user.user_metadata?.avatar_url || null,
                        updated_at: new Date().toISOString(),
                    }, {
                        onConflict: 'id'
                    })

                if (upsertError) {
                    console.error('Error upserting user:', upsertError)
                }

                set({ session, user: session.user })
                // Check admin logic here later
            } else {
                set({ session: null, user: null })
            }
        } catch (error) {
            console.error('Error checking session:', error)
        } finally {
            set({ isLoading: false })
        }
    },
    signOut: async () => {
        await supabase.auth.signOut()
        set({ session: null, user: null })
    },
}))
