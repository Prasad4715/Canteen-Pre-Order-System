'use client'

import { useCartStore } from '@/store/cartStore'
import { useUserStore } from '@/store/userStore'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2, Trash2, Minus, Plus, ShoppingBag } from 'lucide-react'
import Link from 'next/link'

export default function CartPage() {
  const { items, canteenId, updateQuantity, removeItem, clearCart, getTotal } = useCartStore()
  const { user } = useUserStore()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCheckout = async () => {
    if (!user) {
      router.push('/login')
      return
    }
    if (!canteenId || items.length === 0) return

    setLoading(true)
    setError(null)

    // 1. Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        canteen_id: canteenId,
        status: 'pending',
        total_amount: getTotal()
      })
      .select()
      .single()

    if (orderError || !order) {
      setError(orderError?.message || 'Failed to place order')
      setLoading(false)
      return
    }

    // 2. Create order items
    const orderItemsToInsert = items.map(item => ({
      order_id: order.id,
      menu_item_id: item.id,
      quantity: item.quantity,
      price_at_time: item.price
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItemsToInsert)

    if (itemsError) {
      setError(itemsError.message)
      setLoading(false)
      return
    }

    // Success
    clearCart()
    router.push(`/student/orders/${order.id}`)
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 w-full text-center">
        <ShoppingBag className="mx-auto h-24 w-24 text-gray-200 mb-6" />
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h2>
        <p className="text-gray-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Link 
          href="/canteens" 
          className="inline-block bg-primary hover:bg-primary-dark text-white font-medium px-6 py-3 rounded-xl transition-colors shadow-sm"
        >
          Browse Canteens
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 w-full">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-6 border border-red-200">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-4">
          {items.map(item => (
            <div key={item.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-bold text-gray-900">{item.name}</h3>
                <p className="text-primary font-medium">${item.price.toFixed(2)}</p>
              </div>
              
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  className="p-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-medium min-w-[20px] text-center">{item.quantity}</span>
                <button 
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  className="p-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="font-bold text-gray-900 min-w-[60px] text-right">
                ${(item.price * item.quantity).toFixed(2)}
              </div>

              <button 
                onClick={() => removeItem(item.id)}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>

        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm sticky top-24">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h3>
            
            <div className="space-y-3 font-medium text-gray-600 mb-6 font-mono text-sm border-b border-dashed border-gray-200 pb-6">
              {items.map(item => (
                <div key={item.id} className="flex justify-between">
                  <span>{item.quantity}x {item.name}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center mb-8">
              <span className="text-gray-900 font-bold">Total</span>
              <span className="text-2xl font-bold text-primary">${getTotal().toFixed(2)}</span>
            </div>

            <div className="bg-orange-50 text-orange-800 p-3 rounded-lg text-sm font-medium mb-6 text-center border border-orange-100">
              Payment Method: Cash on Pickup
            </div>

            <button
              onClick={handleCheckout}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold py-4 px-4 rounded-xl transition-all shadow-md shadow-primary/20 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Confirm Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
