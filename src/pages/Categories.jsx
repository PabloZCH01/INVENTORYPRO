import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiPlus, FiEdit2, FiTrash2, FiLayers, FiPackage } from 'react-icons/fi'
import toast from 'react-hot-toast'
import Modal from '../components/UI/Modal'
import ConfirmDialog from '../components/UI/ConfirmDialog'
import EmptyState from '../components/UI/EmptyState'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'

export default function Categories() {
  const { isDark } = useTheme()
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#6366f1'
  })

  // Cargar categorías desde localStorage
  const loadCategories = () => {
    try {
      const saved = localStorage.getItem('categories')
      const savedCategories = saved ? JSON.parse(saved) : []
      
      // Contar productos por categoría
      const savedProducts = localStorage.getItem('products')
      const products = savedProducts ? JSON.parse(savedProducts) : []
      
      const categoriesWithCount = savedCategories.map(cat => ({
        ...cat,
        productCount: products.filter(p => p.category === cat.name).length
      }))
      
      setCategories(categoriesWithCount)
    } catch (error) {
      console.error('Error loading categories:', error)
      setCategories([])
    }
  }

  // Guardar categorías en localStorage
  const saveCategories = (newCategories) => {
    localStorage.setItem('categories', JSON.stringify(newCategories))
    setCategories(newCategories)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCategories()
      setLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleEdit = (category) => {
    setSelectedCategory(category)
    setFormData({
      name: category.name,
      description: category.description,
      color: category.color
    })
    setShowModal(true)
  }

  const handleDelete = (category) => {
    setSelectedCategory(category)
    setShowDeleteDialog(true)
  }

  const confirmDelete = () => {
    // Verificar si hay productos usando esta categoría
    const savedProducts = localStorage.getItem('products')
    const products = savedProducts ? JSON.parse(savedProducts) : []
    const productsInCategory = products.filter(p => p.category === selectedCategory.name)
    
    if (productsInCategory.length > 0) {
      toast.error(`No se puede eliminar. Hay ${productsInCategory.length} productos en esta categoría.`)
      setShowDeleteDialog(false)
      setSelectedCategory(null)
      return
    }
    
    const updated = categories.filter(c => c.id !== selectedCategory.id)
    saveCategories(updated)
    toast.success('Categoría eliminada correctamente')
    setShowDeleteDialog(false)
    setSelectedCategory(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      toast.error('El nombre es requerido')
      return
    }

    // Verificar nombre duplicado
    const duplicate = categories.find(c => 
      c.name.toLowerCase() === formData.name.trim().toLowerCase() && 
      c.id !== selectedCategory?.id
    )
    if (duplicate) {
      toast.error('Ya existe una categoría con ese nombre')
      return
    }

    if (selectedCategory) {
      // Update
      const oldName = selectedCategory.name
      const updated = categories.map(c => 
        c.id === selectedCategory.id 
          ? { ...c, ...formData, name: formData.name.trim() }
          : c
      )
      saveCategories(updated)
      
      // Actualizar productos si cambió el nombre
      if (oldName !== formData.name.trim()) {
        const savedProducts = localStorage.getItem('products')
        if (savedProducts) {
          const products = JSON.parse(savedProducts)
          const updatedProducts = products.map(p => 
            p.category === oldName ? { ...p, category: formData.name.trim() } : p
          )
          localStorage.setItem('products', JSON.stringify(updatedProducts))
        }
      }
      
      toast.success('Categoría actualizada correctamente')
    } else {
      // Create
      const newCategory = {
        id: Date.now(),
        name: formData.name.trim(),
        description: formData.description.trim(),
        color: formData.color,
        productCount: 0
      }
      saveCategories([...categories, newCategory])
      toast.success('Categoría creada correctamente')
    }

    setShowModal(false)
    setSelectedCategory(null)
    setFormData({ name: '', description: '', color: '#6366f1' })
  }

  const openNewModal = () => {
    setSelectedCategory(null)
    setFormData({ name: '', description: '', color: '#6366f1' })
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
          <h1 className={`text-3xl font-bold ${textPrimary}`}>Categorías</h1>
          <p className={`${textSecondary} mt-1`}>Organiza tus productos por categorías</p>
        </div>
        <button onClick={openNewModal} className="btn-primary inline-flex items-center">
          <FiPlus className="mr-2" />
          Nueva Categoría
        </button>
      </div>

      {/* Categories Grid */}
      {categories.length === 0 ? (
        <EmptyState
          icon={FiLayers}
          title="No hay categorías"
          description="Crea tu primera categoría para organizar tus productos"
          action={openNewModal}
          actionLabel="Crear Categoría"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-2xl p-6 border card-hover group ${cardBg}`}
            >
              <div className="flex items-start justify-between">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${category.color}20` }}
                >
                  <FiLayers className="w-6 h-6" style={{ color: category.color }} />
                </div>
                
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleEdit(category)}
                    className={`p-2 rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:text-primary-400 hover:bg-dark-300' : 'text-gray-500 hover:text-primary-500 hover:bg-gray-100'}`}
                  >
                    <FiEdit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    className={`p-2 rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-dark-300' : 'text-gray-500 hover:text-red-500 hover:bg-gray-100'}`}
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>

              <h3 className={`text-lg font-semibold mt-4 ${textPrimary}`}>{category.name}</h3>
              <p className={`${textSecondary} text-sm mt-1 line-clamp-2`}>{category.description || 'Sin descripción'}</p>

              <div className={`flex items-center gap-2 mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <FiPackage className={textSecondary} />
                <span className={`${textSecondary} text-sm`}>{category.productCount} productos</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Category Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedCategory ? 'Editar Categoría' : 'Nueva Categoría'}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Nombre *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Ej: Electrónicos"
              className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
              required
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Descripción
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Descripción de la categoría..."
              rows={3}
              className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all resize-none ${inputClass}`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Color
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                name="color"
                value={formData.color}
                onChange={handleChange}
                className="w-12 h-12 rounded-lg cursor-pointer border-0"
              />
              <input
                type="text"
                value={formData.color}
                onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                className={`flex-1 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${inputClass}`}
              />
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
              {selectedCategory ? 'Actualizar' : 'Crear'} Categoría
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Eliminar Categoría"
        message={`¿Estás seguro de eliminar "${selectedCategory?.name}"? Los productos de esta categoría quedarán sin asignar.`}
        confirmText="Eliminar"
        type="danger"
      />
    </div>
  )
}
