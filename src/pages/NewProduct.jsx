import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiSave, FiX, FiUpload, FiPackage, FiDollarSign, FiHash, FiMapPin, FiHome, FiTrash2, FiPlus, FiAlertTriangle, FiLayers } from 'react-icons/fi'
import { HiOutlineQrcode } from 'react-icons/hi'
import toast from 'react-hot-toast'
import { useTheme } from '../context/ThemeContext'
import BarcodeScanner from '../components/UI/BarcodeScanner'
import Modal from '../components/UI/Modal'

// Marcas por defecto
const defaultBrands = ['HP', 'Logitech', 'Samsung', 'Sony', 'Apple', 'Razer', 'Nike', 'Adidas', 'Puma', 'Xerox', 'Dell', 'Asus', 'LG']

// Tipos de unidad por defecto
const defaultUnitTypes = [
  { value: 'unidad', label: 'Unidad' },
  { value: 'docena', label: 'Docena (12)' },
  { value: 'caja', label: 'Caja' },
  { value: 'embalaje', label: 'Embalaje' },
  { value: 'paquete', label: 'Paquete' },
  { value: 'par', label: 'Par' },
]

// Tallas predefinidas
const predefinedSizes = {
  ropa: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  calzado: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'],
  numerico: ['2', '4', '6', '8', '10', '12', '14', '16'],
  infantil: ['0-3M', '3-6M', '6-12M', '12-18M', '18-24M', '2T', '3T', '4T', '5T'],
}

// Función para obtener marcas de localStorage
const getBrands = () => {
  const saved = localStorage.getItem('brands')
  if (saved) {
    return JSON.parse(saved)
  }
  localStorage.setItem('brands', JSON.stringify(defaultBrands))
  return defaultBrands
}

// Función para guardar nueva marca
const saveBrand = (brand) => {
  const brands = getBrands()
  if (!brands.includes(brand)) {
    brands.push(brand)
    brands.sort((a, b) => a.localeCompare(b))
    localStorage.setItem('brands', JSON.stringify(brands))
  }
  return brands
}

// Función para eliminar marca
const deleteBrand = (brand) => {
  const brands = getBrands().filter(b => b !== brand)
  localStorage.setItem('brands', JSON.stringify(brands))
  return brands
}

// Función para obtener tipos de unidad de localStorage
const getUnitTypes = () => {
  const saved = localStorage.getItem('unitTypes')
  if (saved) {
    return JSON.parse(saved)
  }
  localStorage.setItem('unitTypes', JSON.stringify(defaultUnitTypes))
  return defaultUnitTypes
}

// Función para guardar nuevo tipo de unidad
const saveUnitType = (value, label) => {
  const unitTypes = getUnitTypes()
  if (!unitTypes.find(ut => ut.value === value)) {
    unitTypes.push({ value, label })
    unitTypes.sort((a, b) => a.label.localeCompare(b.label))
    localStorage.setItem('unitTypes', JSON.stringify(unitTypes))
  }
  return unitTypes
}

// Función para eliminar tipo de unidad
const deleteUnitType = (value) => {
  const unitTypes = getUnitTypes().filter(ut => ut.value !== value)
  localStorage.setItem('unitTypes', JSON.stringify(unitTypes))
  return unitTypes
}

