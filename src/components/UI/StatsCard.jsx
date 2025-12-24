import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'

export default function StatsCard({ title, value, icon: Icon, trend, trendValue, color = 'primary', delay = 0 }) {
  const { isDark } = useTheme()
  
  const colors = {
    primary: {
      bg: 'from-primary-600/20 to-primary-500/10',
      icon: 'from-primary-500 to-primary-600',
      text: 'text-primary-400'
    },
    success: {
      bg: 'from-emerald-600/20 to-emerald-500/10',
      icon: 'from-emerald-500 to-emerald-600',
      text: 'text-emerald-400'
    },
    warning: {
      bg: 'from-amber-600/20 to-amber-500/10',
      icon: 'from-amber-500 to-amber-600',
      text: 'text-amber-400'
    },
    danger: {
      bg: 'from-red-600/20 to-red-500/10',
      icon: 'from-red-500 to-red-600',
      text: 'text-red-400'
    },
    info: {
      bg: 'from-blue-600/20 to-blue-500/10',
      icon: 'from-blue-500 to-blue-600',
      text: 'text-blue-400'
    },
    purple: {
      bg: 'from-purple-600/20 to-purple-500/10',
      icon: 'from-purple-500 to-purple-600',
      text: 'text-purple-400'
    }
  }

  const colorScheme = colors[color]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className={`rounded-2xl p-6 border card-hover transition-colors duration-300
                 ${isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200'}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{title}</p>
          <p className={`text-3xl font-bold mt-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>{value}</p>
          
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${
              trend === 'up' ? 'text-emerald-400' : 'text-red-400'
            }`}>
              <span>{trend === 'up' ? '↑' : '↓'}</span>
              <span>{trendValue}</span>
              <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>vs mes anterior</span>
            </div>
          )}
        </div>
        
        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${colorScheme.icon} 
                        flex items-center justify-center shadow-lg`}>
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>
    </motion.div>
  )
}
