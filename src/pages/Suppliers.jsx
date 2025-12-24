import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiPlus, FiEdit2, FiTrash2, FiTruck, FiMail, FiPhone, FiMapPin, FiPackage, FiSearch } from 'react-icons/fi'
import toast from 'react-hot-toast'
import Modal from '../components/UI/Modal'
import ConfirmDialog from '../components/UI/ConfirmDialog'
import EmptyState from '../components/UI/EmptyState'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'

export default function Suppliers() {
  const { isDark } = useTheme()
  const [loading, setLoading] = useState(true)
  const [suppliers, setSuppliers] = useState([])
  const [filteredSuppliers, setFilteredSuppliers] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedSupplier, setSelectedSupplier] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    contact: '',
    email: '',
    phone: '',
    address: '',
    status: 'active'
  })

  // Cargar proveedores desde localStorage
  const loadSuppliers = () => {
    try {
      const saved = localStorage.getItem('suppliers')
      const savedSuppliers = saved ? JSON.parse(saved) : []
      
      // Contar productos por proveedor
      const savedProducts = localStorage.getItem('products')
      const products = savedProducts ? JSON.parse(savedProducts) : []
      
      const suppliersWithCount = savedSuppliers.map(sup => ({
        ...sup,
        productCount: products.filter(p => p.supplier === sup.name).length
      }))
      
      setSuppliers(suppliersWithCount)
      setFilteredSuppliers(suppliersWithCount)
    } catch (error) {
      console.error('Error loading suppliers:', error)
      setSuppliers([])
      setFilteredSuppliers([])
    }
  }

  // Guardar proveedores en localStorage
  const saveSuppliers = (newSuppliers) => {
    localStorage.setItem('suppliers', JSON.stringify(newSuppliers))
    
    // Recargar con conteo actualizado
    const savedProducts = localStorage.getItem('products')
    const products = savedProducts ? JSON.parse(savedProducts) : []
    
    const suppliersWithCount = newSuppliers.map(sup => ({
      ...sup,
      productCount: products.filter(p => p.supplier === sup.name).length
    }))
    
    setSuppliers(suppliersWithCount)
    setFilteredSuppliers(suppliersWithCount)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSuppliers()
      setLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [])

  // Filtrar proveedores
  useEffect(() => {
    if (searchQuery) {
      const filtered = suppliers.filter(s => 
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.contact?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setFilteredSuppliers(filtered)
    } else {
      setFilteredSuppliers(suppliers)
    }
  }, [searchQuery, suppliers])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleEdit = (supplier) => {
    setSelectedSupplier(supplier)
    setFormData({
      name: supplier.name,
      contact: supplier.contact,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      status: supplier.status
    })
    setShowModal(true)
  }

  const handleDelete = (supplier) => {
    setSelectedSupplier(supplier)
    setShowDeleteDialog(true)
  }

  const confirmDelete = () => {
    // Verificar si hay productos de este proveedor
    const savedProducts = localStorage.getItem('products')
    const products = savedProducts ? JSON.parse(savedProducts) : []
    const productsFromSupplier = products.filter(p => p.supplier === selectedSupplier.name)
    
    if (productsFromSupplier.length > 0) {
      toast.error(`No se puede eliminar. Hay ${productsFromSupplier.length} productos de este proveedor.`)
      setShowDeleteDialog(false)
      setSelectedSupplier(null)
      return
    }
    
    const updated = suppliers.filter(s => s.id !== selectedSupplier.id)
    saveSuppliers(updated)
    toast.success('Proveedor eliminado correctamente')
    setShowDeleteDialog(false)
    setSelectedSupplier(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Nombre y email son requeridos')
      return
    }

    // Verificar nombre duplicado
    const duplicate = suppliers.find(s => 
      s.name.toLowerCase() === formData.name.trim().toLowerCase() && 
      s.id !== selectedSupplier?.id
    )
    if (duplicate) {
      toast.error('Ya existe un proveedor con ese nombre')
      return
    }

    if (selectedSupplier) {
      const oldName = selectedSupplier.name
      const updated = suppliers.map(s => 
        s.id === selectedSupplier.id 
          ? { ...s, ...formData, name: formData.name.trim() }
          : s
      )
      saveSuppliers(updated)
      
      // Actualizar productos si cambió el nombre
      if (oldName !== formData.name.trim()) {
        const savedProducts = localStorage.getItem('products')
        if (savedProducts) {
          const products = JSON.parse(savedProducts)
          const updatedProducts = products.map(p => 
            p.supplier === oldName ? { ...p, supplier: formData.name.trim() } : p
          )
          localStorage.setItem('products', JSON.stringify(updatedProducts))
        }
      }
      
      toast.success('Proveedor actualizado correctamente')
    } else {
      const newSupplier = {
        id: Date.now(),
        name: formData.name.trim(),
        contact: formData.contact.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        status: formData.status,
        productCount: 0
      }
      saveSuppliers([...suppliers, newSupplier])
      toast.success('Proveedor creado correctamente')
    }

    setShowModal(false)
    setSelectedSupplier(null)
    setFormData({ name: '', contact: '', email: '', phone: '', address: '', status: 'active' })
  }

  const openNewModal = () => {
    setSelectedSupplier(null)
    setFormData({ name: '', contact: '', email: '', phone: '', address: '', status: 'active' })
    setShowModal(true)
  }

  if (loading) return <LoadingPage />

  // Theme classes
  const cardBg = isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200 shadow-sm'
  const textPrimary = isDark ? 'text-white' : 'text-gray-900'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const inputClass = isDark 
    ? 'bg-dark-300 border-gray-700 text-white placeholder-gray-500' 
    : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${textPrimary}`}>Proveedores</h1>
          <p className={`${textSecondary} mt-1`}>Gestiona tus proveedores y contactos</p>
        </div>
        <button onClick={openNewModal} className="btn-primary inline-flex items-center">
          <FiPlus className="mr-2" />
          Nuevo Proveedor
        </button>
      </div>

      {/* Search */}
      {suppliers.length > 0 && (
        <div className={`rounded-2xl p-4 border ${cardBg}`}>
          <div className="relative">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Buscar proveedor por nombre, contacto o email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-11 pr-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
            />
          </div>
        </div>
      )}

      {/* Suppliers Grid */}
      {suppliers.length === 0 ? (
        <EmptyState
          icon={FiTruck}
          title="No hay proveedores"
          description="Agrega tu primer proveedor para comenzar"
          action={openNewModal}
          actionLabel="Agregar Proveedor"
        />
      ) : filteredSuppliers.length === 0 ? (
        <div className={`rounded-2xl p-12 text-center border ${cardBg}`}>
          <FiSearch className={`mx-auto mb-4 ${textSecondary}`} size={48} />
          <p className={textSecondary}>No se encontraron proveedores</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredSuppliers.map((supplier, index) => (
            <motion.div
              key={supplier.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-2xl p-6 border card-hover ${cardBg}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-primary-500/20 rounded-xl flex items-center justify-center">
                    <FiTruck className="w-7 h-7 text-primary-400" />
                  </div>
                  <div>
                    <h3 className={`text-lg font-semibold ${textPrimary}`}>{supplier.name}</h3>
                    <p className={`${textSecondary} text-sm`}>{supplier.contact || 'Sin contacto'}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    supplier.status === 'active' 
                      ? 'bg-emerald-500/20 text-emerald-400' 
                      : 'bg-red-500/20 text-red-400'
                  }`}>
                    {supplier.status === 'active' ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-3 text-sm">
                  <FiMail className={textSecondary} />
                  <span className={textPrimary}>{supplier.email}</span>
                </div>
                {supplier.phone && (
                  <div className="flex items-center gap-3 text-sm">
                    <FiPhone className={textSecondary} />
                    <span className={textPrimary}>{supplier.phone}</span>
                  </div>
                )}
                {supplier.address && (
                  <div className="flex items-center gap-3 text-sm">
                    <FiMapPin className={textSecondary} />
                    <span className={textPrimary}>{supplier.address}</span>
                  </div>
                )}
              </div>

              <div className={`flex items-center justify-between mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <div className={`flex items-center gap-2 text-sm ${textSecondary}`}>
                  <FiPackage />
                  <span>{supplier.productCount} productos</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEdit(supplier)}
                    className={`p-2 rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:text-primary-400 hover:bg-dark-300' : 'text-gray-500 hover:text-primary-500 hover:bg-gray-100'}`}
                  >
                    <FiEdit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(supplier)}
                    className={`p-2 rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-dark-300' : 'text-gray-500 hover:text-red-500 hover:bg-gray-100'}`}
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Supplier Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Nombre de la Empresa *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej: HP México"
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
                required
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Persona de Contacto
              </label>
              <input
                type="text"
                name="contact"
                value={formData.contact}
                onChange={handleChange}
                placeholder="Ej: Juan Pérez"
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="correo@empresa.com"
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
                required
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Teléfono
              </label>
              <input
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+52 55 1234 5678"
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
              />
            </div>

            <div className="md:col-span-2">
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Dirección
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Dirección completa"
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Estado
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
              >
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
              </select>
            </div>
          </div>

          <div className={`flex items-center justify-end gap-3 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {selectedSupplier ? 'Actualizar' : 'Crear'} Proveedor
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Eliminar Proveedor"
        message={`¿Estás seguro de eliminar "${selectedSupplier?.name}"?`}
        confirmText="Eliminar"
        type="danger"
      />
    </div>
  )
}
