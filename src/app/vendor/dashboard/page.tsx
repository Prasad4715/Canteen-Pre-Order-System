'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useUserStore } from '@/store/userStore'
import { Canteen, Order, OrderItem } from '@/lib/types'
import { Loader2, Plus, RefreshCw, CheckCircle2 } from 'lucide-react'
import { format } from 'date-fns'

type OrderDetails = Order & { 
  user: { full_name: string },
  order_items: (OrderItem & { menu_item: { name: string } })[]
}

export default function VendorDashboard() {
  const { user } = useUserStore()
  const [canteen, setCanteen] = useState<Canteen | null>(null)
  const [orders, setOrders] = useState<OrderDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')

  useEffect(() => {
    async function fetchVendorData() {
      if (!user) return
      
      const { data: canteenData, error: canteenError } = await supabase
        .from('canteens')
        .select('*')
        .eq('vendor_id', user.id)
        .single()
      
      if (canteenError && canteenError.code !== 'PGRST116') {
        setErrorMsg(canteenError.message)
        setLoading(false)
        return
      }
      
      if (canteenData) {
        setCanteen(canteenData)
        await fetchOrders(canteenData.id)
      } else {
        setLoading(false)
      }
    }

    fetchVendorData()
  }, [user])

  async function fetchOrders(canteenId: string) {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        user:users(full_name),
        order_items(*, menu_item:menu_items(name))
      `)
      .eq('canteen_id', canteenId)
      .in('status', ['pending', 'preparing', 'ready'])
      .order('created_at', { ascending: true })
    
    if (error) {
      setErrorMsg(error.message)
    }
    
    if (data) setOrders(data as unknown as OrderDetails[])
    setLoading(false)
  }

  useEffect(() => {
    if (!canteen) return

    const subscription = supabase
      .channel('vendor_dashboard')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'orders',
        filter: `canteen_id=eq.${canteen.id}`
      }, () => {
        // Refetch to get fresh joined data easily
        fetchOrders(canteen.id)
      })
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [canteen])

  const handleCreateCanteen = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)
    setErrorMsg(null)
    const { data, error } = await supabase
      .from('canteens')
      .insert({ name, description: desc, vendor_id: user.id })
      .select()
      .single()
    
    if (error) {
      setErrorMsg(error.message)
    } else if (data) {
      setCanteen(data)
    }
    setLoading(false)
  }

  const updateOrderStatus = async (orderId: string, currentStatus: string) => {
    const nextStatusMap: Record<string, string> = {
      'pending': 'preparing',
      'preparing': 'ready',
      'ready': 'completed'
    }
    const targetStatus = nextStatusMap[currentStatus]
    if (!targetStatus) return

    await supabase
      .from('orders')
      .update({ status: targetStatus })
      .eq('id', orderId)
    
    // Optimistic UI update
    if (targetStatus === 'completed') {
      setOrders(orders.filter(o => o.id !== orderId))
    } else {
      setOrders(orders.map(o => o.id === orderId ? { ...o, status: targetStatus as any } : o))
    }
  }

  if (errorMsg) {
    return (
      <div className="bg-red-50 text-red-700 p-6 rounded-2xl border border-red-200 text-center max-w-2xl mx-auto mt-10">
        <h3 className="text-xl font-bold mb-2">Error Loading Dashboard</h3>
        <p>{errorMsg}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center py-20">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    )
  }

  if (!canteen) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm max-w-2xl">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Setup Your Canteen</h2>
        {errorMsg && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-6 border border-red-200">
            {errorMsg}
          </div>
        )}
        <form onSubmit={handleCreateCanteen} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Canteen Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-primary focus:border-primary"
              placeholder="e.g. Central Cafeteria"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-primary focus:border-primary min-h-[100px]"
              placeholder="Tell students about your food..."
            />
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium py-3 rounded-xl transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" />
            Create Canteen
          </button>
        </form>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 leading-tight">Live Orders</h1>
          <p className="text-gray-500 font-medium">Manage pending and preparing orders.</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-gray-50 border border-dashed border-gray-300 rounded-3xl p-12 text-center">
          <RefreshCw className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-600 mb-2">No active orders</h3>
          <p className="text-gray-500">New orders will appear here in real-time.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {orders.map(order => (
            <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <div>
                  <h3 className="font-bold text-gray-900">{order.user?.full_name || 'Student'}</h3>
                  <p className="text-xs text-gray-500 font-medium">{format(new Date(order.created_at), 'MMM d, h:mm a')} • #{order.id.slice(0,6).toUpperCase()}</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold capitalize border
                  ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : ''}
                  ${order.status === 'preparing' ? 'bg-blue-100 text-blue-800 border-blue-200' : ''}
                  ${order.status === 'ready' ? 'bg-green-100 text-green-800 border-green-200 animate-pulse' : ''}
                `}>
                  {order.status}
                </div>
              </div>
              
              <div className="p-6 flex-1 text-sm border-b border-gray-100">
                <div className="space-y-3 font-medium text-gray-700">
                  {order.order_items.map(item => (
                    <div key={item.id} className="flex justify-between items-center border-b border-dashed border-gray-200 pb-2 last:border-0 last:pb-0">
                      <span className="flex items-center gap-3">
                        <span className="bg-gray-100 text-gray-900 rounded-md w-6 h-6 flex items-center justify-center text-xs font-bold">{item.quantity}</span>
                        {item.menu_item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 bg-gray-50/50">
                {order.status === 'pending' && (
                  <button
                    onClick={() => updateOrderStatus(order.id, order.status)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-sm shadow-blue-600/20"
                  >
                    Accept & Prepare
                  </button>
                )}
                {order.status === 'preparing' && (
                  <button
                    onClick={() => updateOrderStatus(order.id, order.status)}
                    className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-colors shadow-sm shadow-green-600/20 flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-5 h-5" /> Mark Ready
                  </button>
                )}
                {order.status === 'ready' && (
                  <button
                    onClick={() => updateOrderStatus(order.id, order.status)}
                    className="w-full py-3 bg-gray-900 hover:bg-black text-white font-bold rounded-xl transition-colors shadow-sm"
                  >
                    Handed to Student (Complete)
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
