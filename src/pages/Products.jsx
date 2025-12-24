import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiSearch, FiPlus, FiFilter, FiGrid, FiList, FiEdit2, FiTrash2,
  FiDownload, FiRefreshCw, FiPackage, FiMoreVertical, FiEye,
  FiAlertTriangle, FiChevronLeft, FiChevronRight, FiMapPin, FiFileText, FiPrinter
} from 'react-icons/fi'
import { HiOutlineQrcode } from 'react-icons/hi'
import { BiBarcode } from 'react-icons/bi'
import toast from 'react-hot-toast'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import Modal from '../components/UI/Modal'
import ConfirmDialog from '../components/UI/ConfirmDialog'
import EmptyState from '../components/UI/EmptyState'
import BarcodeScanner from '../components/UI/BarcodeScanner'
import ProductCodes from '../components/UI/ProductCodes'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'

// Unit types
const unitTypes = [
  { value: 'unidad', label: 'Unidad' },
  { value: 'docena', label: 'Docena (12)' },
  { value: 'caja', label: 'Caja' },
  { value: 'embalaje', label: 'Embalaje' },
  { value: 'paquete', label: 'Paquete' },
  { value: 'par', label: 'Par' },
]

// Sizes
const sizeOptions = {
  ropa: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  calzado: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'],
  numerico: ['2', '4', '6', '8', '10', '12', '14', '16'],
}

