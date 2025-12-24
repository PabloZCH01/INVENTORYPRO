import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiTrendingUp, FiTrendingDown, FiFilter, FiDownload, 
  FiSearch, FiPlus, FiPackage, FiCalendar, FiRepeat, FiHome, FiFileText,
  FiX, FiTrash2, FiEye, FiLayers
} from 'react-icons/fi'
import { HiOutlineQrcode } from 'react-icons/hi'
import toast from 'react-hot-toast'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import Modal from '../components/UI/Modal'
import BarcodeScanner from '../components/UI/BarcodeScanner'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'

export default function Movements() {
  const { isDark } = useTheme()
  const [loading, setLoading] = useState(true)
  const [movements, setMovements] = useState([])
  const [filteredMovements, setFilteredMovements] = useState([])
  const [products, setProducts] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedMovement, setSelectedMovement] = useState(null)
  const [selectedType, setSelectedType] = useState('all')
  const [selectedWarehouse, setSelectedWarehouse] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  
  // Estados para el formulario de nuevo movimiento
  const [movementType, setMovementType] = useState('entrada')
  const [productSearch, setProductSearch] = useState('')
  const [showProductList, setShowProductList] = useState(false)
  const [selectedProducts, setSelectedProducts] = useState([])
  const [warehouseId, setWarehouseId] = useState('')
  const [warehouseToId, setWarehouseToId] = useState('')
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  
  const searchInputRef = useRef(null)
  const productListRef = useRef(null)

  // Cargar datos iniciales desde localStorage únicamente
  useEffect(() => {
    const timer = setTimeout(() => {
      // Cargar productos desde localStorage
      const savedProducts = localStorage.getItem('products')
      if (savedProducts) {
        const parsedProducts = JSON.parse(savedProducts)
        setProducts(parsedProducts.map(p => ({
          id: p.id,
          name: p.name,
          code: p.code,
          barcode: p.barcode || '',
          brand: p.brand || '',
          stock: p.stock,
          hasSizes: p.hasSizes || false,
          sizeType: p.sizeType || null,
          sizes: p.sizes || []
        })))
      } else {
        setProducts([])
      }
      
      // Cargar almacenes desde localStorage
      const savedWarehouses = localStorage.getItem('warehouses')
      if (savedWarehouses) {
        setWarehouses(JSON.parse(savedWarehouses))
      } else {
        setWarehouses([])
      }
      
      // Cargar movimientos desde localStorage
      const savedMovements = localStorage.getItem('movements')
      if (savedMovements) {
        setMovements(JSON.parse(savedMovements))
        setFilteredMovements(JSON.parse(savedMovements))
      } else {
        setMovements([])
        setFilteredMovements([])
      }
      
      setLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [])

  // Filtrar movimientos
  useEffect(() => {
    let result = [...movements]

    if (selectedType !== 'all') {
      result = result.filter(m => m.type === selectedType)
    }

    if (selectedWarehouse !== 'all') {
      result = result.filter(m => m.warehouse === selectedWarehouse || m.warehouseTo === selectedWarehouse)
    }

    if (searchQuery) {
      result = result.filter(m => 
        m.product?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.productCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.reference?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredMovements(result)
  }, [movements, selectedType, selectedWarehouse, searchQuery])

  // Cerrar lista de productos al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (productListRef.current && !productListRef.current.contains(e.target) &&
          searchInputRef.current && !searchInputRef.current.contains(e.target)) {
        setShowProductList(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Filtrar productos para busqueda
  const filteredProducts = products.filter(p => {
    if (!productSearch) return true
    const search = productSearch.toLowerCase()
    return p.name.toLowerCase().includes(search) ||
           p.code.toLowerCase().includes(search) ||
           (p.barcode && p.barcode.toLowerCase().includes(search)) ||
           (p.brand && p.brand.toLowerCase().includes(search))
  })

  // Agregar producto a la lista de movimiento
  const addProductToMovement = (product) => {
    if (selectedProducts.find(p => p.id === product.id)) {
      toast.error('Este producto ya esta en la lista')
      return
    }
    
    // Si tiene tallas, crear objeto con cantidades por talla
    if (product.hasSizes && product.sizes && product.sizes.length > 0) {
      const sizeQuantities = {}
      product.sizes.forEach(s => {
        sizeQuantities[s.size] = 0
      })
      setSelectedProducts([...selectedProducts, { 
        ...product, 
        quantity: 0,
        sizeQuantities: sizeQuantities
      }])
    } else {
      setSelectedProducts([...selectedProducts, { ...product, quantity: 1 }])
    }
    setProductSearch('')
    setShowProductList(false)
  }

  // Actualizar cantidad de producto
  const updateProductQuantity = (productId, quantity) => {
    setSelectedProducts(selectedProducts.map(p => 
      p.id === productId ? { ...p, quantity: Math.max(1, quantity) } : p
    ))
  }

  // Actualizar cantidad por talla
  const updateSizeQuantity = (productId, size, quantity) => {
    setSelectedProducts(selectedProducts.map(p => {
      if (p.id === productId && p.hasSizes) {
        const newSizeQuantities = { ...p.sizeQuantities, [size]: Math.max(0, quantity) }
        const totalQuantity = Object.values(newSizeQuantities).reduce((sum, q) => sum + q, 0)
        return { ...p, sizeQuantities: newSizeQuantities, quantity: totalQuantity }
      }
      return p
    }))
  }

  // Eliminar producto de la lista
  const removeProductFromMovement = (productId) => {
    setSelectedProducts(selectedProducts.filter(p => p.id !== productId))
  }

  // Manejar escaneo de codigo de barras
  const handleBarcodeScan = (barcode) => {
    const product = products.find(p => p.barcode === barcode || p.code === barcode)
    if (product) {
      addProductToMovement(product)
      toast.success('Producto encontrado: ' + product.name)
    } else {
      toast.error('Producto no encontrado con ese codigo')
    }
    setShowScanner(false)
  }

  // Registrar movimiento
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (selectedProducts.length === 0) {
      toast.error('Agrega al menos un producto')
      return
    }

    // Validar productos con tallas
    for (const item of selectedProducts) {
      if (item.hasSizes && item.quantity === 0) {
        toast.error('Ingresa al menos una cantidad por talla para "' + item.name + '"')
        return
      }
    }

    if (!warehouseId) {
      toast.error('Selecciona un almacen')
      return
    }

    if (movementType === 'transferencia' && !warehouseToId) {
      toast.error('Selecciona el almacen de destino')
      return
    }

    if (movementType === 'transferencia' && warehouseId === warehouseToId) {
      toast.error('El almacen de origen y destino no pueden ser iguales')
      return
    }

    // Validar stock para salidas y transferencias
    for (const item of selectedProducts) {
      if (movementType === 'salida' || movementType === 'transferencia') {
        if (item.hasSizes && item.sizeQuantities) {
          // Validar stock por cada talla
          for (const size of Object.keys(item.sizeQuantities)) {
            const sizeStock = item.sizes.find(s => s.size === size)?.stock || 0
            const sizeQty = item.sizeQuantities[size]
            if (sizeQty > sizeStock) {
              toast.error('No hay suficiente stock de "' + item.name + '" talla ' + size + ' (Disponible: ' + sizeStock + ')')
              return
            }
          }
        } else {
          if (item.quantity > item.stock) {
            toast.error('No hay suficiente stock de "' + item.name + '" (Disponible: ' + item.stock + ')')
            return
          }
        }
      }
    }

    const warehouse = warehouses.find(w => w.id === parseInt(warehouseId))
    const warehouseTo = warehouseToId ? warehouses.find(w => w.id === parseInt(warehouseToId)) : null
    const isMassive = selectedProducts.length > 1
    const totalQuantity = selectedProducts.reduce((sum, p) => sum + p.quantity, 0)

    // Crear items del movimiento
    const movementItems = selectedProducts.map(item => ({
      productId: item.id,
      productName: item.name,
      productCode: item.code,
      quantity: item.quantity,
      previousStock: item.stock,
      newStock: movementType === 'entrada' ? item.stock + item.quantity : item.stock - item.quantity,
      hasSizes: item.hasSizes || false,
      sizeQuantities: item.hasSizes ? item.sizeQuantities : null,
      sizes: item.hasSizes ? item.sizes.map(s => ({
        size: s.size,
        quantity: item.sizeQuantities[s.size] || 0,
        previousStock: s.stock,
        newStock: movementType === 'entrada' ? s.stock + (item.sizeQuantities[s.size] || 0) : s.stock - (item.sizeQuantities[s.size] || 0)
      })) : null
    }))

    const newMovement = {
      id: Date.now(),
      type: movementType,
      isMassive: isMassive,
      product: isMassive ? selectedProducts.length + ' productos' : selectedProducts[0].name,
      productCode: isMassive ? 'MASIVO' : selectedProducts[0].code,
      quantity: totalQuantity,
      previousStock: isMassive ? null : selectedProducts[0].stock,
      newStock: isMassive ? null : movementItems[0].newStock,
      warehouse: warehouse?.name || 'Sin almacen',
      warehouseTo: warehouseTo?.name || null,
      reason: reason || (movementType === 'entrada' ? 'Entrada manual' : movementType === 'transferencia' ? 'Transferencia' : 'Salida manual'),
      reference: reference || 'MOV-' + Date.now(),
      user: 'Admin',
      createdAt: new Date().toISOString(),
      items: isMassive ? movementItems : null
    }

    // Actualizar movimientos
    const updatedMovements = [newMovement, ...movements]
    setMovements(updatedMovements)
    localStorage.setItem('movements', JSON.stringify(updatedMovements))
    
    // Actualizar stock de los productos en localStorage
    const savedProducts = localStorage.getItem('products')
    if (savedProducts) {
      const allProducts = JSON.parse(savedProducts)
      
      for (const item of selectedProducts) {
        const productIndex = allProducts.findIndex(p => p.id === item.id)
        if (productIndex !== -1) {
          const product = allProducts[productIndex]
          
          // Manejar productos con tallas
          if (product.hasSizes && product.sizes && item.sizeQuantities) {
            // Actualizar stock por cada talla
            product.sizes = product.sizes.map(s => {
              const sizeQty = item.sizeQuantities[s.size] || 0
              const newSizeStock = movementType === 'entrada' 
                ? s.stock + sizeQty 
                : s.stock - sizeQty
              return { ...s, stock: newSizeStock }
            })
            // Calcular stock total
            product.stock = product.sizes.reduce((sum, s) => sum + s.stock, 0)
          } else {
            // Producto sin tallas
            const newStock = movementType === 'entrada' 
              ? product.stock + item.quantity 
              : product.stock - item.quantity
            product.stock = newStock
          }
          
          // Actualizar estado
          product.status = product.stock === 0 ? 'out' : product.stock <= (product.minStock || 10) ? 'low' : 'normal'
          allProducts[productIndex] = product
        }
      }
      
      localStorage.setItem('products', JSON.stringify(allProducts))
      
      // Actualizar estado local de productos
      setProducts(allProducts.map(p => ({
        id: p.id,
        name: p.name,
        code: p.code,
        barcode: p.barcode || '',
        brand: p.brand || '',
        stock: p.stock,
        hasSizes: p.hasSizes || false,
        sizeType: p.sizeType || null,
        sizes: p.sizes || []
      })))
    }
    
    const typeLabels = { entrada: 'Entrada', salida: 'Salida', transferencia: 'Transferencia' }
    toast.success(typeLabels[movementType] + (isMassive ? ' masiva' : '') + ' registrada correctamente')
    
    // Resetear formulario
    resetForm()
    setShowModal(false)
  }

  const resetForm = () => {
    setMovementType('entrada')
    setProductSearch('')
    setSelectedProducts([])
    setWarehouseId('')
    setWarehouseToId('')
    setReason('')
    setReference('')
  }

  // Ver detalle de movimiento
  const viewMovementDetail = (movement) => {
    setSelectedMovement(movement)
    setShowDetailModal(true)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Exportar movimiento masivo individual a Excel
  const exportMassiveToExcel = (movement) => {
    if (!movement || !movement.items) {
      toast.error('No hay productos para exportar')
      return
    }

    try {
      const typeLabel = movement.type === 'entrada' ? 'Entrada' : movement.type === 'salida' ? 'Salida' : 'Transferencia'
      
      // Datos del movimiento
      const infoData = [
        { 'Campo': 'Tipo de Movimiento', 'Valor': typeLabel + ' Masiva' },
        { 'Campo': 'Fecha', 'Valor': formatDate(movement.createdAt) },
        { 'Campo': 'Referencia', 'Valor': movement.reference },
        { 'Campo': 'Almacén', 'Valor': movement.warehouse },
        { 'Campo': 'Almacén Destino', 'Valor': movement.warehouseTo || 'N/A' },
        { 'Campo': 'Motivo', 'Valor': movement.reason },
        { 'Campo': 'Usuario', 'Valor': movement.user },
        { 'Campo': 'Total Productos', 'Valor': movement.items.length },
        { 'Campo': 'Total Unidades', 'Valor': movement.quantity },
      ]

      // Datos de productos
      const productsData = movement.items.map((item, index) => ({
        '#': index + 1,
        'Producto': item.productName,
        'Código': item.productCode,
        'Cantidad': (movement.type === 'entrada' ? '+' : '-') + item.quantity,
        'Stock Anterior': item.previousStock,
        'Stock Nuevo': item.newStock
      }))

      const wb = XLSX.utils.book_new()
      
      // Hoja de información general
      const wsInfo = XLSX.utils.json_to_sheet(infoData)
      XLSX.utils.book_append_sheet(wb, wsInfo, 'Información')
      
      // Hoja de productos
      const wsProducts = XLSX.utils.json_to_sheet(productsData)
      XLSX.utils.book_append_sheet(wb, wsProducts, 'Productos')

      const fecha = new Date().toLocaleDateString('es-ES').replace(/\//g, '-')
      XLSX.writeFile(wb, 'MovimientoMasivo_' + movement.reference + '_' + fecha + '.xlsx')
      toast.success('Excel exportado: ' + movement.items.length + ' productos')
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      toast.error('Error al exportar a Excel')
    }
  }

  // Exportar movimiento masivo individual a PDF
  const exportMassiveToPDF = (movement) => {
    if (!movement || !movement.items) {
      toast.error('No hay productos para exportar')
      return
    }

    try {
      const doc = new jsPDF()
      const typeLabel = movement.type === 'entrada' ? 'Entrada' : movement.type === 'salida' ? 'Salida' : 'Transferencia'
      const typeColor = movement.type === 'entrada' ? [16, 185, 129] : movement.type === 'salida' ? [239, 68, 68] : [59, 130, 246]
      
      // Título
      doc.setFontSize(22)
      doc.setTextColor(...typeColor)
      doc.text(typeLabel + ' Masiva', 14, 22)
      
      // Referencia
      doc.setFontSize(12)
      doc.setTextColor(99, 102, 241)
      doc.text(movement.reference, 14, 30)
      
      // Información del movimiento
      doc.setFontSize(10)
      doc.setTextColor(100)
      doc.text('Fecha: ' + formatDate(movement.createdAt), 14, 42)
      doc.text('Almacén: ' + movement.warehouse + (movement.warehouseTo ? ' → ' + movement.warehouseTo : ''), 14, 48)
      doc.text('Motivo: ' + movement.reason, 14, 54)
      doc.text('Usuario: ' + movement.user, 14, 60)
      
      // Badge de productos
      doc.setFillColor(147, 51, 234)
      doc.roundedRect(140, 15, 55, 20, 3, 3, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(11)
      doc.text(movement.items.length + ' Productos', 152, 27)

      // Tabla de productos
      const tableData = movement.items.map((item, index) => [
        index + 1,
        item.productName,
        item.productCode,
        (movement.type === 'entrada' ? '+' : '-') + item.quantity,
        item.previousStock,
        item.newStock
      ])

      autoTable(doc, {
        startY: 70,
        head: [['#', 'Producto', 'Código', 'Cantidad', 'Stock Ant.', 'Stock Nuevo']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: typeColor },
        styles: { fontSize: 9 },
        columnStyles: {
          0: { halign: 'center', cellWidth: 10 },
          3: { halign: 'center', fontStyle: 'bold' },
          4: { halign: 'center' },
          5: { halign: 'center', fontStyle: 'bold' }
        }
      })

      // Total al final
      const finalY = doc.lastAutoTable.finalY + 10
      doc.setFillColor(...typeColor)
      doc.roundedRect(14, finalY, 182, 15, 3, 3, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(12)
      doc.text('Total: ' + movement.items.length + ' productos | ' + (movement.type === 'entrada' ? '+' : '-') + movement.quantity + ' unidades', 20, finalY + 10)

      const fecha = new Date().toLocaleDateString('es-ES').replace(/\//g, '-')
      doc.save('MovimientoMasivo_' + movement.reference + '_' + fecha + '.pdf')
      toast.success('PDF exportado correctamente')
    } catch (error) {
      console.error('Error exporting to PDF:', error)
      toast.error('Error al exportar a PDF')
    }
  }

  const exportToExcel = () => {
    if (filteredMovements.length === 0) {
      toast.error('No hay movimientos para exportar')
      return
    }

    try {
      const excelData = filteredMovements.map(movement => ({
        'Fecha': formatDate(movement.createdAt),
        'Tipo': movement.type === 'entrada' ? 'Entrada' : movement.type === 'salida' ? 'Salida' : 'Transferencia',
        'Masivo': movement.isMassive ? 'Si' : 'No',
        'Producto': movement.product,
        'Codigo': movement.productCode,
        'Cantidad': movement.quantity,
        'Stock Anterior': movement.previousStock || '-',
        'Stock Nuevo': movement.newStock || '-',
        'Almacen Origen': movement.warehouse,
        'Almacen Destino': movement.warehouseTo || '-',
        'Razon': movement.reason,
        'Referencia': movement.reference,
        'Usuario': movement.user
      }))

      const ws = XLSX.utils.json_to_sheet(excelData)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Movimientos')

      const fecha = new Date().toLocaleDateString('es-ES').replace(/\//g, '-')
      XLSX.writeFile(wb, 'Movimientos_' + fecha + '.xlsx')
      toast.success('Excel exportado: ' + filteredMovements.length + ' movimientos')
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      toast.error('Error al exportar a Excel')
    }
  }

  const exportToPDF = () => {
    if (filteredMovements.length === 0) {
      toast.error('No hay movimientos para exportar')
      return
    }

    try {
      const doc = new jsPDF('landscape')
      
      doc.setFontSize(18)
      doc.setTextColor(99, 102, 241)
      doc.text('Reporte de Movimientos de Inventario', 14, 22)
      
      doc.setFontSize(10)
      doc.setTextColor(100)
      doc.text('Generado: ' + new Date().toLocaleString('es-ES'), 14, 30)

      const tableData = filteredMovements.map(m => [
        formatDate(m.createdAt),
        m.type === 'entrada' ? 'Entrada' : m.type === 'salida' ? 'Salida' : 'Transf.',
        m.isMassive ? 'Si' : 'No',
        m.product,
        m.quantity,
        m.warehouse,
        m.reason,
        m.reference
      ])

      autoTable(doc, {
        startY: 35,
        head: [['Fecha', 'Tipo', 'Masivo', 'Producto', 'Cantidad', 'Almacen', 'Motivo', 'Referencia']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [99, 102, 241] }
      })

      const fecha = new Date().toLocaleDateString('es-ES').replace(/\//g, '-')
      doc.save('Movimientos_' + fecha + '.pdf')
      toast.success('PDF exportado correctamente')
    } catch (error) {
      console.error('Error exporting to PDF:', error)
      toast.error('Error al exportar a PDF')
    }
  }

  // Calcular estadisticas
  const stats = {
    total: movements.length,
    entradas: movements.filter(m => m.type === 'entrada').reduce((sum, m) => sum + m.quantity, 0),
    salidas: movements.filter(m => m.type === 'salida').reduce((sum, m) => sum + m.quantity, 0),
    transferencias: movements.filter(m => m.type === 'transferencia').length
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div>
          <h1 className={`text-2xl lg:text-3xl font-bold ${textPrimary}`}>Movimientos</h1>
          <p className={textSecondary}>Historial de entradas, salidas y transferencias de inventario</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowModal(true)} className="btn-success flex items-center gap-2">
            <FiPlus />
            Nuevo Movimiento
          </button>
          <button 
            onClick={() => setShowModal(true)} 
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium transition-colors flex items-center gap-2"
          >
            <FiLayers />
            Mov. Masivo
          </button>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textSecondary}`}>Total Movimientos</p>
              <p className={`text-3xl font-bold ${textPrimary}`}>{stats.total}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
              <FiPackage className="text-primary-400" size={24} />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textSecondary}`}>Entradas</p>
              <p className="text-3xl font-bold text-emerald-400">+{stats.entradas}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <FiTrendingUp className="text-emerald-400" size={24} />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textSecondary}`}>Salidas</p>
              <p className="text-3xl font-bold text-red-400">-{stats.salidas}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
              <FiTrendingDown className="text-red-400" size={24} />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`rounded-2xl p-5 border ${cardBg}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textSecondary}`}>Transferencias</p>
              <p className="text-3xl font-bold text-blue-400">{stats.transferencias}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <FiRepeat className="text-blue-400" size={24} />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className={`rounded-2xl p-4 border ${cardBg}`}
      >
        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Buscar por producto, codigo o referencia..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-11 pr-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${inputClass}`}
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className={`w-full lg:w-48 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
          >
            <option value="all">Todos los tipos</option>
            <option value="entrada">Entradas</option>
            <option value="salida">Salidas</option>
            <option value="transferencia">Transferencias</option>
          </select>

          <select
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            className={`w-full lg:w-48 px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
          >
            <option value="all">Todos los almacenes</option>
            {warehouses.map(wh => (
              <option key={wh.id} value={wh.name}>{wh.name}</option>
            ))}
          </select>

          <button onClick={exportToExcel} className="btn-secondary flex items-center">
            <FiDownload className="mr-2" />
            Excel
          </button>
          <button onClick={exportToPDF} className="btn-secondary flex items-center">
            <FiFileText className="mr-2" />
            PDF
          </button>
        </div>
      </motion.div>

      {/* Movements Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className={`rounded-2xl border overflow-hidden ${cardBg}`}
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={isDark ? 'bg-dark-300' : 'bg-gray-50'}>
              <tr>
                <th className={`text-left p-4 font-semibold ${textSecondary}`}>Tipo</th>
                <th className={`text-left p-4 font-semibold ${textSecondary}`}>Producto</th>
                <th className={`text-left p-4 font-semibold ${textSecondary}`}>Almacen</th>
                <th className={`text-center p-4 font-semibold ${textSecondary}`}>Cantidad</th>
                <th className={`text-center p-4 font-semibold ${textSecondary}`}>Stock Ant.</th>
                <th className={`text-center p-4 font-semibold ${textSecondary}`}>Stock Nuevo</th>
                <th className={`text-left p-4 font-semibold ${textSecondary}`}>Motivo</th>
                <th className={`text-left p-4 font-semibold ${textSecondary}`}>Referencia</th>
                <th className={`text-left p-4 font-semibold ${textSecondary}`}>Fecha</th>
                <th className={`text-center p-4 font-semibold ${textSecondary}`}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredMovements.map((movement, index) => (
                <motion.tr
                  key={movement.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className={`border-t ${isDark ? 'border-gray-700/50 hover:bg-dark-300/50' : 'border-gray-100 hover:bg-gray-50'}`}
                >
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                        movement.type === 'entrada' 
                          ? 'bg-emerald-500/20 text-emerald-400' 
                          : movement.type === 'salida' 
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {movement.type === 'entrada' && <FiTrendingUp size={12} />}
                        {movement.type === 'salida' && <FiTrendingDown size={12} />}
                        {movement.type === 'transferencia' && <FiRepeat size={12} />}
                        {movement.type === 'entrada' ? 'Entrada' : movement.type === 'salida' ? 'Salida' : 'Transfer.'}
                      </span>
                      {movement.isMassive && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-purple-500/20 text-purple-400">
                          <FiLayers size={10} />
                          Masivo
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <div>
                      <p className={`font-medium ${textPrimary}`}>{movement.product}</p>
                      <p className={`text-sm ${textSecondary}`}>{movement.productCode}</p>
                    </div>
                  </td>
                  <td className="p-4">
                    <div>
                      <p className={textPrimary}>{movement.warehouse}</p>
                      {movement.warehouseTo && (
                        <p className={`text-sm ${textSecondary}`}>{"→"} {movement.warehouseTo}</p>
                      )}
                    </div>
                  </td>
                  <td className={`p-4 text-center font-bold ${
                    movement.type === 'entrada' ? 'text-emerald-400' : 
                    movement.type === 'salida' ? 'text-red-400' : 'text-blue-400'
                  }`}>
                    {movement.type === 'entrada' ? '+' : movement.type === 'salida' ? '-' : ''}
                    {movement.quantity}
                  </td>
                  <td className={`p-4 text-center ${textSecondary}`}>
                    {movement.previousStock ?? '-'}
                  </td>
                  <td className={`p-4 text-center ${textPrimary} font-medium`}>
                    {movement.newStock ?? '-'}
                  </td>
                  <td className={`p-4 ${textSecondary}`}>{movement.reason}</td>
                  <td className="p-4">
                    <span className="text-primary-400">{movement.reference}</span>
                  </td>
                  <td className={`p-4 ${textSecondary} text-sm`}>{formatDate(movement.createdAt)}</td>
                  <td className="p-4 text-center">
                    {movement.isMassive && (
                      <button
                        onClick={() => viewMovementDetail(movement)}
                        className={`p-2 rounded-lg ${isDark ? 'hover:bg-dark-400' : 'hover:bg-gray-100'} transition-colors`}
                        title="Ver detalle"
                      >
                        <FiEye className="text-primary-400" size={18} />
                      </button>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredMovements.length === 0 && (
          <div className="p-12 text-center">
            <FiPackage className={`mx-auto mb-4 ${textSecondary}`} size={48} />
            <p className={textSecondary}>No se encontraron movimientos</p>
          </div>
        )}
      </motion.div>

      {/* New Movement Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); resetForm() }}
        title="Nuevo Movimiento"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Type */}
          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Tipo de Movimiento
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => { setMovementType('entrada'); setWarehouseToId('') }}
                className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${
                  movementType === 'entrada'
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                    : isDark ? 'border-gray-700 text-gray-400 hover:border-gray-600' : 'border-gray-300 text-gray-500 hover:border-gray-400'
                }`}
              >
                <FiTrendingUp size={20} />
                Entrada
              </button>
              <button
                type="button"
                onClick={() => { setMovementType('salida'); setWarehouseToId('') }}
                className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${
                  movementType === 'salida'
                    ? 'border-red-500 bg-red-500/20 text-red-400'
                    : isDark ? 'border-gray-700 text-gray-400 hover:border-gray-600' : 'border-gray-300 text-gray-500 hover:border-gray-400'
                }`}
              >
                <FiTrendingDown size={20} />
                Salida
              </button>
              <button
                type="button"
                onClick={() => setMovementType('transferencia')}
                className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${
                  movementType === 'transferencia'
                    ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                    : isDark ? 'border-gray-700 text-gray-400 hover:border-gray-600' : 'border-gray-300 text-gray-500 hover:border-gray-400'
                }`}
              >
                <FiRepeat size={20} />
                Transfer.
              </button>
            </div>
          </div>

          {/* Product Search Section */}
          <div className={`p-4 rounded-xl border-2 border-dashed ${isDark ? 'border-gray-600 bg-dark-300/50' : 'border-gray-300 bg-gray-50/50'}`}>
            <label className={`block text-sm font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
              <FiPackage className="inline mr-2" />
              Agregar Productos al Movimiento
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={productSearch}
                  onChange={(e) => { setProductSearch(e.target.value); setShowProductList(true) }}
                  onFocus={() => setShowProductList(true)}
                  placeholder="Buscar por nombre, codigo, marca o codigo de barras..."
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${inputClass}`}
                />
                
                {/* Product Dropdown */}
                <AnimatePresence>
                  {showProductList && productSearch && (
                    <motion.div
                      ref={productListRef}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className={`absolute z-50 w-full mt-2 rounded-xl border shadow-xl overflow-hidden max-h-60 overflow-y-auto ${
                        isDark ? 'bg-dark-300 border-gray-700' : 'bg-white border-gray-200'
                      }`}
                    >
                      {filteredProducts.length === 0 ? (
                        <div className={`p-4 text-center ${textSecondary}`}>
                          No se encontraron productos
                        </div>
                      ) : (
                        filteredProducts.slice(0, 10).map(product => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => addProductToMovement(product)}
                            className={`w-full p-3 text-left flex items-center justify-between transition-colors ${
                              isDark ? 'hover:bg-dark-400' : 'hover:bg-gray-50'
                            } ${selectedProducts.find(p => p.id === product.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={!!selectedProducts.find(p => p.id === product.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-dark-400' : 'bg-gray-200'}`}>
                                <FiPackage className={textSecondary} size={16} />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className={`font-medium ${textPrimary}`}>{product.name}</p>
                                  {product.hasSizes && (
                                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                                      👕 Tallas
                                    </span>
                                  )}
                                </div>
                                <p className={`text-sm ${textSecondary}`}>
                                  {product.code} {product.brand && ('| ' + product.brand)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`text-sm font-medium ${
                                product.stock === 0 ? 'text-red-400' : 
                                product.stock <= 10 ? 'text-amber-400' : 'text-emerald-400'
                              }`}>
                                Stock: {product.stock}
                              </span>
                              {!selectedProducts.find(p => p.id === product.id) && (
                                <span className="px-2 py-1 rounded-lg bg-primary-500/20 text-primary-400 text-xs font-medium">
                                  + Agregar
                                </span>
                              )}
                              {selectedProducts.find(p => p.id === product.id) && (
                                <span className="px-2 py-1 rounded-lg bg-gray-500/20 text-gray-400 text-xs font-medium">
                                  Agregado
                                </span>
                              )}
                            </div>
                          </button>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="px-4 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <HiOutlineQrcode size={20} />
                Escanear
              </button>
            </div>
            <p className={`text-xs mt-2 ${textSecondary}`}>
              Busca productos y haz clic en "+ Agregar" para incluirlos en el movimiento
            </p>
          </div>

          {/* Selected Products List - Always Visible */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className={`text-sm font-semibold flex items-center gap-2 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                <FiLayers className="text-purple-400" />
                Lista de Productos a Procesar
                {selectedProducts.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-xs font-bold">
                    {selectedProducts.length}
                  </span>
                )}
              </label>
              {selectedProducts.length > 1 && (
                <span className="px-3 py-1 rounded-lg bg-purple-500/20 text-purple-400 text-xs font-medium flex items-center gap-1">
                  <FiLayers size={12} />
                  Movimiento Masivo
                </span>
              )}
            </div>
            
            <div className={`rounded-xl border-2 overflow-hidden ${
              selectedProducts.length > 0 
                ? (isDark ? 'border-purple-500/30' : 'border-purple-300') 
                : (isDark ? 'border-gray-700' : 'border-gray-200')
            }`}>
              {selectedProducts.length === 0 ? (
                <div className={`p-8 text-center ${isDark ? 'bg-dark-300' : 'bg-gray-50'}`}>
                  <FiPackage className={`mx-auto mb-3 ${textSecondary}`} size={40} />
                  <p className={`font-medium ${textSecondary}`}>No hay productos agregados</p>
                  <p className={`text-sm ${textSecondary} mt-1`}>Busca y agrega productos para crear el movimiento</p>
                </div>
              ) : (
                <>
                  {/* Products Header */}
                  <div className={`grid grid-cols-12 gap-2 p-3 text-xs font-semibold ${isDark ? 'bg-dark-400 text-gray-400' : 'bg-gray-100 text-gray-600'}`}>
                    <div className="col-span-5">Producto</div>
                    <div className="col-span-2 text-center">Stock</div>
                    <div className="col-span-3 text-center">Cantidad</div>
                    <div className="col-span-2 text-center">Acción</div>
                  </div>
                  
                  {/* Products List */}
                  {selectedProducts.map((product, index) => (
                    <motion.div 
                      key={product.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className={`p-3 ${
                        index !== 0 ? (isDark ? 'border-t border-gray-700' : 'border-t border-gray-200') : ''
                      } ${isDark ? 'bg-dark-300 hover:bg-dark-400/50' : 'bg-white hover:bg-gray-50'} transition-colors`}
                    >
                      {/* Producto sin tallas */}
                      {!product.hasSizes ? (
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-5">
                            <p className={`font-medium text-sm ${textPrimary}`}>{product.name}</p>
                            <p className={`text-xs ${textSecondary}`}>{product.code}</p>
                          </div>
                          <div className="col-span-2 text-center">
                            <span className={`text-sm font-medium ${
                              product.stock === 0 ? 'text-red-400' : 
                              product.stock <= 10 ? 'text-amber-400' : 'text-emerald-400'
                            }`}>
                              {product.stock}
                            </span>
                          </div>
                          <div className="col-span-3 flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateProductQuantity(product.id, product.quantity - 1)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center ${isDark ? 'bg-dark-400 hover:bg-dark-500' : 'bg-gray-200 hover:bg-gray-300'} transition-colors`}
                              disabled={product.quantity <= 1}
                            >
                              -
                            </button>
                            <input
                              type="number"
                              value={product.quantity}
                              onChange={(e) => updateProductQuantity(product.id, parseInt(e.target.value) || 1)}
                              min="1"
                              max={movementType !== 'entrada' ? product.stock : undefined}
                              className={`w-14 px-2 py-1 rounded-lg border text-center text-sm ${inputClass}`}
                            />
                            <button
                              type="button"
                              onClick={() => updateProductQuantity(product.id, product.quantity + 1)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center ${isDark ? 'bg-dark-400 hover:bg-dark-500' : 'bg-gray-200 hover:bg-gray-300'} transition-colors`}
                              disabled={movementType !== 'entrada' && product.quantity >= product.stock}
                            >
                              +
                            </button>
                          </div>
                          <div className="col-span-2 flex justify-center">
                            <button
                              type="button"
                              onClick={() => removeProductFromMovement(product.id)}
                              className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                              title="Eliminar producto"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Producto CON tallas */
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <p className={`font-medium text-sm ${textPrimary}`}>{product.name}</p>
                              <p className={`text-xs ${textSecondary}`}>{product.code}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`px-2 py-1 rounded-lg text-xs font-medium ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                                👕 {product.sizes.length} tallas
                              </span>
                              <span className={`text-sm font-bold ${product.quantity > 0 ? 'text-purple-400' : textSecondary}`}>
                                Total: {product.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeProductFromMovement(product.id)}
                                className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                                title="Eliminar producto"
                              >
                                <FiTrash2 size={16} />
                              </button>
                            </div>
                          </div>
                          
                          {/* Grid de tallas */}
                          <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 p-3 rounded-xl ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                            {product.sizes.map(sizeInfo => {
                              const currentQty = product.sizeQuantities?.[sizeInfo.size] || 0
                              return (
                                <div 
                                  key={sizeInfo.size}
                                  className={`p-2 rounded-lg text-center border transition-all ${
                                    currentQty > 0
                                      ? 'border-purple-500 bg-purple-500/10'
                                      : isDark ? 'border-gray-600 bg-dark-300' : 'border-gray-300 bg-white'
                                  }`}
                                >
                                  <p className={`font-bold text-sm ${textPrimary}`}>{sizeInfo.size}</p>
                                  <p className={`text-xs mb-1 ${
                                    sizeInfo.stock === 0 ? 'text-red-400' : 
                                    sizeInfo.stock <= 5 ? 'text-amber-400' : textSecondary
                                  }`}>
                                    Stock: {sizeInfo.stock}
                                  </p>
                                  <input
                                    type="number"
                                    value={currentQty}
                                    onChange={(e) => updateSizeQuantity(product.id, sizeInfo.size, parseInt(e.target.value) || 0)}
                                    min="0"
                                    max={movementType !== 'entrada' ? sizeInfo.stock : undefined}
                                    className={`w-full px-1 py-1 rounded text-center text-sm border ${
                                      currentQty > 0 
                                        ? 'border-purple-500 bg-purple-500/10 text-purple-400 font-bold'
                                        : isDark 
                                          ? 'border-gray-600 bg-dark-500 text-gray-300' 
                                          : 'border-gray-300 bg-gray-50 text-gray-700'
                                    } focus:ring-2 focus:ring-purple-500/30 outline-none`}
                                  />
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                  
                  {/* Total Summary */}
                  <div className={`flex items-center justify-between p-4 ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                    <div className="flex items-center gap-4">
                      <span className={`font-semibold ${textPrimary}`}>
                        {selectedProducts.length} producto{selectedProducts.length !== 1 ? 's' : ''}
                      </span>
                      {selectedProducts.length > 1 && (
                        <span className="text-purple-400 text-sm flex items-center gap-1">
                          <FiLayers size={14} />
                          Se registrará como movimiento masivo
                        </span>
                      )}
                    </div>
                    <div className={`text-lg font-bold ${
                      movementType === 'entrada' ? 'text-emerald-400' : 
                      movementType === 'salida' ? 'text-red-400' : 'text-blue-400'
                    }`}>
                      {movementType === 'entrada' ? '+' : movementType === 'salida' ? '-' : ''}
                      {selectedProducts.reduce((sum, p) => sum + p.quantity, 0)} unidades
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Warehouse */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {movementType === 'transferencia' ? 'Almacen Origen *' : 'Almacen *'}
              </label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
                required
              >
                <option value="">Seleccionar almacen</option>
                {warehouses.map(wh => (
                  <option key={wh.id} value={wh.id}>{wh.name}</option>
                ))}
              </select>
            </div>

            {movementType === 'transferencia' && (
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Almacen Destino *
                </label>
                <select
                  value={warehouseToId}
                  onChange={(e) => setWarehouseToId(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
                  required
                >
                  <option value="">Seleccionar almacen destino</option>
                  {warehouses.filter(wh => wh.id !== parseInt(warehouseId)).map(wh => (
                    <option key={wh.id} value={wh.id}>{wh.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Reason */}
          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Motivo
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
            >
              {movementType === 'entrada' ? (
                <>
                  <option value="">Seleccionar motivo</option>
                  <option value="Compra a proveedor">Compra a proveedor</option>
                  <option value="Devolucion de cliente">Devolucion de cliente</option>
                  <option value="Ajuste de inventario">Ajuste de inventario</option>
                  <option value="Produccion">Produccion</option>
                </>
              ) : movementType === 'transferencia' ? (
                <>
                  <option value="">Seleccionar motivo</option>
                  <option value="Redistribucion de inventario">Redistribucion de inventario</option>
                  <option value="Reposicion de almacen">Reposicion de almacen</option>
                  <option value="Consolidacion">Consolidacion</option>
                  <option value="Solicitud de sucursal">Solicitud de sucursal</option>
                </>
              ) : (
                <>
                  <option value="">Seleccionar motivo</option>
                  <option value="Venta">Venta</option>
                  <option value="Devolucion a proveedor">Devolucion a proveedor</option>
                  <option value="Merma">Merma</option>
                  <option value="Ajuste de inventario">Ajuste de inventario</option>
                </>
              )}
            </select>
          </div>

          {/* Reference */}
          <div>
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Referencia / Documento
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Ej: OC-2024-001, FAC-001, TRF-001"
              className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${inputClass}`}
            />
          </div>

          {/* Buttons */}
          <div className={`flex items-center justify-end gap-3 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <button
              type="button"
              onClick={() => { setShowModal(false); resetForm() }}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              disabled={selectedProducts.length === 0}
              className={`${
                movementType === 'entrada' ? 'btn-success' : 
                movementType === 'transferencia' ? 'btn-primary' : 
                'btn-danger'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Registrar {movementType === 'entrada' ? 'Entrada' : movementType === 'transferencia' ? 'Transferencia' : 'Salida'}
              {selectedProducts.length > 1 && ' Masiva'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Movement Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title=""
        size="lg"
      >
        {selectedMovement && (
          <div className="space-y-6">
            {/* Header with Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  selectedMovement.type === 'entrada' ? 'bg-emerald-500/20' : 
                  selectedMovement.type === 'salida' ? 'bg-red-500/20' : 'bg-blue-500/20'
                }`}>
                  {selectedMovement.type === 'entrada' && <FiTrendingUp className="text-emerald-400" size={24} />}
                  {selectedMovement.type === 'salida' && <FiTrendingDown className="text-red-400" size={24} />}
                  {selectedMovement.type === 'transferencia' && <FiRepeat className="text-blue-400" size={24} />}
                </div>
                <div>
                  <h2 className={`text-xl font-bold ${textPrimary}`}>
                    {selectedMovement.type === 'entrada' ? 'Entrada' : selectedMovement.type === 'salida' ? 'Salida' : 'Transferencia'} Masiva
                  </h2>
                  <p className={`text-sm ${textSecondary}`}>{formatDate(selectedMovement.createdAt)}</p>
                </div>
              </div>
              <span className="px-4 py-2 rounded-xl bg-purple-500/20 text-purple-400 font-semibold flex items-center gap-2">
                <FiLayers size={18} />
                {selectedMovement.items?.length || 0} Productos
              </span>
            </div>

            {/* Movement Info Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                <p className={`text-xs uppercase font-semibold ${textSecondary} mb-1`}>Referencia</p>
                <p className="font-bold text-primary-400">{selectedMovement.reference}</p>
              </div>
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                <p className={`text-xs uppercase font-semibold ${textSecondary} mb-1`}>Almacén</p>
                <p className={`font-medium ${textPrimary}`}>{selectedMovement.warehouse}</p>
              </div>
              {selectedMovement.warehouseTo && (
                <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                  <p className={`text-xs uppercase font-semibold ${textSecondary} mb-1`}>Destino</p>
                  <p className={`font-medium ${textPrimary}`}>{selectedMovement.warehouseTo}</p>
                </div>
              )}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                <p className={`text-xs uppercase font-semibold ${textSecondary} mb-1`}>Usuario</p>
                <p className={`font-medium ${textPrimary}`}>{selectedMovement.user}</p>
              </div>
            </div>

            {/* Products Table */}
            <div>
              <h3 className={`font-semibold mb-3 flex items-center gap-2 ${textPrimary}`}>
                <FiPackage className="text-purple-400" />
                Detalle de Productos
              </h3>
              <div className={`rounded-xl border-2 overflow-hidden ${isDark ? 'border-purple-500/30' : 'border-purple-300'}`}>
                <table className="w-full">
                  <thead className={isDark ? 'bg-purple-500/10' : 'bg-purple-50'}>
                    <tr>
                      <th className={`text-left p-3 font-semibold text-sm ${textSecondary}`}>#</th>
                      <th className={`text-left p-3 font-semibold text-sm ${textSecondary}`}>Producto</th>
                      <th className={`text-center p-3 font-semibold text-sm ${textSecondary}`}>Cantidad</th>
                      <th className={`text-center p-3 font-semibold text-sm ${textSecondary}`}>Stock Anterior</th>
                      <th className={`text-center p-3 font-semibold text-sm ${textSecondary}`}>Stock Nuevo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedMovement.items?.map((item, index) => (
                      <motion.tr 
                        key={index} 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className={`border-t ${isDark ? 'border-gray-700 hover:bg-dark-400/50' : 'border-gray-200 hover:bg-gray-50'} transition-colors`}
                      >
                        <td className={`p-3 ${textSecondary} text-sm`}>{index + 1}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-dark-400' : 'bg-gray-200'}`}>
                              <FiPackage className={textSecondary} size={18} />
                            </div>
                            <div>
                              <p className={`font-medium ${textPrimary}`}>{item.productName}</p>
                              <p className={`text-xs ${textSecondary}`}>{item.productCode}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex justify-center">
                            <span className={`px-3 py-1.5 rounded-lg font-bold text-sm ${
                              selectedMovement.type === 'entrada' ? 'bg-emerald-500/20 text-emerald-400' : 
                              selectedMovement.type === 'salida' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'
                            }`}>
                              {selectedMovement.type === 'entrada' ? '+' : '-'}{item.quantity}
                            </span>
                          </div>
                        </td>
                        <td className={`p-3 text-center ${textSecondary}`}>{item.previousStock}</td>
                        <td className={`p-3 text-center font-semibold ${textPrimary}`}>{item.newStock}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Total Summary */}
                <div className={`flex items-center justify-between p-4 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'}`}>
                  <div className="flex items-center gap-2">
                    <FiLayers className="text-purple-400" />
                    <span className={`font-semibold ${textPrimary}`}>
                      Total: {selectedMovement.items?.length || 0} productos procesados
                    </span>
                  </div>
                  <span className={`text-xl font-bold ${
                    selectedMovement.type === 'entrada' ? 'text-emerald-400' : 
                    selectedMovement.type === 'salida' ? 'text-red-400' : 'text-blue-400'
                  }`}>
                    {selectedMovement.type === 'entrada' ? '+' : '-'}{selectedMovement.quantity} unidades
                  </span>
                </div>
              </div>
            </div>

            {/* Reason */}
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
              <p className={`text-xs uppercase font-semibold ${textSecondary} mb-1`}>Motivo del Movimiento</p>
              <p className={`font-medium ${textPrimary}`}>{selectedMovement.reason}</p>
            </div>

            {/* Action Buttons */}
            <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => exportMassiveToExcel(selectedMovement)} 
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors flex items-center gap-2"
                >
                  <FiDownload size={16} />
                  Descargar Excel
                </button>
                <button 
                  onClick={() => exportMassiveToPDF(selectedMovement)} 
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-medium transition-colors flex items-center gap-2"
                >
                  <FiFileText size={16} />
                  Descargar PDF
                </button>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="btn-secondary flex items-center gap-2">
                <FiX size={18} />
                Cerrar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Barcode Scanner Modal */}
      <BarcodeScanner
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={handleBarcodeScan}
      />
    </div>
  )
}
