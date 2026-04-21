'use client'

import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useUserStore } from '@/store/userStore'

export default function Providers({ children }: { children: React.ReactNode }) {
  const { setUser, setIsLoading } = useUserStore()

  useEffect(() => {
    let mounted = true;

    async function getInitialUser() {
      const { data: { session }, error } = await supabase.auth.getSession()
      
      if (error || !session) {
        if (mounted) {
          setUser(null)
          setIsLoading(false)
        }
        return
      }

      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (mounted) {
        setUser(userData ? { ...userData } : null)
        setIsLoading(false)
      }
    }

    getInitialUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!session) {
        setUser(null)
        setIsLoading(false)
        return
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()
        
        setUser(userData ? { ...userData } : null)
        setIsLoading(false)
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setIsLoading(false)
      }
    })

    return () => {
      mounted = false;
      subscription.unsubscribe()
    }
  }, [setUser, setIsLoading])

  return <>{children}</>
}