export default function NewProduct() {
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const [loading, setLoading] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [brands, setBrands] = useState([])
  const [showBrandModal, setShowBrandModal] = useState(false)
  const [newBrand, setNewBrand] = useState('')
  const [unitTypes, setUnitTypes] = useState([])
  const [showUnitTypeModal, setShowUnitTypeModal] = useState(false)
  const [newUnitType, setNewUnitType] = useState({ value: '', label: '' })
  
  // Estados para tallas
  const [hasSizes, setHasSizes] = useState(false)
  const [sizeType, setSizeType] = useState('ropa')
  const [selectedSizes, setSelectedSizes] = useState([])
  const [customSize, setCustomSize] = useState('')
  const [sizeStocks, setSizeStocks] = useState({})
  
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    barcode: '',
    description: '',
    category_id: '',
    supplier_id: '',
    warehouse_id: '',
    brand: '',
    unitType: 'unidad',
    size: '',
    stock: 0,
    minStock: 10,
    purchasePrice: 0,
    salePrice: 0,
    location: '',
    image: null
  })

  // Theme classes
  const cardBg = isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200'
  const textPrimary = isDark ? 'text-white' : 'text-gray-800'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const labelClass = isDark ? 'text-gray-300' : 'text-gray-600'

  // Estados para datos de localStorage
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])

  // Cargar datos desde localStorage al iniciar
  useEffect(() => {
    setBrands(getBrands())
    setUnitTypes(getUnitTypes())
    
    // Cargar categorías
    const savedCategories = localStorage.getItem('categories')
    if (savedCategories) {
      setCategories(JSON.parse(savedCategories))
    }
    
    // Cargar proveedores
    const savedSuppliers = localStorage.getItem('suppliers')
    if (savedSuppliers) {
      setSuppliers(JSON.parse(savedSuppliers))
    }
    
    // Cargar almacenes
    const savedWarehouses = localStorage.getItem('warehouses')
    if (savedWarehouses) {
      setWarehouses(JSON.parse(savedWarehouses))
    }
  }, [])

  // Agregar nueva marca
  const handleAddBrand = () => {
    if (newBrand.trim()) {
      const updatedBrands = saveBrand(newBrand.trim())
      setBrands(updatedBrands)
      setFormData(prev => ({ ...prev, brand: newBrand.trim() }))
      setNewBrand('')
      setShowBrandModal(false)
      toast.success(`Marca "${newBrand.trim()}" agregada`)
    }
  }

  // Eliminar marca
  const handleDeleteBrand = (brand) => {
    if (formData.brand === brand) {
      setFormData(prev => ({ ...prev, brand: '' }))
    }
    const updatedBrands = deleteBrand(brand)
    setBrands(updatedBrands)
    toast.success(`Marca "${brand}" eliminada`)
  }

  // Agregar nuevo tipo de unidad
  const handleAddUnitType = () => {
    if (newUnitType.value.trim() && newUnitType.label.trim()) {
      const value = newUnitType.value.trim().toLowerCase().replace(/\s+/g, '_')
      const label = newUnitType.label.trim()
      const updatedUnitTypes = saveUnitType(value, label)
      setUnitTypes(updatedUnitTypes)
      setFormData(prev => ({ ...prev, unitType: value }))
      setNewUnitType({ value: '', label: '' })
      setShowUnitTypeModal(false)
      toast.success(`Tipo "${label}" agregado`)
    }
  }

  // Eliminar tipo de unidad
  const handleDeleteUnitType = (value, label) => {
    if (formData.unitType === value) {
      setFormData(prev => ({ ...prev, unitType: 'unidad' }))
    }
    const updatedUnitTypes = deleteUnitType(value)
    setUnitTypes(updatedUnitTypes)
    toast.success(`Tipo "${label}" eliminado`)
  }

  const sizeOptions = {
    ropa: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
    calzado: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'],
    numerico: ['2', '4', '6', '8', '10', '12', '14', '16'],
  }

  // Funciones para manejar tallas
  const handleSizeTypeChange = (type) => {
    setSizeType(type)
    setSelectedSizes([])
    setSizeStocks({})
  }

  const handleToggleSize = (size) => {
    if (selectedSizes.includes(size)) {
      setSelectedSizes(prev => prev.filter(s => s !== size))
      setSizeStocks(prev => {
        const newStocks = { ...prev }
        delete newStocks[size]
        return newStocks
      })
    } else {
      setSelectedSizes(prev => [...prev, size])
      setSizeStocks(prev => ({ ...prev, [size]: 0 }))
    }
  }

  const handleSizeStockChange = (size, value) => {
    setSizeStocks(prev => ({
      ...prev,
      [size]: parseInt(value) || 0
    }))
  }

  const handleAddCustomSize = () => {
    if (customSize.trim() && !selectedSizes.includes(customSize.trim().toUpperCase())) {
      const newSize = customSize.trim().toUpperCase()
      setSelectedSizes(prev => [...prev, newSize])
      setSizeStocks(prev => ({ ...prev, [newSize]: 0 }))
      setCustomSize('')
      toast.success(`Talla "${newSize}" agregada`)
    }
  }

  const getTotalSizeStock = () => {
    return Object.values(sizeStocks).reduce((sum, stock) => sum + stock, 0)
  }

  const handleChange = (e) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value
    }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validar tamaño (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('La imagen no debe superar 5MB')
        return
      }

      // Validar tipo
      if (!file.type.startsWith('image/')) {
        toast.error('Solo se permiten archivos de imagen')
        return
      }

      // Guardar archivo para subir después
      setImageFile(file)
      
      // Crear preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeImage = () => {
    setImageFile(null)
    setImagePreview(null)
    setFormData(prev => ({ ...prev, image: null }))
  }

  const generateCode = () => {
    const prefix = formData.category_id 
      ? categories.find(c => c.id === parseInt(formData.category_id))?.name.substring(0, 3).toUpperCase() || 'PRO'
      : 'PRO'
    const number = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
    setFormData(prev => ({ ...prev, code: `${prefix}-${number}` }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    // Validation
    if (!formData.name || !formData.code) {
      toast.error('Por favor completa los campos requeridos')
      setLoading(false)
      return
    }

    if (formData.salePrice < formData.purchasePrice) {
      toast.error('El precio de venta debe ser mayor al precio de compra')
      setLoading(false)
      return
    }

    // Validación de tallas
    if (hasSizes && selectedSizes.length === 0) {
      toast.error('Debes seleccionar al menos una talla')
      setLoading(false)
      return
    }

    try {
      let imageUrl = null

      // Guardar imagen como Base64 si existe
      if (imageFile && imagePreview) {
        imageUrl = imagePreview
      }

      // Calcular stock total (de tallas o normal)
      const totalStock = hasSizes ? getTotalSizeStock() : formData.stock

      // Preparar datos de tallas
      const sizesData = hasSizes ? selectedSizes.map(size => ({
        size: size,
        stock: sizeStocks[size] || 0
      })) : []

      // Preparar datos del producto
      const productData = {
        id: Date.now(), // ID único
        name: formData.name,
        code: formData.code,
        barcode: formData.barcode || null,
        description: formData.description || null,
        category: categories.find(c => c.id === parseInt(formData.category_id))?.name || 'Sin categoría',
        category_id: formData.category_id ? parseInt(formData.category_id) : null,
        supplier: suppliers.find(s => s.id === parseInt(formData.supplier_id))?.name || 'Sin proveedor',
        supplier_id: formData.supplier_id ? parseInt(formData.supplier_id) : null,
        warehouse: warehouses.find(w => w.id === parseInt(formData.warehouse_id))?.name || 'Sin almacén',
        warehouse_id: formData.warehouse_id ? parseInt(formData.warehouse_id) : null,
        brand: formData.brand || null,
        unitType: formData.unitType || 'unidad',
        size: formData.size || null,
        hasSizes: hasSizes,
        sizeType: hasSizes ? sizeType : null,
        sizes: sizesData,
        stock: totalStock,
        minStock: formData.minStock || 10,
        purchasePrice: formData.purchasePrice || 0,
        salePrice: formData.salePrice || 0,
        location: formData.location || null,
        image: imageUrl,
        status: totalStock === 0 ? 'out' : totalStock <= formData.minStock ? 'low' : 'normal',
        createdAt: new Date().toISOString()
      }

      // Guardar en localStorage
      const existingProducts = JSON.parse(localStorage.getItem('products') || '[]')
      existingProducts.push(productData)
      localStorage.setItem('products', JSON.stringify(existingProducts))
      
      toast.success('Producto creado exitosamente')
      navigate('/products')
    } catch (error) {
      console.error('Error creating product:', error)
      toast.error('Error al crear el producto: ' + (error.message || 'Error desconocido'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Nuevo Producto</h1>
            <p className="text-gray-400 mt-1">Agrega un nuevo producto al inventario</p>
          </div>
          <button
            onClick={() => navigate('/products')}
            className="btn-secondary"
          >
            <FiX className="mr-2" />
            Cancelar
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className={`rounded-2xl p-6 border ${cardBg}`}>
            <h2 className={`text-lg font-semibold ${textPrimary} mb-4`}>Información Básica</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Product Image */}
              <div className="md:col-span-2">
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Imagen del Producto
                </label>
                <div className="flex items-center gap-6">
                  <div className={`relative w-32 h-32 rounded-xl flex items-center justify-center border-2 border-dashed overflow-hidden ${isDark ? 'bg-dark-300 border-gray-600' : 'bg-gray-100 border-gray-300'}`}>
                    {imagePreview ? (
                      <>
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute top-1 right-1 p-1 bg-red-500 rounded-full text-white hover:bg-red-600 transition-colors"
                          title="Eliminar imagen"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <FiPackage className="w-12 h-12 text-gray-600" />
                    )}
                  </div>
                  <div>
                    <label className="btn-secondary cursor-pointer inline-flex items-center">
                      <FiUpload className="mr-2" />
                      {imagePreview ? 'Cambiar Imagen' : 'Subir Imagen'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </label>
                    <p className={`text-sm mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>PNG, JPG hasta 5MB</p>
                    {imageFile && (
                      <p className={`text-xs mt-1 ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                        ✓ {imageFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Name */}
              <div className="md:col-span-2">
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ej: Laptop HP Pavilion 15"
                  className="input-field"
                  required
                />
              </div>

              {/* Code */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Código *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleChange}
                    placeholder="Ej: LAP-001"
                    className="input-field flex-1"
                    required
                  />
                  <button
                    type="button"
                    onClick={generateCode}
                    className="btn-secondary px-4"
                    title="Generar código automático"
                  >
                    <FiHash size={18} />
                  </button>
                </div>
              </div>

              {/* Barcode */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Código de Barras
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="barcode"
                    value={formData.barcode}
                    onChange={handleChange}
                    placeholder="Ej: 7501234567890"
                    className="input-field flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setShowScanner(true)}
                    className={`px-4 py-2 rounded-xl border transition-all duration-300 flex items-center gap-2
                               ${isDark 
                                 ? 'bg-dark-300 border-gray-700 text-gray-400 hover:text-primary-400 hover:border-primary-500/50' 
                                 : 'bg-gray-100 border-gray-300 text-gray-500 hover:text-primary-500 hover:border-primary-500/50'}`}
                    title="Escanear código de barras"
                  >
                    <HiOutlineQrcode size={20} />
                  </button>
                </div>
              </div>

              {/* Category */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Categoría *
                </label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  className="select-field"
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              {/* Supplier */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Proveedor
                </label>
                <select
                  name="supplier_id"
                  value={formData.supplier_id}
                  onChange={handleChange}
                  className="select-field"
                >
                  <option value="">Seleccionar proveedor</option>
                  {suppliers.map(sup => (
                    <option key={sup.id} value={sup.id}>{sup.name}</option>
                  ))}
                </select>
              </div>

              {/* Warehouse */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Almacén *
                </label>
                <select
                  name="warehouse_id"
                  value={formData.warehouse_id}
                  onChange={handleChange}
                  className="select-field"
                  required
                >
                  <option value="">Seleccionar almacén</option>
                  {warehouses.map(wh => (
                    <option key={wh.id} value={wh.id}>{wh.name}</option>
                  ))}
                </select>
              </div>

              {/* Brand */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Marca
                </label>
                <div className="flex gap-2">
                  <select
                    name="brand"
                    value={formData.brand}
                    onChange={handleChange}
                    className="select-field flex-1"
                  >
                    <option value="">Seleccionar marca</option>
                    {brands.map(brand => (
                      <option key={brand} value={brand}>{brand}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowBrandModal(true)}
                    className="btn-secondary px-3"
                    title="Agregar nueva marca"
                  >
                    <FiPlus size={18} />
                  </button>
                </div>
              </div>

              {/* Unit Type */}
              <div>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Tipo de Unidad *
                </label>
                <div className="flex gap-2">
                  <select
                    name="unitType"
                    value={formData.unitType}
                    onChange={handleChange}
                    className="select-field flex-1"
                    required
                  >
                    {unitTypes.map(ut => (
                      <option key={ut.value} value={ut.value}>{ut.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowUnitTypeModal(true)}
                    className="p-3 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                    title="Agregar nuevo tipo de unidad"
                  >
                    <FiPlus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Size - Modo Simple */}
              <div className={hasSizes ? 'opacity-50 pointer-events-none' : ''}>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Talla / Tamaño (Simple)
                </label>
                <div className="space-y-2">
                  <select
                    name="size"
                    value={formData.size}
                    onChange={handleChange}
                    className="select-field"
                    disabled={hasSizes}
                  >
                    <option value="">Sin talla</option>
                    <optgroup label="Ropa">
                      {sizeOptions.ropa.map(size => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Calzado">
                      {sizeOptions.calzado.map(size => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Numérico">
                      {sizeOptions.numerico.map(size => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </optgroup>
                  </select>
                  <input
                    type="text"
                    name="size"
                    value={formData.size}
                    onChange={handleChange}
                    placeholder="O escribir talla personalizada..."
                    className="input-field text-sm"
                    disabled={hasSizes}
                  />
                </div>
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Descripción
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Descripción detallada del producto..."
                  rows={3}
                  className="input-field resize-none"
                />
              </div>
            </div>
          </div>

          {/* Stock & Pricing */}
          <div className={`rounded-2xl p-6 border ${cardBg}`}>
            {/* Toggle para activar sistema de tallas */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-700">
              <div className="flex items-center gap-3">
                <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                  <FiLayers className="text-purple-500" size={20} />
                </div>
                <div>
                  <h3 className={`font-semibold ${textPrimary}`}>Producto con Múltiples Tallas</h3>
                  <p className="text-sm text-gray-500">Activa esta opción si el producto tiene varias tallas con stock independiente</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSizes}
                  onChange={(e) => {
                    setHasSizes(e.target.checked)
                    if (!e.target.checked) {
                      setSelectedSizes([])
                      setSizeStocks({})
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-14 h-7 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-500/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-purple-500"></div>
              </label>
            </div>

            <AnimatePresence>
              {hasSizes && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-6 pb-6 border-b border-gray-700 overflow-hidden"
                >
                  {/* Selector de tipo de talla */}
                  <div className="mb-4">
                    <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                      Tipo de Tallas
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { value: 'ropa', label: 'Ropa', icon: '👕' },
                        { value: 'calzado', label: 'Calzado', icon: '👟' },
                        { value: 'numerico', label: 'Numérico', icon: '🔢' },
                        { value: 'infantil', label: 'Infantil', icon: '👶' }
                      ].map(type => (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => handleSizeTypeChange(type.value)}
                          className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-300 ${
                            sizeType === type.value
                              ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30'
                              : isDark
                                ? 'bg-dark-400 text-gray-300 hover:bg-dark-300'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          <span>{type.icon}</span>
                          <span>{type.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tallas disponibles para seleccionar */}
                  <div className="mb-4">
                    <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                      Selecciona las Tallas del Producto
                    </label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {predefinedSizes[sizeType]?.map(size => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleToggleSize(size)}
                          className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                            selectedSizes.includes(size)
                              ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30'
                              : isDark
                                ? 'bg-dark-400 text-gray-300 hover:bg-dark-300 border border-gray-600'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                    
                    {/* Agregar talla personalizada */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customSize}
                        onChange={(e) => setCustomSize(e.target.value)}
                        placeholder="Agregar talla personalizada..."
                        className="input-field flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomSize())}
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomSize}
                        className="btn-primary px-4"
                      >
                        <FiPlus size={20} />
                      </button>
                    </div>
                  </div>

                  {/* Stock por talla */}
                  {selectedSizes.length > 0 && (
                    <div>
                      <label className={`block text-sm font-medium ${labelClass} mb-3`}>
                        Stock Inicial por Talla
                      </label>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {selectedSizes.map(size => (
                          <div 
                            key={size}
                            className={`p-3 rounded-xl border ${
                              isDark ? 'bg-dark-400 border-gray-600' : 'bg-gray-50 border-gray-200'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className={`font-bold text-lg ${textPrimary}`}>{size}</span>
                              <button
                                type="button"
                                onClick={() => handleToggleSize(size)}
                                className="text-red-400 hover:text-red-500 transition-colors"
                              >
                                <FiX size={16} />
                              </button>
                            </div>
                            <input
                              type="number"
                              value={sizeStocks[size] || 0}
                              onChange={(e) => handleSizeStockChange(size, e.target.value)}
                              min="0"
                              className="input-field w-full text-center"
                              placeholder="0"
                            />
                          </div>
                        ))}
                      </div>
                      
                      {/* Total de stock */}
                      <div className={`mt-4 p-4 rounded-xl ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                        <div className="flex items-center justify-between">
                          <span className={`font-medium ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>
                            Stock Total (suma de todas las tallas):
                          </span>
                          <span className={`text-2xl font-bold ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
                            {getTotalSizeStock()} {formData.unitType}s
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <h2 className={`text-lg font-semibold ${textPrimary} mb-4`}>Stock y Precios</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Stock */}
              <div className={hasSizes ? 'opacity-50' : ''}>
                <label className={`block text-sm font-medium ${labelClass} mb-2`}>
                  Stock Inicial {hasSizes && '(Calculado automáticamente)'}
                </label>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                    <FiPackage className="text-gray-500" size={20} />
                  </div>
                  <input
                    type="number"
                    name="stock"
                    value={hasSizes ? getTotalSizeStock() : formData.stock}
                    onChange={handleChange}
                    min="0"
                    className="input-field flex-1"
                    disabled={hasSizes}
                  />
                </div>
              </div>

              {/* Min Stock */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Stock Mínimo
                </label>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${isDark ? 'bg-amber-500/20' : 'bg-amber-100'}`}>
                    <FiAlertTriangle className="text-amber-500" size={20} />
                  </div>
                  <input
                    type="number"
                    name="minStock"
                    value={formData.minStock}
                    onChange={handleChange}
                    min="0"
                    className="input-field flex-1"
                  />
                </div>
              </div>

              {/* Purchase Price */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Precio de Compra *
                </label>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                    <FiDollarSign className="text-gray-500" size={20} />
                  </div>
                  <input
                    type="number"
                    name="purchasePrice"
                    value={formData.purchasePrice}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    className="input-field flex-1"
                    required
                  />
                </div>
              </div>

              {/* Sale Price */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Precio de Venta *
                </label>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${isDark ? 'bg-emerald-500/20' : 'bg-emerald-100'}`}>
                    <FiDollarSign className="text-emerald-500" size={20} />
                  </div>
                  <input
                    type="number"
                    name="salePrice"
                    value={formData.salePrice}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    className="input-field flex-1"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Profit Margin Display */}
            {formData.purchasePrice > 0 && formData.salePrice > 0 && (
              <div className="mt-4 p-4 bg-dark-300 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Margen de Ganancia:</span>
                  <span className={`text-lg font-bold ${
                    formData.salePrice > formData.purchasePrice ? 'text-emerald-400' : 'text-red-400'
                  }`}>
                    {((formData.salePrice - formData.purchasePrice) / formData.purchasePrice * 100).toFixed(1)}%
                    (${(formData.salePrice - formData.purchasePrice).toFixed(2)})
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Location */}
          <div className="bg-dark-200 rounded-2xl p-6 border border-gray-800">
            <h2 className="text-lg font-semibold text-white mb-4">Ubicación</h2>
            
            <div className="flex items-center gap-2">
              <div className={`flex items-center justify-center w-12 h-12 rounded-xl ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                <FiMapPin className="text-blue-500" size={20} />
              </div>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Ej: Almacén A - Estante 3 - Nivel 2"
                className="input-field flex-1"
              />
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
            >
              {loading ? (
                <span className="flex items-center">
                  <div className="w-5 h-5 spinner mr-2"></div>
                  Guardando...
                </span>
              ) : (
                <span className="flex items-center">
                  <FiSave className="mr-2" />
                  Guardar Producto
                </span>
              )}
            </button>
          </div>
        </form>
      </motion.div>

      {/* Barcode Scanner Modal */}
      <BarcodeScanner
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={(barcode) => {
          setFormData(prev => ({ ...prev, barcode: barcode }))
          toast.success(`Código escaneado: ${barcode}`)
        }}
      />

      {/* Add Brand Modal */}
      <Modal
        isOpen={showBrandModal}
        onClose={() => {
          setShowBrandModal(false)
          setNewBrand('')
        }}
        title="Agregar Nueva Marca"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Nombre de la Marca
            </label>
            <input
              type="text"
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddBrand()}
              placeholder="Ej: Lenovo, Huawei, Zara..."
              className="input-field"
              autoFocus
            />
          </div>
          
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setShowBrandModal(false)
                setNewBrand('')
              }}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddBrand}
              disabled={!newBrand.trim()}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              <FiPlus className="mr-2" />
              Agregar
            </button>
          </div>
          
          {/* Lista de marcas existentes */}
          <div className={`mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <p className={`text-xs mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Marcas existentes ({brands.length}) - Click en X para eliminar:
            </p>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
              {brands.map(brand => (
                <span 
                  key={brand} 
                  className={`group flex items-center gap-1 text-xs px-2 py-1 rounded ${isDark ? 'bg-dark-400 text-gray-400' : 'bg-gray-100 text-gray-600'}`}
                >
                  {brand}
                  <button
                    type="button"
                    onClick={() => handleDeleteBrand(brand)}
                    className="ml-1 p-0.5 rounded-full hover:bg-red-500 hover:text-white transition-colors opacity-60 hover:opacity-100"
                    title={`Eliminar ${brand}`}
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Add Unit Type Modal */}
      <Modal
        isOpen={showUnitTypeModal}
        onClose={() => {
          setShowUnitTypeModal(false)
          setNewUnitType({ value: '', label: '' })
        }}
        title="Agregar Nuevo Tipo de Unidad"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Nombre (etiqueta)
            </label>
            <input
              type="text"
              value={newUnitType.label}
              onChange={(e) => setNewUnitType(prev => ({ 
                ...prev, 
                label: e.target.value,
                value: e.target.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
              }))}
              onKeyDown={(e) => e.key === 'Enter' && handleAddUnitType()}
              placeholder="Ej: Galón, Litro, Metro..."
              className="input-field"
              autoFocus
            />
            <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Valor interno: {newUnitType.value || '---'}
            </p>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setShowUnitTypeModal(false)
                setNewUnitType({ value: '', label: '' })
              }}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddUnitType}
              disabled={!newUnitType.label.trim()}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              <FiPlus className="mr-2" />
              Agregar
            </button>
          </div>
          
          {/* Lista de tipos existentes */}
          <div className={`mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <p className={`text-xs mb-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              Tipos existentes ({unitTypes.length}) - Click en X para eliminar:
            </p>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
              {unitTypes.map(ut => (
                <span 
                  key={ut.value} 
                  className={`group flex items-center gap-1 text-xs px-2 py-1 rounded ${isDark ? 'bg-dark-400 text-gray-400' : 'bg-gray-100 text-gray-600'}`}
                >
                  {ut.label}
                  <button
                    type="button"
                    onClick={() => handleDeleteUnitType(ut.value, ut.label)}
                    className="ml-1 p-0.5 rounded-full hover:bg-red-500 hover:text-white transition-colors opacity-60 hover:opacity-100"
                    title={`Eliminar ${ut.label}`}
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
