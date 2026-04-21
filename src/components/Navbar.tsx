'use client'

import Link from 'next/link'
import { useUserStore } from '@/store/userStore'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Utensils, LogOut } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'

export function Navbar() {
  const { user } = useUserStore()
  const { items } = useCartStore()
  const router = useRouter()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const cartItemCount = items.reduce((acc, item) => acc + item.quantity, 0)

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-primary/10 p-2 rounded-xl group-hover:bg-primary/20 transition-colors">
                <Utensils className="h-6 w-6 text-primary" />
              </div>
              <span className="font-bold text-xl tracking-tight">Canteen<span className="text-primary">Pre</span></span>
            </Link>
          </div>

          <div className="flex items-center gap-6">
            {user?.role === 'vendor' && (
              <Link href="/vendor/dashboard" className="text-gray-600 hover:text-black font-medium transition-colors">
                Dashboard
              </Link>
            )}

            {user?.role === 'student' && (
              <Link href="/student/orders" className="text-gray-600 hover:text-black font-medium transition-colors">
                My Orders
              </Link>
            )}

            {user?.role === 'student' && (
              <Link href="/student/cart" className="relative group p-2">
                <ShoppingCart className="h-6 w-6 text-gray-700 group-hover:text-primary transition-colors" />
                {cartItemCount > 0 && (
                  <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-1 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-primary rounded-full">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-4">
                <div className="hidden md:block text-sm text-right">
                  <p className="font-medium text-gray-900 leading-tight">{user.full_name}</p>
                  <p className="text-gray-500 text-xs capitalize leading-tight">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-full hover:bg-red-50"
                  title="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/login" className="text-gray-700 hover:text-black font-medium px-3 py-2 transition-colors">
                  Login
                </Link>
                <Link href="/register" className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl font-medium transition-colors shadow-sm shadow-primary/20">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
