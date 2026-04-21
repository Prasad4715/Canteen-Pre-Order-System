'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Canteen } from '@/lib/types'
import Link from 'next/link'
import { Store, Loader2 } from 'lucide-react'

export default function CanteensPage() {
  const [canteens, setCanteens] = useState<Canteen[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCanteens() {
      const { data } = await supabase.from('canteens').select('*')
      if (data) setCanteens(data)
      setLoading(false)
    }
    fetchCanteens()
  }, [])

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
      <h1 className="text-4xl font-bold text-gray-900 mb-2">Campus Canteens</h1>
      <p className="text-gray-500 mb-10 text-lg">Select a canteen to view their menu and order.</p>

      {canteens.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
          <Store className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">No Canteens Available</h3>
          <p className="text-gray-500">There are currently no canteens registered in the system.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {canteens.map(canteen => (
            <Link 
              href={`/canteens/${canteen.id}`} 
              key={canteen.id}
              className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300 transform hover:-translate-y-1"
            >
              <div className="h-48 bg-gray-200 relative overflow-hidden">
                {canteen.image_url ? (
                  <img src={canteen.image_url} alt={canteen.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary/10 to-orange-100 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                    <Store className="h-16 w-16 text-primary/40" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="text-2xl font-bold text-gray-900 group-hover:text-primary transition-colors mb-2">{canteen.name}</h3>
                <p className="text-gray-600 line-clamp-2">{canteen.description || 'A great place to eat.'}</p>
                <div className="mt-6 flex items-center text-primary font-medium">
                  View Menu
                  <svg className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
