import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiFileText, FiDownload, FiPrinter, FiMail, FiCalendar,
  FiPackage, FiDollarSign, FiTrendingUp, FiAlertTriangle, FiMapPin
} from 'react-icons/fi'
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts'
import toast from 'react-hot-toast'
import { useTheme } from '../context/ThemeContext'

const reportTypes = [
  { 
    id: 'inventory', 
    name: 'Inventario Actual', 
    description: 'Reporte completo del stock actual',
    icon: FiPackage,
    color: 'primary'
  },
  { 
    id: 'movements', 
    name: 'Movimientos', 
    description: 'Historial de entradas y salidas',
    icon: FiTrendingUp,
    color: 'success'
  },
  { 
    id: 'valuation', 
    name: 'Valorización', 
    description: 'Valor total del inventario',
    icon: FiDollarSign,
    color: 'purple'
  },
  { 
    id: 'low-stock', 
    name: 'Stock Bajo', 
    description: 'Productos con stock crítico',
    icon: FiAlertTriangle,
    color: 'warning'
  },
  { 
    id: 'warehouse', 
    name: 'Por Almacén', 
    description: 'Distribución por almacén',
    icon: FiMapPin,
    color: 'blue'
  },
]

const COLORS = ['#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#f43f5e']
const WAREHOUSE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']

