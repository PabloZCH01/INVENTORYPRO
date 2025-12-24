import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiActivity, FiPackage, FiUser, FiClock, FiFilter } from 'react-icons/fi'
import { LoadingPage } from '../components/UI/LoadingSpinner'

export default function ActivityLog() {
  const [loading, setLoading] = useState(true)
  const [activities, setActivities] = useState([])
  const [filteredActivities, setFilteredActivities] = useState([])
  const [selectedType, setSelectedType] = useState('all')

  // Cargar actividades desde localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      // Obtener movimientos del localStorage
      const savedMovements = localStorage.getItem('movements')
      const movements = savedMovements ? JSON.parse(savedMovements) : []
      
      // Convertir movimientos a formato de actividades
      const movementActivities = movements.map((mov, index) => ({
        id: mov.id || index + 1,
        action: mov.type === 'entrada' ? 'Entrada de stock' : 
                mov.type === 'salida' ? 'Salida de stock' : 
                mov.type === 'transferencia' ? 'Transferencia' : 'Movimiento',
        description: `${mov.quantity} unidades de "${mov.productName || 'Producto'}" - ${mov.reason || 'Sin razón especificada'}`,
        user: mov.user || 'Admin',
        type: mov.type,
        createdAt: mov.date || new Date().toISOString()
      }))
      
      // Ordenar por fecha descendente
      movementActivities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      
      setActivities(movementActivities)
      setFilteredActivities(movementActivities)
      setLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (selectedType === 'all') {
      setFilteredActivities(activities)
    } else {
      setFilteredActivities(activities.filter(a => a.type === selectedType))
    }
  }, [activities, selectedType])

  const getTypeColor = (type) => {
    switch (type) {
      case 'create': return 'bg-emerald-500'
      case 'update': return 'bg-blue-500'
      case 'delete': return 'bg-red-500'
      case 'entrada': return 'bg-purple-500'
      case 'salida': return 'bg-amber-500'
      default: return 'bg-gray-500'
    }
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'entrada':
      case 'salida':
        return FiPackage
      default:
        return FiActivity
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffHours < 1) {
      const diffMins = Math.floor(diffMs / (1000 * 60))
      return `Hace ${diffMins} minutos`
    } else if (diffHours < 24) {
      return `Hace ${diffHours} horas`
    } else if (diffDays < 7) {
      return `Hace ${diffDays} días`
    } else {
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }
  }

  if (loading) return <LoadingPage />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Historial de Actividad</h1>
          <p className="text-gray-400 mt-1">Registro de todas las acciones del sistema</p>
        </div>
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-dark-200 rounded-2xl p-6 border border-gray-800"
      >
        <div className="flex items-center gap-4">
          <FiFilter className="text-gray-400" />
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'all', label: 'Todos' },
              { value: 'create', label: 'Creaciones' },
              { value: 'update', label: 'Actualizaciones' },
              { value: 'delete', label: 'Eliminaciones' },
              { value: 'entrada', label: 'Entradas' },
              { value: 'salida', label: 'Salidas' },
            ].map((filter) => (
              <button
                key={filter.value}
                onClick={() => setSelectedType(filter.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedType === filter.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-dark-300 text-gray-400 hover:text-white'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Activity Timeline */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-dark-200 rounded-2xl p-6 border border-gray-800"
      >
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gray-700"></div>

          {/* Activities */}
          <div className="space-y-6">
            {filteredActivities.map((activity, index) => {
              const Icon = getTypeIcon(activity.type)
              return (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="relative flex gap-4 pl-12"
                >
                  {/* Timeline Dot */}
                  <div className={`absolute left-3 w-4 h-4 rounded-full ${getTypeColor(activity.type)} 
                                  border-4 border-dark-200`}></div>

                  {/* Content */}
                  <div className="flex-1 bg-dark-300 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-medium text-white">{activity.action}</h3>
                        <p className="text-gray-400 text-sm mt-1">{activity.description}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FiClock size={14} />
                        <span>{formatDate(activity.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
                      <FiUser size={14} />
                      <span>{activity.user}</span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {filteredActivities.length === 0 && (
          <div className="text-center py-12">
            <FiActivity className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No hay actividades para mostrar</p>
          </div>
        )}
      </motion.div>
    </div>
  )
}
