'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useUserStore } from '@/store/userStore'
import { Canteen, MenuItem } from '@/lib/types'
import { Loader2, Plus, Pencil, Trash2, Eye, EyeOff } from 'lucide-react'

export default function VendorMenuPage() {
  const { user } = useUserStore()
  const [canteen, setCanteen] = useState<Canteen | null>(null)
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [formData, setFormData] = useState({ name: '', description: '', price: '', image_url: '' })
  const [submitting, setSubmitting] = useState(false)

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
        const { data: items, error: itemsError } = await supabase
          .from('menu_items')
          .select('*')
          .eq('canteen_id', canteenData.id)
          .order('created_at', { ascending: false })
        
        if (itemsError) setErrorMsg(itemsError.message)
        if (items) setMenuItems(items)
      }
      setLoading(false)
    }

    fetchVendorData()
  }, [user])

  const handleOpenModal = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item)
      setFormData({
        name: item.name,
        description: item.description || '',
        price: item.price.toString(),
        image_url: item.image_url || ''
      })
    } else {
      setEditingItem(null)
      setFormData({ name: '', description: '', price: '', image_url: '' })
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canteen) return
    setSubmitting(true)

    const payload = {
      canteen_id: canteen.id,
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      image_url: formData.image_url
    }

    if (editingItem) {
      const { data, error } = await supabase
        .from('menu_items')
        .update(payload)
        .eq('id', editingItem.id)
        .select()
        .single()
      
      if (data && !error) {
        setMenuItems(menuItems.map(item => item.id === editingItem.id ? data : item))
        setIsModalOpen(false)
      }
    } else {
      const { data, error } = await supabase
        .from('menu_items')
        .insert(payload)
        .select()
        .single()
      
      if (data && !error) {
        setMenuItems([data, ...menuItems])
        setIsModalOpen(false)
      }
    }
    setSubmitting(false)
  }

  const toggleAvailability = async (item: MenuItem) => {
    const { data } = await supabase
      .from('menu_items')
      .update({ is_available: !item.is_available })
      .eq('id', item.id)
      .select()
      .single()
    
    if (data) {
      setMenuItems(menuItems.map(m => m.id === item.id ? data : m))
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      await supabase.from('menu_items').delete().eq('id', id)
      setMenuItems(menuItems.filter(m => m.id !== id))
    }
  }

  if (errorMsg) {
    return (
      <div className="bg-red-50 text-red-700 p-6 rounded-2xl border border-red-200 text-center max-w-2xl mx-auto mt-10">
        <h3 className="text-xl font-bold mb-2">Error Loading Menu</h3>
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
      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-center">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Canteen not found</h2>
        <p className="text-gray-500">Please setup your canteen in the Dashboard first.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 leading-tight">Menu Items</h1>
          <p className="text-gray-500 font-medium">Manage what you offer to students.</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium px-5 py-2.5 rounded-xl shadow-sm shadow-primary/20 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      {menuItems.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-sm">
          <p className="text-gray-500 mb-4">You don't have any items in your menu yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium text-sm">
                <th className="py-4 px-6">Item</th>
                <th className="py-4 px-6">Price</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {menuItems.map(item => (
                <tr key={item.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-4">
                      {item.image_url ? (
                        <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-orange-50 text-orange-200 flex items-center justify-center font-bold text-lg shrink-0">
                          {item.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500 truncate max-w-[200px]">{item.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-medium text-gray-900">${item.price.toFixed(2)}</td>
                  <td className="py-4 px-6">
                    <button
                      onClick={() => toggleAvailability(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                        item.is_available 
                          ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' 
                          : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                      }`}
                    >
                      {item.is_available ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {item.is_available ? 'Available' : 'Sold Out'}
                    </button>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleOpenModal(item)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
            </h2>
            <p className="text-gray-500 mb-6 text-sm">Fill in the details for your food item.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-primary focus:border-primary focus:outline-none"
                  placeholder="E.g. Chicken Burguer"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: e.target.value})}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-primary focus:border-primary focus:outline-none"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                  <input
                    type="url"
                    value={formData.image_url}
                    onChange={e => setFormData({...formData, image_url: e.target.value})}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-primary focus:border-primary focus:outline-none"
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-primary focus:border-primary focus:outline-none min-h-[80px]"
                  placeholder="Delicious classic burguer..."
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white font-medium rounded-xl transition-all shadow-sm shadow-primary/20 disabled:opacity-50 flex items-center justify-center min-w-[100px]"
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
