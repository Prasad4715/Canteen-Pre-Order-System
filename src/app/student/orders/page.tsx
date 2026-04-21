'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useUserStore } from '@/store/userStore'
import { Order, Canteen } from '@/lib/types'
import Link from 'next/link'
import { Loader2, Package, ArrowRight, Clock } from 'lucide-react'
import { format } from 'date-fns'

type OrderWithCanteen = Order & { canteen: Canteen }

export default function StudentOrdersPage() {
  const { user } = useUserStore()
  const [orders, setOrders] = useState<OrderWithCanteen[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchOrders() {
      if (!user) return
      const { data } = await supabase
        .from('orders')
        .select(`
          *,
          canteen:canteens(*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      
      if (data) setOrders(data as OrderWithCanteen[])
      setLoading(false)
    }
    fetchOrders()
  }, [user])

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'preparing': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'ready': return 'bg-green-100 text-green-800 border-green-200 animate-pulse'
      case 'completed': return 'bg-gray-100 text-gray-800 border-gray-200'
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 w-full">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
          <Package className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-500 mb-6">You haven't placed any orders. Go to canteens to start ordering!</p>
          <Link 
            href="/canteens" 
            className="inline-flex bg-primary hover:bg-primary-dark text-white font-medium px-6 py-3 rounded-xl transition-colors shadow-sm"
          >
            Browse Canteens
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <Link 
              key={order.id} 
              href={`/student/orders/${order.id}`}
              className="block bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all hover:border-primary/20 group"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-gray-900">{order.canteen?.name}</h3>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {format(new Date(order.created_at), 'MMM d, h:mm a')}
                    </span>
                    <span className="font-medium text-gray-900">${order.total_amount.toFixed(2)}</span>
                  </div>
                </div>
                
                <div className="hidden sm:flex text-primary opacity-0 group-hover:opacity-100 transition-opacity items-center gap-1 font-medium">
                  Track <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