export default function Products() {
  const { isDark } = useTheme()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [filteredProducts, setFilteredProducts] = useState([])
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedWarehouse, setSelectedWarehouse] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [sortBy, setSortBy] = useState('name')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [showProductModal, setShowProductModal] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [productToDelete, setProductToDelete] = useState(null)
  const [showScanner, setShowScanner] = useState(false)
  const [showCodesModal, setShowCodesModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const productsPerPage = 12

  const [categories, setCategories] = useState(['all'])
  const [warehouses, setWarehouses] = useState([{ id: 'all', name: 'Todos los almacenes' }])
  const statuses = [
    { value: 'all', label: 'Todos' },
    { value: 'normal', label: 'Normal' },
    { value: 'low', label: 'Stock Bajo' },
    { value: 'out', label: 'Agotado' }
  ]

  useEffect(() => {
    // Cargar productos, categorías y almacenes desde localStorage
    const timer = setTimeout(() => {
      const savedProducts = JSON.parse(localStorage.getItem('products') || '[]')
      const savedCategories = JSON.parse(localStorage.getItem('categories') || '[]')
      const savedWarehouses = JSON.parse(localStorage.getItem('warehouses') || '[]')
      
      setProducts(savedProducts)
      setFilteredProducts(savedProducts)
      setCategories(['all', ...savedCategories.map(c => c.name)])
      setWarehouses([
        { id: 'all', name: 'Todos los almacenes' },
        ...savedWarehouses
      ])
      setLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    let result = [...products]

    // Search filter
    if (searchQuery) {
      result = result.filter(p => 
        (p.name && p.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.code && p.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.barcode && p.barcode.includes(searchQuery))
      )
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter(p => p.category === selectedCategory)
    }

    // Warehouse filter
    if (selectedWarehouse !== 'all') {
      result = result.filter(p => p.warehouse === selectedWarehouse)
    }

    // Status filter
    if (selectedStatus !== 'all') {
      result = result.filter(p => p.status === selectedStatus)
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'name': return a.name.localeCompare(b.name)
        case 'name-desc': return b.name.localeCompare(a.name)
        case 'stock': return b.stock - a.stock
        case 'stock-asc': return a.stock - b.stock
        case 'price': return b.salePrice - a.salePrice
        case 'price-asc': return a.salePrice - b.salePrice
        default: return 0
      }
    })

    setFilteredProducts(result)
    setCurrentPage(1)
  }, [products, searchQuery, selectedCategory, selectedWarehouse, selectedStatus, sortBy])

  // Pagination
  const indexOfLastProduct = currentPage * productsPerPage
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct)
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage)

  const handleDelete = (product) => {
    setProductToDelete(product)
    setShowDeleteDialog(true)
  }

  const confirmDelete = () => {
    // Eliminar de la lista actual
    const updatedProducts = products.filter(p => p.id !== productToDelete.id)
    setProducts(updatedProducts)
    
    // Actualizar localStorage
    const savedProducts = JSON.parse(localStorage.getItem('products') || '[]')
    const updatedSaved = savedProducts.filter(p => p.id !== productToDelete.id)
    localStorage.setItem('products', JSON.stringify(updatedSaved))
    
    toast.success('Producto eliminado correctamente')
    setShowDeleteDialog(false)
    setProductToDelete(null)
  }

  const handleViewProduct = (product) => {
    setSelectedProduct(product)
    setShowProductModal(true)
  }

  const getStatusBadge = (status, stock, minStock) => {
    if (stock === 0) {
      return <span className="badge badge-danger">Sin Stock</span>
    } else if (stock <= minStock) {
      return <span className="badge badge-warning">Stock Bajo</span>
    }
    return <span className="badge badge-success">Normal</span>
  }

  const exportToExcel = () => {
    if (filteredProducts.length === 0) {
      toast.error('No hay productos para exportar')
      return
    }

    try {
      // Preparar datos para Excel
      const excelData = filteredProducts.map(product => ({
        'Código': product.code,
        'Código de Barras': product.barcode,
        'Nombre': product.name,
        'Marca': product.brand || '-',
        'Categoría': product.category,
        'Tipo Unidad': unitTypes.find(u => u.value === product.unitType)?.label || product.unitType,
        'Talla': product.size || '-',
        'Almacén': product.warehouse,
        'Stock': product.stock,
        'Stock Mínimo': product.minStock,
        'Precio Compra': `$${product.purchasePrice.toFixed(2)}`,
        'Precio Venta': `$${product.salePrice.toFixed(2)}`,
        'Proveedor': product.supplier,
        'Ubicación': product.location,
        'Estado': product.stock === 0 ? 'Sin Stock' : product.stock <= product.minStock ? 'Stock Bajo' : 'Normal'
      }))

      // Crear workbook y worksheet
      const ws = XLSX.utils.json_to_sheet(excelData)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Inventario')

      // Ajustar ancho de columnas
      const colWidths = [
        { wch: 12 }, { wch: 15 }, { wch: 28 }, { wch: 12 }, { wch: 15 },
        { wch: 12 }, { wch: 8 }, { wch: 18 }, { wch: 8 }, { wch: 10 },
        { wch: 12 }, { wch: 12 }, { wch: 15 }, { wch: 18 }, { wch: 10 }
      ]
      ws['!cols'] = colWidths

      // Generar nombre de archivo con fecha
      const fecha = new Date().toLocaleDateString('es-ES').replace(/\//g, '-')
      const fileName = `Inventario_${fecha}.xlsx`

      // Descargar archivo
      XLSX.writeFile(wb, fileName)
      toast.success(`Excel exportado: ${filteredProducts.length} productos`)
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      toast.error('Error al exportar a Excel')
    }
  }

  const exportToPDF = () => {
    if (filteredProducts.length === 0) {
      toast.error('No hay productos para exportar')
      return
    }

    try {
      // Crear documento PDF
      const doc = new jsPDF('landscape')
      
      // Título
      doc.setFontSize(18)
      doc.setTextColor(99, 102, 241) // primary color
      doc.text('Reporte de Inventario', 14, 22)
      
      // Información del filtro
      doc.setFontSize(10)
      doc.setTextColor(100)
      let filterInfo = 'Filtros aplicados: '
      if (selectedWarehouse !== 'all') filterInfo += `Almacén: ${selectedWarehouse}, `
      if (selectedCategory !== 'all') filterInfo += `Categoría: ${selectedCategory}, `
      if (selectedStatus !== 'all') filterInfo += `Estado: ${statuses.find(s => s.value === selectedStatus)?.label}, `
      if (searchQuery) filterInfo += `Búsqueda: "${searchQuery}", `
      if (filterInfo === 'Filtros aplicados: ') filterInfo = 'Sin filtros aplicados'
      else filterInfo = filterInfo.slice(0, -2) // Remover última coma
      
      doc.text(filterInfo, 14, 30)
      doc.text(`Fecha de generación: ${new Date().toLocaleString('es-ES')}`, 14, 36)
      doc.text(`Total de productos: ${filteredProducts.length}`, 14, 42)

      // Tabla de productos
      const tableData = filteredProducts.map(product => [
        product.code,
        product.name.length > 22 ? product.name.substring(0, 22) + '...' : product.name,
        product.brand || '-',
        product.category,
        unitTypes.find(u => u.value === product.unitType)?.label || product.unitType,
        product.size || '-',
        product.stock.toString(),
        `$${product.salePrice.toFixed(2)}`,
        product.stock === 0 ? 'Sin Stock' : product.stock <= product.minStock ? 'Stock Bajo' : 'Normal'
      ])

      autoTable(doc, {
        head: [['Código', 'Nombre', 'Marca', 'Categoría', 'Tipo', 'Talla', 'Stock', 'Precio', 'Estado']],
        body: tableData,
        startY: 48,
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [99, 102, 241],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 247, 250],
        },
        columnStyles: {
          0: { cellWidth: 22 },
          1: { cellWidth: 45 },
          2: { cellWidth: 22 },
          3: { cellWidth: 25 },
          4: { cellWidth: 22 },
          5: { cellWidth: 18, halign: 'center' },
          6: { cellWidth: 18, halign: 'center' },
          7: { cellWidth: 25, halign: 'right' },
          8: { cellWidth: 25, halign: 'center' },
        },
        didParseCell: function(data) {
          // Colorear estado
          if (data.column.index === 8 && data.section === 'body') {
            if (data.cell.raw === 'Sin Stock') {
              data.cell.styles.textColor = [239, 68, 68] // red
              data.cell.styles.fontStyle = 'bold'
            } else if (data.cell.raw === 'Stock Bajo') {
              data.cell.styles.textColor = [245, 158, 11] // amber
              data.cell.styles.fontStyle = 'bold'
            } else {
              data.cell.styles.textColor = [34, 197, 94] // green
            }
          }
        }
      })

      // Resumen al final
      const finalY = doc.lastAutoTable.finalY + 10
      doc.setFontSize(10)
      doc.setTextColor(60)
      
      const totalStock = filteredProducts.reduce((sum, p) => sum + p.stock, 0)
      const totalValue = filteredProducts.reduce((sum, p) => sum + (p.stock * p.salePrice), 0)
      const lowStockCount = filteredProducts.filter(p => p.stock > 0 && p.stock <= p.minStock).length
      const outOfStockCount = filteredProducts.filter(p => p.stock === 0).length

      doc.text(`Resumen: Stock Total: ${totalStock} unidades | Valor Total: $${totalValue.toLocaleString('es-ES', { minimumFractionDigits: 2 })} | Stock Bajo: ${lowStockCount} | Sin Stock: ${outOfStockCount}`, 14, finalY)

      // Generar nombre de archivo con fecha
      const fecha = new Date().toLocaleDateString('es-ES').replace(/\//g, '-')
      const fileName = `Inventario_${fecha}.pdf`

      // Descargar archivo
      doc.save(fileName)
      toast.success(`PDF exportado: ${filteredProducts.length} productos`)
    } catch (error) {
      console.error('Error exporting to PDF:', error)
      toast.error('Error al exportar a PDF')
    }
  }

  if (loading) return <LoadingPage />

  // Theme classes
  const cardBg = isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200 shadow-sm'
  const textPrimary = isDark ? 'text-white' : 'text-gray-900'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const inputClass = isDark 
    ? 'bg-dark-300 border-gray-700 text-white placeholder-gray-500 focus:border-primary-500' 
    : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400 focus:border-primary-500'
  const selectClass = isDark
    ? 'bg-dark-300 border-gray-700 text-white'
    : 'bg-gray-50 border-gray-300 text-gray-900'
  const hoverBg = isDark ? 'hover:bg-dark-300' : 'hover:bg-gray-50'

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${textPrimary}`}>Inventario</h1>
          <p className={`${textSecondary} mt-1`}>Gestiona todos tus productos</p>
        </div>
        <Link to="/products/new" className="btn-primary inline-flex items-center">
          <FiPlus className="mr-2" />
          Nuevo Producto
        </Link>
      </div>

      {/* Search and Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl p-6 border ${cardBg}`}
      >
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Buscar por nombre, código o código de barras..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${inputClass}`}
              />
            </div>
            <button
              onClick={() => setShowScanner(true)}
              className={`px-4 py-3 rounded-xl border transition-all duration-300 flex items-center gap-2 group
                         ${isDark 
                           ? 'bg-dark-300 border-gray-700 text-gray-400 hover:text-primary-400 hover:border-primary-500/50' 
                           : 'bg-gray-50 border-gray-300 text-gray-500 hover:text-primary-500 hover:border-primary-500/50'}`}
              title="Escanear código de barras"
            >
              <HiOutlineQrcode size={20} />
              <span className="hidden sm:inline">Escanear</span>
            </button>
          </div>

          {/* Warehouse Filter */}
          <select
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            className={`w-full lg:w-48 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
          >
            <option value="all">Todos los almacenes</option>
            {warehouses.slice(1).map(wh => (
              <option key={wh.id} value={wh.name}>{wh.name}</option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={`w-full lg:w-48 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
          >
            <option value="all">Todas las categorías</option>
            {categories.slice(1).map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={`w-full lg:w-40 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
          >
            {statuses.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={`w-full lg:w-48 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
          >
            <option value="name">Nombre A-Z</option>
            <option value="name-desc">Nombre Z-A</option>
            <option value="stock">Mayor Stock</option>
            <option value="stock-asc">Menor Stock</option>
            <option value="price">Mayor Precio</option>
            <option value="price-asc">Menor Precio</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className={`flex flex-wrap items-center justify-between gap-4 mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 500) }}
              className="btn-secondary flex items-center"
            >
              <FiRefreshCw className="mr-2" />
              Actualizar
            </button>
            <button onClick={exportToExcel} className="btn-secondary flex items-center">
              <FiDownload className="mr-2" />
              Excel
            </button>
            <button onClick={exportToPDF} className="btn-secondary flex items-center">
              <FiFileText className="mr-2" />
              PDF
            </button>
          </div>

          <div className="flex items-center gap-4">
            <span className={`${textSecondary} text-sm`}>
              Mostrando {indexOfFirstProduct + 1} - {Math.min(indexOfLastProduct, filteredProducts.length)} de {filteredProducts.length} productos
            </span>
            
            {/* View Mode Toggle */}
            <div className={`flex items-center rounded-xl p-1 ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-primary-600 text-white' : `${textSecondary} ${hoverBg}`
                }`}
              >
                <FiGrid size={18} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-primary-600 text-white' : `${textSecondary} ${hoverBg}`
                }`}
              >
                <FiList size={18} />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Products Grid/List */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={FiPackage}
          title="No se encontraron productos"
          description="No hay productos que coincidan con tu búsqueda. Intenta con otros filtros o agrega un nuevo producto."
          action={() => navigate('/products/new')}
          actionLabel="Agregar Producto"
        />
      ) : viewMode === 'grid' ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {currentProducts.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-2xl border overflow-hidden card-hover group ${cardBg}`}
            >
              {/* Product Image */}
              <div className={`relative h-40 flex items-center justify-center ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                {(product.image || product.image_url) ? (
                  <img src={product.image || product.image_url} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <FiPackage className={`w-16 h-16 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                )}
                
                {/* Status Badge */}
                <div className="absolute top-3 right-3">
                  {getStatusBadge(product.status, product.stock, product.minStock)}
                </div>

                {/* Warehouse Badge */}
                <div className="absolute top-3 left-3">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-medium">
                    <FiMapPin size={10} />
                    {product.warehouse}
                  </span>
                </div>

                {/* Quick Actions - Show on Hover */}
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-2 
                                opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleViewProduct(product)}
                    className={`p-2 rounded-lg text-white hover:bg-primary-600 transition-colors ${isDark ? 'bg-dark-300' : 'bg-gray-700'}`}
                    title="Ver detalles"
                  >
                    <FiEye size={18} />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedProduct(product)
                      setShowCodesModal(true)
                    }}
                    className={`p-2 rounded-lg text-white hover:bg-blue-600 transition-colors ${isDark ? 'bg-dark-300' : 'bg-gray-700'}`}
                    title="Ver códigos"
                  >
                    <HiOutlineQrcode size={18} />
                  </button>
                  <Link
                    to={`/products/edit/${product.id}`}
                    className={`p-2 rounded-lg text-white hover:bg-primary-600 transition-colors ${isDark ? 'bg-dark-300' : 'bg-gray-700'}`}
                    title="Editar"
                  >
                    <FiEdit2 size={18} />
                  </Link>
                  <button
                    onClick={() => handleDelete(product)}
                    className={`p-2 rounded-lg text-white hover:bg-red-600 transition-colors ${isDark ? 'bg-dark-300' : 'bg-gray-700'}`}
                    title="Eliminar"
                  >
                    <FiTrash2 size={18} />
                  </button>
                </div>
              </div>

              {/* Product Info */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-1">
                  <span className={`text-xs ${textSecondary}`}>{product.code}</span>
                  <span className="text-xs text-primary-400">{product.category}</span>
                </div>
                <h3 className={`font-semibold ${textPrimary} truncate`}>{product.name}</h3>
                
                {/* Brand, Type, Size */}
                <div className="flex flex-wrap gap-1 mt-2">
                  {product.brand && (
                    <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-dark-300 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                      {product.brand}
                    </span>
                  )}
                  {product.unitType && product.unitType !== 'unidad' && (
                    <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
                      {unitTypes.find(u => u.value === product.unitType)?.label || product.unitType}
                    </span>
                  )}
                  {product.size && (
                    <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                      Talla: {product.size}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between mt-3">
                  <span className={`text-2xl font-bold ${textPrimary}`}>
                    ${product.salePrice.toLocaleString()}
                  </span>
                  <span className={`text-sm font-medium ${
                    product.stock === 0 ? 'text-red-400' :
                    product.stock <= product.minStock ? 'text-amber-400' : textSecondary
                  }`}>
                    Stock: {product.stock}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`rounded-2xl border overflow-hidden ${cardBg}`}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={isDark ? 'bg-dark-300' : 'bg-gray-50'}>
                <tr>
                  <th className={`text-left p-4 font-semibold ${textSecondary}`}>Producto</th>
                  <th className={`text-left p-4 font-semibold ${textSecondary}`}>Código</th>
                  <th className={`text-left p-4 font-semibold ${textSecondary}`}>Marca</th>
                  <th className={`text-left p-4 font-semibold ${textSecondary}`}>Categoría</th>
                  <th className={`text-center p-4 font-semibold ${textSecondary}`}>Tipo/Talla</th>
                  <th className={`text-center p-4 font-semibold ${textSecondary}`}>Stock</th>
                  <th className={`text-right p-4 font-semibold ${textSecondary}`}>Precio</th>
                  <th className={`text-center p-4 font-semibold ${textSecondary}`}>Estado</th>
                  <th className={`text-center p-4 font-semibold ${textSecondary}`}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {currentProducts.map((product) => (
                  <tr key={product.id} className={`border-t ${isDark ? 'border-gray-800 hover:bg-dark-300/50' : 'border-gray-100 hover:bg-gray-50'}`}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                          {(product.image || product.image_url) ? (
                            <img src={product.image || product.image_url} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <FiPackage className="text-primary-400" />
                          )}
                        </div>
                        <div>
                          <span className={`font-medium ${textPrimary} block`}>{product.name}</span>
                          <span className={`text-xs ${textSecondary}`}>{product.warehouse}</span>
                        </div>
                      </div>
                    </td>
                    <td className={`p-4 ${textSecondary}`}>{product.code}</td>
                    <td className={`p-4 ${textSecondary}`}>{product.brand || '-'}</td>
                    <td className={`p-4 ${textSecondary}`}>{product.category}</td>
                    <td className="p-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-dark-400 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                          {unitTypes.find(u => u.value === product.unitType)?.label || 'Unidad'}
                        </span>
                        {product.size && (
                          <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                            {product.size}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`font-medium ${
                        product.stock === 0 ? 'text-red-400' :
                        product.stock <= product.minStock ? 'text-amber-400' : textPrimary
                      }`}>
                        {product.stock}
                      </span>
                    </td>
                    <td className={`p-4 text-right ${textPrimary} font-medium`}>${product.salePrice.toLocaleString()}</td>
                    <td className="p-4 text-center">
                      {getStatusBadge(product.status, product.stock, product.minStock)}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleViewProduct(product)}
                          className={`p-2 rounded-lg ${textSecondary} hover:text-primary-400 ${hoverBg} transition-colors`}
                          title="Ver detalles"
                        >
                          <FiEye size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProduct(product)
                            setShowCodesModal(true)
                          }}
                          className={`p-2 rounded-lg ${textSecondary} hover:text-blue-400 ${hoverBg} transition-colors`}
                          title="Ver códigos"
                        >
                          <HiOutlineQrcode size={16} />
                        </button>
                        <Link
                          to={`/products/edit/${product.id}`}
                          className={`p-2 rounded-lg ${textSecondary} hover:text-primary-400 ${hoverBg} transition-colors`}
                          title="Editar"
                        >
                          <FiEdit2 size={16} />
                        </Link>
                        <button
                          onClick={() => handleDelete(product)}
                          className={`p-2 rounded-lg ${textSecondary} hover:text-red-400 ${hoverBg} transition-colors`}
                          title="Eliminar"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`p-2 rounded-lg ${isDark ? 'bg-dark-200' : 'bg-gray-100'} ${textSecondary} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <FiChevronLeft size={20} />
          </button>
          
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i + 1}
              onClick={() => setCurrentPage(i + 1)}
              className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                currentPage === i + 1
                  ? 'bg-primary-600 text-white'
                  : `${isDark ? 'bg-dark-200' : 'bg-gray-100'} ${textSecondary} ${hoverBg}`
              }`}
            >
              {i + 1}
            </button>
          ))}
          
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-lg ${isDark ? 'bg-dark-200' : 'bg-gray-100'} ${textSecondary} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <FiChevronRight size={20} />
          </button>
        </div>
      )}

      {/* Product Detail Modal */}
      <Modal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        title="Detalles del Producto"
        size="lg"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="flex items-start gap-6">
              <div className={`w-32 h-32 rounded-xl flex items-center justify-center overflow-hidden ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                {(selectedProduct.image || selectedProduct.image_url) ? (
                  <img 
                    src={selectedProduct.image || selectedProduct.image_url} 
                    alt={selectedProduct.name} 
                    className="w-full h-full object-cover" 
                  />
                ) : (
                  <FiPackage className={`w-16 h-16 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                )}
              </div>
              <div className="flex-1">
                <h3 className={`text-xl font-bold ${textPrimary}`}>{selectedProduct.name}</h3>
                <p className={`${textSecondary} mt-1`}>{selectedProduct.code}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {getStatusBadge(selectedProduct.status, selectedProduct.stock, selectedProduct.minStock)}
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-medium">
                    <FiMapPin size={10} />
                    {selectedProduct.warehouse}
                  </span>
                  {selectedProduct.brand && (
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-700'}`}>
                      {selectedProduct.brand}
                    </span>
                  )}
                  {selectedProduct.size && (
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                      Talla: {selectedProduct.size}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Categoría</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.category}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Marca</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.brand || '-'}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Tipo de Unidad</p>
                <p className={`${textPrimary} font-medium mt-1`}>{unitTypes.find(u => u.value === selectedProduct.unitType)?.label || 'Unidad'}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Talla</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.size || 'N/A'}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Código de Barras</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.barcode}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Ubicación</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.location}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Stock Actual</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.stock} {unitTypes.find(u => u.value === selectedProduct.unitType)?.label.toLowerCase() || 'unidades'}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Stock Mínimo</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.minStock}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Proveedor</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.supplier}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Precio de Compra</p>
                <p className={`${textPrimary} font-medium mt-1`}>${selectedProduct.purchasePrice.toLocaleString()}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Precio de Venta</p>
                <p className="text-emerald-400 font-medium mt-1">${selectedProduct.salePrice.toLocaleString()}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                <p className={`${textSecondary} text-sm`}>Almacén</p>
                <p className={`${textPrimary} font-medium mt-1`}>{selectedProduct.warehouse}</p>
              </div>
            </div>

            {/* Sección de Tallas (si el producto tiene múltiples tallas) */}
            {selectedProduct.hasSizes && selectedProduct.sizes && selectedProduct.sizes.length > 0 && (
              <div className={`p-4 rounded-xl ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} border ${isDark ? 'border-purple-500/20' : 'border-purple-200'}`}>
                <div className="flex items-center gap-2 mb-4">
                  <div className={`p-2 rounded-lg ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                    <FiPackage className="text-purple-500" size={18} />
                  </div>
                  <h4 className={`font-semibold ${textPrimary}`}>Stock por Tallas</h4>
                  <span className={`ml-auto text-sm font-medium ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
                    Tipo: {selectedProduct.sizeType === 'ropa' ? '👕 Ropa' : 
                           selectedProduct.sizeType === 'calzado' ? '👟 Calzado' : 
                           selectedProduct.sizeType === 'numerico' ? '🔢 Numérico' : 
                           selectedProduct.sizeType === 'infantil' ? '👶 Infantil' : selectedProduct.sizeType}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {selectedProduct.sizes.map((sizeInfo, idx) => (
                    <div 
                      key={idx}
                      className={`p-3 rounded-xl text-center ${
                        sizeInfo.stock === 0 
                          ? isDark ? 'bg-red-500/20 border border-red-500/30' : 'bg-red-50 border border-red-200'
                          : sizeInfo.stock <= 5 
                            ? isDark ? 'bg-amber-500/20 border border-amber-500/30' : 'bg-amber-50 border border-amber-200'
                            : isDark ? 'bg-dark-300 border border-gray-600' : 'bg-white border border-gray-200'
                      }`}
                    >
                      <p className={`font-bold text-lg ${textPrimary}`}>{sizeInfo.size}</p>
                      <p className={`text-sm ${
                        sizeInfo.stock === 0 
                          ? 'text-red-500' 
                          : sizeInfo.stock <= 5 
                            ? 'text-amber-500' 
                            : isDark ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {sizeInfo.stock} {sizeInfo.stock === 0 ? '❌' : sizeInfo.stock <= 5 ? '⚠️' : ''}
                      </p>
                    </div>
                  ))}
                </div>
                <div className={`mt-4 pt-3 border-t ${isDark ? 'border-purple-500/20' : 'border-purple-200'}`}>
                  <div className="flex items-center justify-between">
                    <span className={textSecondary}>Stock Total (todas las tallas):</span>
                    <span className={`text-xl font-bold ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
                      {selectedProduct.sizes.reduce((sum, s) => sum + (s.stock || 0), 0)} {unitTypes.find(u => u.value === selectedProduct.unitType)?.label.toLowerCase() || 'unidades'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Botón para ver códigos */}
            <div className={`p-4 rounded-xl ${isDark ? 'bg-gradient-to-r from-blue-900/30 to-purple-900/30' : 'bg-gradient-to-r from-blue-50 to-purple-50'} border ${isDark ? 'border-blue-500/20' : 'border-blue-200'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                    <BiBarcode className="text-blue-500" size={24} />
                  </div>
                  <div>
                    <p className={`font-medium ${textPrimary}`}>Códigos del Producto</p>
                    <p className={`text-sm ${textSecondary}`}>Ver, descargar o imprimir código de barras y QR</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCodesModal(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors"
                >
                  <HiOutlineQrcode size={18} />
                  Ver Códigos
                </button>
              </div>
            </div>

            <div className={`flex items-center justify-end gap-3 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <button onClick={() => setShowProductModal(false)} className="btn-secondary">
                Cerrar
              </button>
              <Link to={`/products/edit/${selectedProduct.id}`} className="btn-primary">
                Editar Producto
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Eliminar Producto"
        message={`¿Estás seguro de eliminar "${productToDelete?.name}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        type="danger"
      />

      {/* Barcode Scanner Modal */}
      <BarcodeScanner
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={(barcode) => {
          setSearchQuery(barcode)
          toast.success(`Código escaneado: ${barcode}`)
        }}
      />

      {/* Product Codes Modal (Barcode & QR) */}
      <ProductCodes
        isOpen={showCodesModal}
        onClose={() => setShowCodesModal(false)}
        product={selectedProduct}
      />
    </div>
  )
}
