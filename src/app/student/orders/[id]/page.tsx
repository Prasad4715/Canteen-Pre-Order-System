'use client'

import { useEffect, useState, use } from 'react'
import { supabase } from '@/lib/supabase'
import { Order, Canteen, OrderItem } from '@/lib/types'
import { Loader2, ArrowLeft, CheckCircle2, ChefHat, Clock, Store } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

type OrderDetails = Order & { 
  canteen: Canteen,
  order_items: (OrderItem & { menu_item: { name: string } })[]
}

export default function OrderTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [order, setOrder] = useState<OrderDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [ordersAhead, setOrdersAhead] = useState(0)

  useEffect(() => {
    async function fetchOrder() {
      const { data } = await supabase
        .from('orders')
        .select(`
          *,
          canteen:canteens(*),
          order_items(*, menu_item:menu_items(name))
        `)
        .eq('id', id)
        .single()
      
      if (data) {
        setOrder(data as OrderDetails)
        fetchOrdersAhead(data.canteen_id, data.created_at)
      }
      setLoading(false)
    }

    async function fetchOrdersAhead(canteenId: string, createdAt: string) {
      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('canteen_id', canteenId)
        .in('status', ['pending', 'preparing'])
        .lt('created_at', createdAt)
      
      setOrdersAhead(count || 0)
    }

    fetchOrder()

    // Real-time subscription
    const subscription = supabase
      .channel(`order_${id}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'orders',
        filter: `id=eq.${id}`
      }, (payload) => {
        setOrder(prev => prev ? { ...prev, ...payload.new } : null)
        if (payload.new.status === 'ready' || payload.new.status === 'completed') {
          setOrdersAhead(0)
        }
      })
      .subscribe()

    // Also listen for any order updates in the same canteen to update queue count
    const queueSubscription = supabase
      .channel(`canteen_orders_${id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders'
      }, () => {
        if (order && (order.status === 'pending' || order.status === 'preparing')) {
          fetchOrdersAhead(order.canteen_id, order.created_at)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
      supabase.removeChannel(queueSubscription)
    }
  }, [id, order?.canteen_id, order?.created_at, order?.status])

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    )
  }

  if (!order) return <div className="text-center py-20 text-xl font-medium">Order not found</div>

  const getStatusDisplay = () => {
    const steps = [
      { id: 'pending', label: 'Received', icon: Clock },
      { id: 'preparing', label: 'Preparing', icon: ChefHat },
      { id: 'ready', label: 'Ready to Pickup', icon: Store },
      { id: 'completed', label: 'Completed', icon: CheckCircle2 }
    ]

    const currentIndex = steps.findIndex(s => s.id === order.status)
    const isCancelled = order.status === 'cancelled'

    if (isCancelled) {
      return (
        <div className="bg-red-50 text-red-700 p-6 rounded-2xl border border-red-200 text-center">
          <h3 className="text-xl font-bold mb-2">Order Cancelled</h3>
          <p>Please contact the canteen for more information.</p>
        </div>
      )
    }

    return (
      <div className="py-8">
        <div className="flex justify-between items-center relative">
          <div className="absolute left-0 top-1/2 w-full h-1 bg-gray-200 -z-10 -translate-y-1/2"></div>
          <div 
            className="absolute left-0 top-1/2 h-1 bg-primary -z-10 -translate-y-1/2 transition-all duration-500 ease-in-out"
            style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
          ></div>
          
          {steps.map((step, index) => {
            const isCompleted = index <= currentIndex
            const isCurrent = index === currentIndex
            const Icon = step.icon

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${
                  isCurrent ? 'bg-primary border-primary/20 text-white shadow-lg shadow-primary/40 scale-110' :
                  isCompleted ? 'bg-primary border-primary text-white' : 'bg-gray-100 border-gray-200 text-gray-400'
                }`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`mt-3 text-sm font-bold ${isCurrent ? 'text-primary' : isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                  {step.label}
                </span>
              </div>
            )
          })}
        </div>

        {(order.status === 'pending' || order.status === 'preparing') && (
          <div className="mt-12 bg-orange-50 border border-orange-100 p-6 rounded-2xl flex items-center gap-4 animate-fade-in">
            <div className="bg-orange-100 p-3 rounded-xl text-orange-600">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-orange-900 text-lg">
                {ordersAhead === 0 ? "You're next!" : `${ordersAhead} order${ordersAhead > 1 ? 's' : ''} ahead of you`}
              </h4>
              <p className="text-orange-700">We'll let you know once it's ready for pickup.</p>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 w-full">
      <Link href="/student/orders" className="inline-flex items-center text-gray-500 hover:text-gray-900 mb-8 transition-colors">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Orders
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Order #{order.id.slice(0, 8).toUpperCase()}</h1>
          <p className="text-gray-500">{order.canteen.name} • {format(new Date(order.created_at), 'MMM d, yyyy h:mm a')}</p>
        </div>

        {getStatusDisplay()}

        <div className="mt-12 pt-8 border-t border-dashed border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Order Details</h3>
          <div className="space-y-4">
            {order.order_items.map((item) => (
              <div key={item.id} className="flex justify-between items-center">
                <span className="text-gray-600"><span className="font-medium text-gray-900">{item.quantity}x</span> {item.menu_item.name}</span>
                <span className="font-medium text-gray-900">${(item.price_at_time * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-6 border-t border-gray-100 flex justify-between items-center text-lg">
            <span className="font-bold text-gray-900">Total</span>
            <span className="font-bold text-primary">${order.total_amount.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
