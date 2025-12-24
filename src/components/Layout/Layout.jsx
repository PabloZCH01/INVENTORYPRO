import { Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'
import Sidebar from './Sidebar'
import Header from './Header'
import { useTheme } from '../../context/ThemeContext'

export default function Layout() {
  const { sidebarOpen, isDark } = useTheme()

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
      <Sidebar />
      
      {/* Main content - en móvil siempre ocupa todo el ancho, en desktop respeta el sidebar */}
      <main
        style={{ marginLeft: sidebarOpen ? 280 : 80 }}
        className="min-h-screen transition-all duration-200 ease-out max-lg:!ml-0"
      >
        <Header />
        
        <div className="p-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  )
}