export default function Reports() {
  const { isDark } = useTheme()
  const [selectedReport, setSelectedReport] = useState('inventory')
  const [selectedWarehouse, setSelectedWarehouse] = useState('all')
  const [warehouses, setWarehouses] = useState([{ id: 'all', name: 'Todos los almacenes' }])
  const [products, setProducts] = useState([])
  const [movements, setMovements] = useState([])
  const [categories, setCategories] = useState([])
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  })

  // Cargar datos desde localStorage
  useEffect(() => {
    const savedWarehouses = localStorage.getItem('warehouses')
    if (savedWarehouses) {
      setWarehouses([
        { id: 'all', name: 'Todos los almacenes' },
        ...JSON.parse(savedWarehouses)
      ])
    }
    
    const savedProducts = localStorage.getItem('products')
    if (savedProducts) {
      setProducts(JSON.parse(savedProducts))
    }
    
    const savedMovements = localStorage.getItem('movements')
    if (savedMovements) {
      setMovements(JSON.parse(savedMovements))
    }
    
    const savedCategories = localStorage.getItem('categories')
    if (savedCategories) {
      setCategories(JSON.parse(savedCategories))
    }
  }, [])

  // Calcular distribución por categoría desde datos reales
  const categoryDistributionData = categories.map(cat => {
    const catProducts = products.filter(p => p.category === cat.name)
    const totalValue = catProducts.reduce((sum, p) => sum + (p.salePrice * p.stock), 0)
    return {
      name: cat.name,
      value: catProducts.length,
      amount: totalValue
    }
  }).filter(c => c.value > 0)

  // Calcular distribución por almacén desde datos reales
  const warehouseDistributionData = warehouses.slice(1).map(wh => {
    const whProducts = products.filter(p => p.warehouse === wh.name)
    const totalStock = whProducts.reduce((sum, p) => sum + (p.stock || 0), 0)
    const totalValue = whProducts.reduce((sum, p) => sum + (p.salePrice * p.stock), 0)
    return {
      name: wh.name,
      products: whProducts.length,
      stock: totalStock,
      value: totalValue
    }
  }).filter(w => w.products > 0)

  // Calcular datos mensuales desde movimientos reales
  const monthlyData = (() => {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
    const monthData = {}
    
    months.forEach(month => {
      monthData[month] = { month, entradas: 0, salidas: 0, valor: 0 }
    })
    
    movements.forEach(mov => {
      if (mov.date) {
        const date = new Date(mov.date)
        const monthName = months[date.getMonth()]
        if (monthData[monthName]) {
          if (mov.type === 'entrada') {
            monthData[monthName].entradas += mov.quantity || 0
            monthData[monthName].valor += (mov.quantity || 0) * (mov.unitPrice || 0)
          } else if (mov.type === 'salida') {
            monthData[monthName].salidas += mov.quantity || 0
          }
        }
      }
    })
    
    // Retornar solo los últimos 6 meses con datos o vacío si no hay movimientos
    const result = Object.values(monthData).filter(m => m.entradas > 0 || m.salidas > 0)
    return result.length > 0 ? result.slice(-6) : months.slice(0, 6).map(m => ({ month: m, entradas: 0, salidas: 0, valor: 0 }))
  })()

  const handleExport = (format) => {
    toast.success(`Exportando reporte en formato ${format.toUpperCase()}...`)
  }

  const handlePrint = () => {
    window.print()
    toast.success('Preparando impresión...')
  }

  const handleEmail = () => {
    toast.success('Enviando reporte por email...')
  }

  const getColorClass = (color) => {
    const colors = {
      primary: 'from-primary-500 to-primary-600',
      success: 'from-emerald-500 to-emerald-600',
      purple: 'from-purple-500 to-purple-600',
      warning: 'from-amber-500 to-amber-600',
      blue: 'from-blue-500 to-blue-600'
    }
    return colors[color] || colors.primary
  }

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
  const tooltipStyle = {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
    borderRadius: '12px',
    color: isDark ? '#ffffff' : '#1f2937'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${textPrimary}`}>Reportes</h1>
          <p className={`${textSecondary} mt-1`}>Genera reportes detallados de tu inventario</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => handleExport('pdf')} className="btn-danger flex items-center">
            <FiDownload className="mr-2" />
            PDF
          </button>
          <button onClick={() => handleExport('excel')} className="btn-success flex items-center">
            <FiDownload className="mr-2" />
            Excel
          </button>
        </div>
      </div>

      {/* Report Type Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {reportTypes.map((report, index) => {
          const Icon = report.icon
          return (
            <motion.button
              key={report.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => setSelectedReport(report.id)}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                selectedReport === report.id
                  ? 'border-primary-500 bg-primary-500/10'
                  : isDark 
                    ? 'border-gray-700 bg-dark-200 hover:border-gray-600' 
                    : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getColorClass(report.color)} 
                              flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <h3 className={`font-semibold ${textPrimary}`}>{report.name}</h3>
              <p className={`${textSecondary} text-sm mt-1`}>{report.description}</p>
            </motion.button>
          )
        })}
      </div>

      {/* Date Range & Warehouse Filter */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl p-6 border ${cardBg}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <FiMapPin className={textSecondary} />
              <select
                value={selectedWarehouse}
                onChange={(e) => setSelectedWarehouse(e.target.value)}
                className={`px-4 py-2 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${selectClass}`}
              >
                {warehouses.map(wh => (
                  <option key={wh.id} value={wh.id}>{wh.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <FiCalendar className={textSecondary} />
              <span className={textSecondary}>Desde:</span>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className={`px-3 py-2 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${inputClass}`}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className={textSecondary}>Hasta:</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className={`px-3 py-2 rounded-xl border focus:ring-2 focus:ring-primary-500/20 transition-all ${inputClass}`}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={handlePrint} className="btn-secondary flex items-center">
              <FiPrinter className="mr-2" />
              Imprimir
            </button>
            <button onClick={handleEmail} className="btn-secondary flex items-center">
              <FiMail className="mr-2" />
              Enviar
            </button>
          </div>
        </div>
      </motion.div>

      {/* Report Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`lg:col-span-2 rounded-2xl p-6 border ${cardBg}`}
        >
          <h3 className={`text-lg font-semibold ${textPrimary} mb-6`}>Movimientos Mensuales</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
              <XAxis dataKey="month" stroke={isDark ? '#9ca3af' : '#6b7280'} />
              <YAxis stroke={isDark ? '#9ca3af' : '#6b7280'} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="entradas" name="Entradas" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="salidas" name="Salidas" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Category Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`rounded-2xl p-6 border ${cardBg}`}
        >
          <h3 className={`text-lg font-semibold ${textPrimary} mb-6`}>Por Categoría</h3>
          {categoryDistributionData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={tooltipStyle}
                    formatter={(value, name, props) => [`${value} productos`, props.payload.name]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {categoryDistributionData.map((category, index) => (
                  <div key={category.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span className={textSecondary}>{category.name}</span>
                    </span>
                    <span className={`${textPrimary} font-medium`}>${category.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <p className={textSecondary}>No hay datos de categorías disponibles</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Warehouse Distribution */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className={`rounded-2xl p-6 border ${cardBg}`}
      >
        <h3 className={`text-lg font-semibold ${textPrimary} mb-6`}>Distribución por Almacén</h3>
        {warehouseDistributionData.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {warehouseDistributionData.map((wh, index) => (
                <div 
                  key={wh.name} 
                  className={`p-4 rounded-xl border ${isDark ? 'border-gray-700 bg-dark-300/50' : 'border-gray-200 bg-gray-50'}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: WAREHOUSE_COLORS[index % WAREHOUSE_COLORS.length] }}
                    ></div>
                    <span className={`font-medium ${textPrimary}`}>{wh.name}</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className={textSecondary}>Productos:</span>
                      <span className={textPrimary}>{wh.products}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={textSecondary}>Stock Total:</span>
                      <span className={textPrimary}>{wh.stock.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={textSecondary}>Valor:</span>
                      <span className="text-emerald-500 font-medium">${wh.value.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={warehouseDistributionData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
                <XAxis type="number" stroke={isDark ? '#9ca3af' : '#6b7280'} tickFormatter={(value) => `$${(value/1000)}k`} />
                <YAxis type="category" dataKey="name" stroke={isDark ? '#9ca3af' : '#6b7280'} width={120} />
                <Tooltip 
                  contentStyle={tooltipStyle}
                  formatter={(value) => [`$${value.toLocaleString()}`, 'Valor']}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]}>
                  {warehouseDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={WAREHOUSE_COLORS[index % WAREHOUSE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        ) : (
          <div className="text-center py-8">
            <p className={textSecondary}>No hay datos de almacenes disponibles</p>
          </div>
        )}
      </motion.div>

      {/* Value Trend */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className={`rounded-2xl p-6 border ${cardBg}`}
      >
        <h3 className={`text-lg font-semibold ${textPrimary} mb-6`}>Evolución del Valor del Inventario</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={monthlyData}>
            <defs>
              <linearGradient id="colorValor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
            <XAxis dataKey="month" stroke={isDark ? '#9ca3af' : '#6b7280'} />
            <YAxis stroke={isDark ? '#9ca3af' : '#6b7280'} tickFormatter={(value) => `$${(value/1000)}k`} />
            <Tooltip 
              contentStyle={tooltipStyle}
              formatter={(value) => [`$${value.toLocaleString()}`, 'Valor']}
            />
            <Line 
              type="monotone" 
              dataKey="valor" 
              stroke="#6366f1" 
              strokeWidth={3}
              dot={{ fill: '#6366f1', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {[
          { label: 'Total Productos', value: '156', change: '+12', positive: true },
          { label: 'Valor Total', value: '$168,000', change: '+8.5%', positive: true },
          { label: 'Entradas (Mes)', value: '620', change: '+15%', positive: true },
          { label: 'Salidas (Mes)', value: '550', change: '+10%', positive: false },
          { label: 'Almacenes', value: '4', change: 'Activos', positive: true },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.1 }}
            className={`rounded-2xl p-6 border ${cardBg}`}
          >
            <p className={`${textSecondary} text-sm`}>{stat.label}</p>
            <p className={`text-2xl font-bold ${textPrimary} mt-1`}>{stat.value}</p>
            <p className={`text-sm mt-2 ${stat.positive ? 'text-emerald-400' : 'text-red-400'}`}>
              {stat.change} {stat.label !== 'Almacenes' && 'vs mes anterior'}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
