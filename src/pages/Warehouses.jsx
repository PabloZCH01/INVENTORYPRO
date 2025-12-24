import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiHome, FiPlus, FiEdit2, FiTrash2, FiSearch, FiMapPin,
  FiPackage, FiBox, FiDollarSign, FiPhone, FiMail, FiUser
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import Modal from '../components/UI/Modal'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import ConfirmDialog from '../components/UI/ConfirmDialog'
import EmptyState from '../components/UI/EmptyState'
import { useTheme } from '../context/ThemeContext'

export default function Warehouses() {
  const { isDark } = useTheme()
  const [loading, setLoading] = useState(true)
  const [warehouses, setWarehouses] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [warehouseToDelete, setWarehouseToDelete] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    email: '',
    manager: '',
    capacity: '',
    status: 'active'
  })

  // Theme classes
  const cardBg = isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200 shadow-sm'
  const textPrimary = isDark ? 'text-white' : 'text-gray-800'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const textMuted = isDark ? 'text-gray-500' : 'text-gray-400'
  const inputClass = isDark 
    ? 'bg-dark-300 border-gray-700 text-white placeholder-gray-500' 
    : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400'

  // Cargar almacenes desde localStorage
  const loadWarehouses = () => {
    try {
      const saved = localStorage.getItem('warehouses')
      const savedWarehouses = saved ? JSON.parse(saved) : []
      
      // Calcular estadísticas de cada almacén
      const savedProducts = localStorage.getItem('products')
      const products = savedProducts ? JSON.parse(savedProducts) : []
      
      const warehousesWithStats = savedWarehouses.map(wh => {
        const warehouseProducts = products.filter(p => p.warehouse === wh.name)
        return {
          ...wh,
          totalProducts: warehouseProducts.length,
          totalStock: warehouseProducts.reduce((sum, p) => sum + (p.stock || 0), 0),
          totalValue: warehouseProducts.reduce((sum, p) => sum + ((p.purchasePrice || 0) * (p.stock || 0)), 0)
        }
      })
      
      setWarehouses(warehousesWithStats)
    } catch (error) {
      console.error('Error loading warehouses:', error)
      setWarehouses([])
    }
  }

  // Guardar almacenes en localStorage
  const saveWarehouses = (newWarehouses) => {
    // Guardar sin estadísticas (se calculan al cargar)
    const warehousesToSave = newWarehouses.map(({ totalProducts, totalStock, totalValue, ...wh }) => wh)
    localStorage.setItem('warehouses', JSON.stringify(warehousesToSave))
    loadWarehouses() // Recargar con estadísticas
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadWarehouses()
      setLoading(false)
    }, 300)
    return () => clearTimeout(timer)
  }, [])

  const filteredWarehouses = warehouses.filter(warehouse =>
    warehouse.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (warehouse.code && warehouse.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (warehouse.address && warehouse.address.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const openNewModal = () => {
    setEditingWarehouse(null)
    setFormData({
      name: '',
      code: '',
      address: '',
      phone: '',
      email: '',
      manager: '',
      capacity: '',
      status: 'active'
    })
    setShowModal(true)
  }

  const openEditModal = (warehouse) => {
    setEditingWarehouse(warehouse)
    setFormData({
      name: warehouse.name,
      code: warehouse.code || '',
      address: warehouse.address || '',
      phone: warehouse.phone || '',
      email: warehouse.email || '',
      manager: warehouse.manager || '',
      capacity: warehouse.capacity ? warehouse.capacity.toString() : '',
      status: warehouse.status || 'active'
    })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      toast.error('El nombre del almacén es requerido')
      return
    }

    // Verificar nombre duplicado
    const duplicate = warehouses.find(w => 
      w.name.toLowerCase() === formData.name.trim().toLowerCase() && 
      w.id !== editingWarehouse?.id
    )
    if (duplicate) {
      toast.error('Ya existe un almacén con ese nombre')
      return
    }
    
    if (editingWarehouse) {
      const oldName = editingWarehouse.name
      const updated = warehouses.map(w => 
        w.id === editingWarehouse.id 
          ? { ...w, ...formData, name: formData.name.trim(), capacity: parseInt(formData.capacity) || 0 }
          : w
      )
      saveWarehouses(updated)
      
      // Actualizar productos si cambió el nombre
      if (oldName !== formData.name.trim()) {
        const savedProducts = localStorage.getItem('products')
        if (savedProducts) {
          const products = JSON.parse(savedProducts)
          const updatedProducts = products.map(p => 
            p.warehouse === oldName ? { ...p, warehouse: formData.name.trim() } : p
          )
          localStorage.setItem('products', JSON.stringify(updatedProducts))
        }
      }
      
      toast.success('Almacén actualizado correctamente')
    } else {
      const newWarehouse = {
        id: Date.now(),
        name: formData.name.trim(),
        code: formData.code.trim(),
        address: formData.address.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        manager: formData.manager.trim(),
        capacity: parseInt(formData.capacity) || 0,
        status: formData.status
      }
      saveWarehouses([...warehouses, newWarehouse])
      toast.success('Almacén creado correctamente')
    }
    
    setShowModal(false)
  }

  const handleDelete = (warehouse) => {
    setWarehouseToDelete(warehouse)
    setShowDeleteConfirm(true)
  }

  const confirmDelete = () => {
    // Verificar si hay productos en este almacén
    const savedProducts = localStorage.getItem('products')
    const products = savedProducts ? JSON.parse(savedProducts) : []
    const productsInWarehouse = products.filter(p => p.warehouse === warehouseToDelete.name)
    
    if (productsInWarehouse.length > 0) {
      toast.error(`No se puede eliminar. Hay ${productsInWarehouse.length} productos en este almacén.`)
      setShowDeleteConfirm(false)
      setWarehouseToDelete(null)
      return
    }
    
    const updated = warehouses.filter(w => w.id !== warehouseToDelete.id)
    saveWarehouses(updated)
    toast.success('Almacén eliminado correctamente')
    setShowDeleteConfirm(false)
    setWarehouseToDelete(null)
  }

  if (loading) return <LoadingPage />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${textPrimary}`}>Almacenes</h1>
          <p className={`mt-1 ${textSecondary}`}>Gestiona las ubicaciones de tu inventario</p>
        </div>
        <button onClick={openNewModal} className="btn-primary flex items-center gap-2">
          <FiPlus size={20} />
          Nuevo Almacén
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-600/20 rounded-xl flex items-center justify-center">
              <FiHome className="text-primary-400" size={24} />
            </div>
            <div>
              <p className={`text-sm ${textSecondary}`}>Total Almacenes</p>
              <p className={`text-2xl font-bold ${textPrimary}`}>{warehouses.length}</p>
            </div>
          </div>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-600/20 rounded-xl flex items-center justify-center">
              <FiPackage className="text-emerald-400" size={24} />
            </div>
            <div>
              <p className={`text-sm ${textSecondary}`}>Productos Totales</p>
              <p className={`text-2xl font-bold ${textPrimary}`}>
                {warehouses.reduce((acc, w) => acc + w.totalProducts, 0)}
              </p>
            </div>
          </div>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-600/20 rounded-xl flex items-center justify-center">
              <FiBox className="text-purple-400" size={24} />
            </div>
            <div>
              <p className={`text-sm ${textSecondary}`}>Stock Total</p>
              <p className={`text-2xl font-bold ${textPrimary}`}>
                {warehouses.reduce((acc, w) => acc + w.totalStock, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-600/20 rounded-xl flex items-center justify-center">
              <FiDollarSign className="text-amber-400" size={24} />
            </div>
            <div>
              <p className={`text-sm ${textSecondary}`}>Valor Total</p>
              <p className={`text-2xl font-bold ${textPrimary}`}>
                ${warehouses.reduce((acc, w) => acc + w.totalValue, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Search */}
      <div className={`rounded-2xl border p-4 ${cardBg}`}>
        <div className="relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input
            type="text"
            placeholder="Buscar almacén..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-11"
          />
        </div>
      </div>

      {/* Warehouses Grid */}
      {filteredWarehouses.length === 0 ? (
        <EmptyState
          icon={FiHome}
          title="No hay almacenes"
          description="Crea tu primer almacén para comenzar a organizar tu inventario"
          actionLabel="Crear Almacén"
          onAction={openNewModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredWarehouses.map((warehouse, index) => (
              <motion.div
                key={warehouse.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: index * 0.05 }}
                className={`rounded-2xl border overflow-hidden card-hover ${cardBg}`}
              >
                {/* Header */}
                <div className="p-5 border-b border-gray-800/50">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        warehouse.status === 'active' 
                          ? 'bg-gradient-to-br from-primary-500 to-purple-600' 
                          : 'bg-gray-600'
                      }`}>
                        <FiHome className="text-white" size={24} />
                      </div>
                      <div>
                        <h3 className={`font-semibold ${textPrimary}`}>{warehouse.name}</h3>
                        <p className={`text-sm ${textMuted}`}>{warehouse.code}</p>
                      </div>
                    </div>
                    <span className={`badge ${warehouse.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                      {warehouse.status === 'active' ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="p-5 space-y-3">
                  <div className="flex items-start gap-2">
                    <FiMapPin className={`mt-0.5 ${textMuted}`} size={16} />
                    <p className={`text-sm ${textSecondary}`}>{warehouse.address}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiUser className={textMuted} size={16} />
                    <p className={`text-sm ${textSecondary}`}>{warehouse.manager}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiPhone className={textMuted} size={16} />
                    <p className={`text-sm ${textSecondary}`}>{warehouse.phone}</p>
                  </div>
                </div>

                {/* Stats */}
                <div className={`grid grid-cols-3 gap-2 p-4 ${isDark ? 'bg-dark-300' : 'bg-gray-50'}`}>
                  <div className="text-center">
                    <p className={`text-lg font-bold ${textPrimary}`}>{warehouse.totalProducts}</p>
                    <p className={`text-xs ${textMuted}`}>Productos</p>
                  </div>
                  <div className="text-center">
                    <p className={`text-lg font-bold ${textPrimary}`}>{warehouse.totalStock.toLocaleString()}</p>
                    <p className={`text-xs ${textMuted}`}>Stock</p>
                  </div>
                  <div className="text-center">
                    <p className={`text-lg font-bold ${textPrimary}`}>${(warehouse.totalValue / 1000).toFixed(0)}K</p>
                    <p className={`text-xs ${textMuted}`}>Valor</p>
                  </div>
                </div>

                {/* Actions */}
                <div className={`flex gap-2 p-4 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
                  <button
                    onClick={() => openEditModal(warehouse)}
                    className="flex-1 btn-secondary py-2 flex items-center justify-center gap-2"
                  >
                    <FiEdit2 size={16} />
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(warehouse)}
                    className="p-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <FiTrash2 size={18} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingWarehouse ? 'Editar Almacén' : 'Nuevo Almacén'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Nombre del Almacén
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="input-field"
                placeholder="Ej: Almacén Central"
                required
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Código
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleInputChange}
                className="input-field"
                placeholder="Ej: ALM-001"
                required
              />
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Dirección
            </label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              className="input-field"
              placeholder="Dirección completa"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Teléfono
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="input-field"
                placeholder="+52 55 1234 5678"
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="input-field"
                placeholder="almacen@empresa.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Encargado
              </label>
              <input
                type="text"
                name="manager"
                value={formData.manager}
                onChange={handleInputChange}
                className="input-field"
                placeholder="Nombre del encargado"
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                Capacidad (unidades)
              </label>
              <input
                type="number"
                name="capacity"
                value={formData.capacity}
                onChange={handleInputChange}
                className="input-field"
                placeholder="10000"
                required
              />
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Estado
            </label>
            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="select-field"
            >
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {editingWarehouse ? 'Guardar Cambios' : 'Crear Almacén'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        title="Eliminar Almacén"
        message={`¿Estás seguro de que deseas eliminar el almacén "${warehouseToDelete?.name}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        type="danger"
      />
    </div>
  )
}
