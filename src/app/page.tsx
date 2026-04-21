'use client'

import { useUserStore } from '@/store/userStore'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { Utensils, Clock, Smartphone, ChevronRight } from 'lucide-react'

export default function Home() {
  const { user, isLoading } = useUserStore()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && user) {
      if (user.role === 'student') {
        router.push('/canteens')
      } else if (user.role === 'vendor') {
        router.push('/vendor/dashboard')
      }
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  // If user exists, they will be redirected by the useEffect
  if (user) return null

  return (
    <div className="flex-1">
      {/* Hero Section */}
      <section className="bg-white px-4 py-20 lg:py-32 overflow-hidden border-b border-gray-100">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-sm mb-6 border border-primary/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Live order tracking now available
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-gray-900 mb-8 max-w-4xl">
            Skip the queue. <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-400">
              Pre-order your food.
            </span>
          </h1>
          <p className="text-xl text-gray-500 mb-10 max-w-2xl leading-relaxed">
            Order ahead from your favorite campus canteens. Fresh food waiting for you, not the other way around.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link 
              href="/register" 
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary hover:bg-primary-dark text-white rounded-full font-bold text-lg transition-all shadow-lg shadow-primary/30 hover:scale-105 active:scale-95"
            >
              Get Started <ChevronRight className="h-5 w-5" />
            </Link>
            <Link 
              href="/login" 
              className="inline-flex items-center justify-center px-8 py-4 bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-900 rounded-full font-bold text-lg transition-all"
            >
              Log In
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section className="py-20 bg-gray-50 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 transform hover:-translate-y-1 transition-transform">
              <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mb-6">
                <Smartphone className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-900">Order Anywhere</h3>
              <p className="text-gray-600 leading-relaxed">
                Browse menues from all campus canteens right from your phone. Add to cart with one tap.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 transform hover:-translate-y-1 transition-transform">
              <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mb-6">
                <Clock className="h-7 w-7 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-900">Save Time</h3>
              <p className="text-gray-600 leading-relaxed">
                Track how many orders are ahead of you in real-time. Only head to the counter when it's ready.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 transform hover:-translate-y-1 transition-transform">
              <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mb-6">
                <Utensils className="h-7 w-7 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-900">For Canteens</h3>
              <p className="text-gray-600 leading-relaxed">
                Manage incoming orders smoothly with a real-time dashboard. Reduce counter crowding.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
