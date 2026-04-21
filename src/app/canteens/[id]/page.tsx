'use client'

import { useEffect, useState, use } from 'react'
import { supabase } from '@/lib/supabase'
import { Canteen, MenuItem } from '@/lib/types'
import { Loader2, Plus, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useCartStore } from '@/store/cartStore'

export default function CanteenMenuPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [canteen, setCanteen] = useState<Canteen | null>(null)
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)

  const addItemToCart = useCartStore(state => state.addItem)
  const cartCanteenId = useCartStore(state => state.canteenId)

  useEffect(() => {
    async function fetchData() {
      const { data: cData } = await supabase.from('canteens').select('*').eq('id', id).single()
      if (cData) setCanteen(cData)

      const { data: mData } = await supabase.from('menu_items').select('*').eq('canteen_id', id).eq('is_available', true)
      if (mData) setMenuItems(mData)

      setLoading(false)
    }
    fetchData()
  }, [id])

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    )
  }

  if (!canteen) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center">
        <h1 className="text-3xl font-bold mb-4">Canteen Not Found</h1>
        <Link href="/canteens" className="text-primary hover:underline">Return to Canteens</Link>
      </div>
    )
  }

  const handleAddToCart = (item: MenuItem) => {
    if (cartCanteenId && cartCanteenId !== canteen.id) {
      if (window.confirm('Adding items from a different canteen will clear your current cart. Continue?')) {
        addItemToCart(item, canteen.id)
      }
    } else {
      addItemToCart(item, canteen.id)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      <Link href="/canteens" className="inline-flex items-center text-gray-500 hover:text-gray-900 mb-6 transition-colors">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Canteens
      </Link>

      <div className="mb-10">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">{canteen.name}</h1>
        <p className="text-gray-500 text-lg">{canteen.description}</p>
      </div>

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Menu</h2>
      </div>

      {menuItems.length === 0 ? (
        <div className="bg-gray-50 rounded-2xl p-12 text-center border border-gray-100">
          <p className="text-gray-500 text-lg">No menu items available at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {menuItems.map(item => (
            <div key={item.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
              {item.image_url ? (
                <div className="h-48 w-full bg-gray-100">
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="h-32 w-full bg-orange-50 flex items-center justify-center">
                  <span className="text-orange-200 font-bold text-xl">{item.name.charAt(0)}</span>
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-gray-900">{item.name}</h3>
                    <span className="font-bold text-primary">${item.price.toFixed(2)}</span>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">{item.description}</p>
                </div>
                <button
                  onClick={() => handleAddToCart(item)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-50 hover:bg-primary hover:text-white text-gray-900 font-medium rounded-xl transition-colors border border-gray-200 hover:border-primary"
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
