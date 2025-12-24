import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  FiPackage, FiTrendingUp, FiTrendingDown, FiDollarSign, 
  FiAlertTriangle, FiArrowUp, FiArrowDown, FiActivity,
  FiShoppingCart, FiBox, FiPlus, FiEye
} from 'react-icons/fi'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
         XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import StatsCard from '../components/UI/StatsCard'
import { LoadingPage } from '../components/UI/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'

// Colores para gráficos
const CATEGORY_COLORS = ['#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4']

export default function Dashboard() {
  const { isDark } = useTheme()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalStock: 0,
    inventoryValue: 0,
    potentialRevenue: 0,
    lowStockCount: 0,
    outOfStockCount: 0
  })
  const [movementData, setMovementData] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [recentActivity, setRecentActivity] = useState([])

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = () => {
    try {
      // Cargar productos
      const savedProducts = localStorage.getItem('products')
      const products = savedProducts ? JSON.parse(savedProducts) : []
      
      // Cargar movimientos
      const savedMovements = localStorage.getItem('movements')
      const movements = savedMovements ? JSON.parse(savedMovements) : []
      
      // Cargar categorías
      const savedCategories = localStorage.getItem('categories')
      const categories = savedCategories ? JSON.parse(savedCategories) : []

      // Calcular estadísticas
      const totalProducts = products.length
      const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0)
      const inventoryValue = products.reduce((sum, p) => sum + ((p.purchasePrice || 0) * (p.stock || 0)), 0)
      const potentialRevenue = products.reduce((sum, p) => sum + ((p.salePrice || 0) * (p.stock || 0)), 0)
      const lowStockCount = products.filter(p => p.stock > 0 && p.stock <= (p.minStock || 10)).length
      const outOfStockCount = products.filter(p => p.stock === 0).length

      setStats({
        totalProducts,
        totalStock,
        inventoryValue,
        potentialRevenue,
        lowStockCount,
        outOfStockCount
      })

      // Preparar datos de movimientos por fecha (últimos 7 días)
      const today = new Date()
      const last7Days = []
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]
        const dayMovements = movements.filter(m => m.createdAt && m.createdAt.startsWith(dateStr))
        
        last7Days.push({
          date: date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
          entradas: dayMovements.filter(m => m.type === 'entrada').reduce((sum, m) => sum + m.quantity, 0),
          salidas: dayMovements.filter(m => m.type === 'salida').reduce((sum, m) => sum + m.quantity, 0)
        })
      }
      setMovementData(last7Days)

      // Preparar datos de categorías
      const categoryCount = {}
      products.forEach(p => {
        const cat = p.category || 'Sin categoría'
        categoryCount[cat] = (categoryCount[cat] || 0) + 1
      })
      
      const categoryChartData = Object.entries(categoryCount).map(([name, count], index) => ({
        name,
        value: count,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
      })).slice(0, 5)
      setCategoryData(categoryChartData)

      // Top productos (por stock)
      const sortedProducts = [...products]
        .sort((a, b) => (b.stock || 0) - (a.stock || 0))
        .slice(0, 5)
        .map(p => ({
          id: p.id,
          name: p.name,
          code: p.code,
          stock: p.stock || 0,
          value: ((p.salePrice || 0) * (p.stock || 0)),
          trend: p.stock > (p.minStock || 10) ? 'up' : 'down'
        }))
      setTopProducts(sortedProducts)

      // Productos con stock bajo
      const lowStock = products
        .filter(p => p.stock <= (p.minStock || 10))
        .sort((a, b) => (a.stock || 0) - (b.stock || 0))
        .slice(0, 5)
        .map(p => ({
          id: p.id,
          name: p.name,
          stock: p.stock || 0,
          minStock: p.minStock || 10
        }))
      setLowStockProducts(lowStock)

      // Actividad reciente (últimos movimientos)
      const recentMovements = movements
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
        .map(m => {
          const timeDiff = Date.now() - new Date(m.createdAt).getTime()
          const minutes = Math.floor(timeDiff / 60000)
          const hours = Math.floor(timeDiff / 3600000)
          const days = Math.floor(timeDiff / 86400000)
          
          let timeStr = ''
          if (days > 0) timeStr = `${days}d`
          else if (hours > 0) timeStr = `${hours}h`
          else if (minutes > 0) timeStr = `${minutes}m`
          else timeStr = 'Ahora'

          return {
            id: m.id,
            action: m.type === 'entrada' ? 'Entrada de stock' : 
                    m.type === 'salida' ? 'Salida de stock' : 'Transferencia',
            product: m.product,
            quantity: m.quantity,
            time: timeStr,
            type: m.type
          }
        })
      setRecentActivity(recentMovements)

      setLoading(false)
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      setLoading(false)
    }
  }

  if (loading) return <LoadingPage />

  // Theme classes
  const cardBg = isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200'
  const textPrimary = isDark ? 'text-white' : 'text-gray-800'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const textMuted = isDark ? 'text-gray-500' : 'text-gray-400'

  // Calcular totales de gráficos
  const totalEntradas = movementData.reduce((sum, d) => sum + d.entradas, 0)
  const totalSalidas = movementData.reduce((sum, d) => sum + d.salidas, 0)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${textPrimary}`}>Dashboard</h1>
          <p className={`mt-1 ${textSecondary}`}>Resumen general del inventario en tiempo real</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={loadDashboardData} className="btn-secondary">
            <FiActivity className="mr-2" />
            Actualizar
          </button>
          <Link to="/products/new" className="btn-primary">
            <FiPlus className="mr-2" />
            Nuevo Producto
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Productos"
          value={stats.totalProducts.toLocaleString()}
          icon={FiPackage}
          color="primary"
          delay={0}
        />
        <StatsCard
          title="Stock Total"
          value={stats.totalStock.toLocaleString()}
          subtitle="unidades"
          icon={FiBox}
          color="success"
          delay={0.1}
        />
        <StatsCard
          title="Valor Inventario"
          value={`$${stats.inventoryValue.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
          subtitle={`Venta: $${stats.potentialRevenue.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
          icon={FiDollarSign}
          color="purple"
          delay={0.2}
        />
        <StatsCard
          title="Alertas Stock"
          value={stats.lowStockCount + stats.outOfStockCount}
          subtitle={`${stats.outOfStockCount} agotados`}
          icon={FiAlertTriangle}
          color="warning"
          delay={0.3}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Movement Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`lg:col-span-2 rounded-2xl p-6 border ${cardBg}`}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className={`text-lg font-semibold ${textPrimary}`}>Movimientos (Últimos 7 días)</h3>
              <p className={`text-sm ${textSecondary}`}>
                Entradas: <span className="text-emerald-400 font-medium">+{totalEntradas}</span> | 
                Salidas: <span className="text-red-400 font-medium">-{totalSalidas}</span>
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <span className={textSecondary}>Entradas</span>
              </span>
              <span className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <span className={textSecondary}>Salidas</span>
              </span>
            </div>
          </div>
          {movementData.length > 0 && (totalEntradas > 0 || totalSalidas > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={movementData}>
                <defs>
                  <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorSalidas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
                <XAxis dataKey="date" stroke={isDark ? '#9ca3af' : '#6b7280'} />
                <YAxis stroke={isDark ? '#9ca3af' : '#6b7280'} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: isDark ? '#1e293b' : '#ffffff', 
                    border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
                    borderRadius: '12px',
                    color: isDark ? '#fff' : '#1f2937'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="entradas" 
                  stroke="#10b981" 
                  fillOpacity={1} 
                  fill="url(#colorEntradas)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="salidas" 
                  stroke="#ef4444" 
                  fillOpacity={1} 
                  fill="url(#colorSalidas)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex flex-col items-center justify-center">
              <FiActivity className={`text-4xl mb-3 ${textMuted}`} />
              <p className={textSecondary}>No hay movimientos registrados</p>
              <Link to="/movements" className="mt-3 text-primary-400 hover:text-primary-300 text-sm">
                Registrar primer movimiento →
              </Link>
            </div>
          )}
        </motion.div>

        {/* Category Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className={`rounded-2xl p-6 border ${cardBg}`}
        >
          <h3 className={`text-lg font-semibold mb-6 ${textPrimary}`}>Distribución por Categoría</h3>
          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: isDark ? '#1e293b' : '#ffffff', 
                      border: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`,
                      borderRadius: '12px',
                      color: isDark ? '#fff' : '#1f2937'
                    }}
                    formatter={(value) => [`${value} productos`, 'Cantidad']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {categoryData.map((category) => (
                  <div key={category.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }}></div>
                      <span className={textSecondary}>{category.name}</span>
                    </span>
                    <span className={`font-medium ${textPrimary}`}>{category.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[280px] flex flex-col items-center justify-center">
              <FiPackage className={`text-4xl mb-3 ${textMuted}`} />
              <p className={textSecondary}>Sin productos registrados</p>
              <Link to="/products/new" className="mt-3 text-primary-400 hover:text-primary-300 text-sm">
                Agregar primer producto →
              </Link>
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Products */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`lg:col-span-2 rounded-2xl border overflow-hidden ${cardBg}`}
        >
          <div className={`p-6 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between`}>
            <h3 className={`text-lg font-semibold ${textPrimary}`}>Productos con Mayor Stock</h3>
            <Link to="/products" className={`text-sm ${textSecondary} hover:text-primary-400 flex items-center gap-1`}>
              Ver todos <FiEye size={14} />
            </Link>
          </div>
          {topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={isDark ? 'bg-dark-300' : 'bg-gray-50'}>
                  <tr>
                    <th className={`text-left p-4 ${textSecondary}`}>Producto</th>
                    <th className={`text-left p-4 ${textSecondary}`}>Código</th>
                    <th className={`text-center p-4 ${textSecondary}`}>Stock</th>
                    <th className={`text-center p-4 ${textSecondary}`}>Valor</th>
                    <th className={`text-center p-4 ${textSecondary}`}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((product) => (
                    <tr key={product.id} className={`border-t ${isDark ? 'border-gray-700/50 hover:bg-dark-300/50' : 'border-gray-100 hover:bg-gray-50'}`}>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
                            <FiPackage className="text-primary-400" />
                          </div>
                          <span className={`font-medium ${textPrimary}`}>{product.name}</span>
                        </div>
                      </td>
                      <td className={`p-4 ${textSecondary}`}>{product.code}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          product.stock === 0 ? 'bg-red-500/20 text-red-400' :
                          product.stock < 20 ? 'bg-amber-500/20 text-amber-400' : 
                          'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {product.stock}
                        </span>
                      </td>
                      <td className={`p-4 text-center font-medium ${textPrimary}`}>
                        ${product.value.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-center">
                        {product.trend === 'up' ? (
                          <span className="flex items-center justify-center gap-1 text-emerald-400">
                            <FiArrowUp /> OK
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-1 text-amber-400">
                            <FiArrowDown /> Bajo
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center">
              <FiPackage className={`mx-auto mb-4 ${textSecondary}`} size={48} />
              <p className={textSecondary}>No hay productos registrados</p>
              <Link to="/products/new" className="btn-primary mt-4 inline-flex">
                <FiPlus className="mr-2" /> Agregar Producto
              </Link>
            </div>
          )}
        </motion.div>

        {/* Recent Activity & Low Stock */}
        <div className="space-y-6">
          {/* Low Stock Alert */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className={`rounded-2xl border p-6 ${cardBg}`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold ${textPrimary}`}>Stock Bajo</h3>
              {lowStockProducts.length > 0 && (
                <span className="px-2 py-1 rounded text-xs font-medium bg-red-500/20 text-red-400">
                  {lowStockProducts.length} alertas
                </span>
              )}
            </div>
            {lowStockProducts.length > 0 ? (
              <div className="space-y-3">
                {lowStockProducts.map((product) => (
                  <Link 
                    key={product.id} 
                    to={`/products/edit/${product.id}`}
                    className={`flex items-center justify-between p-3 rounded-xl transition-colors ${isDark ? 'bg-dark-300 hover:bg-dark-400' : 'bg-gray-100 hover:bg-gray-200'}`}
                  >
                    <div>
                      <p className={`font-medium text-sm ${textPrimary}`}>{product.name}</p>
                      <p className={`text-xs ${textMuted}`}>Mín: {product.minStock}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      product.stock === 0 ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {product.stock}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <FiBox className={`mx-auto mb-2 ${textMuted}`} size={32} />
                <p className={`text-sm ${textSecondary}`}>Todo el stock está OK</p>
              </div>
            )}
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className={`rounded-2xl border p-6 ${cardBg}`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold ${textPrimary}`}>Actividad Reciente</h3>
              <Link to="/movements" className={`text-xs ${textSecondary} hover:text-primary-400`}>
                Ver todo
              </Link>
            </div>
            {recentActivity.length > 0 ? (
              <div className="space-y-3">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      activity.type === 'entrada' ? 'bg-emerald-500' :
                      activity.type === 'salida' ? 'bg-red-500' : 'bg-blue-500'
                    }`}></div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${textPrimary}`}>{activity.product}</p>
                      <p className={`text-xs ${textMuted}`}>
                        {activity.action} ({activity.type === 'entrada' ? '+' : '-'}{activity.quantity})
                      </p>
                    </div>
                    <span className={`text-xs ${textMuted}`}>{activity.time}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <FiActivity className={`mx-auto mb-2 ${textMuted}`} size={32} />
                <p className={`text-sm ${textSecondary}`}>Sin actividad reciente</p>
                <Link to="/movements" className="text-primary-400 text-xs hover:text-primary-300 mt-2 inline-block">
                  Registrar movimiento →
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
