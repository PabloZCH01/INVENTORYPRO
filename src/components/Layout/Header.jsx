import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { FiSearch, FiBell, FiMoon, FiSun, FiMenu, FiX, FiPackage, FiArrowRight } from 'react-icons/fi'
import { HiOutlineQrcode } from 'react-icons/hi'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import BarcodeScanner from '../UI/BarcodeScanner'

export default function Header() {
  const { isDark, toggleTheme, toggleSidebar, sidebarOpen } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [showNotifications, setShowNotifications] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showScanner, setShowScanner] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const searchRef = useRef(null)

  const notifications = [
    { id: 1, title: 'Stock bajo', message: 'El producto "Laptop HP" tiene stock bajo', type: 'warning', time: '5 min' },
    { id: 2, title: 'Nueva entrada', message: 'Se registró una entrada de 50 unidades', type: 'success', time: '15 min' },
    { id: 3, title: 'Alerta', message: 'El producto "Mouse Logitech" está agotado', type: 'error', time: '1 hora' },
  ]

  // Buscar productos en localStorage
  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      const savedProducts = localStorage.getItem('products')
      if (savedProducts) {
        const products = JSON.parse(savedProducts)
        const query = searchQuery.toLowerCase()
        const results = products.filter(p => 
          (p.name && p.name.toLowerCase().includes(query)) ||
          (p.code && p.code.toLowerCase().includes(query)) ||
          (p.barcode && p.barcode.includes(query)) ||
          (p.category && p.category.toLowerCase().includes(query))
        ).slice(0, 5) // Máximo 5 resultados
        setSearchResults(results)
        setShowSearchResults(true)
      }
    } else {
      setSearchResults([])
      setShowSearchResults(false)
    }
  }, [searchQuery])

  // Cerrar resultados al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Limpiar búsqueda al cambiar de ruta
  useEffect(() => {
    setSearchQuery('')
    setShowSearchResults(false)
  }, [location.pathname])

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`)
      setShowSearchResults(false)
    }
  }

  const handleProductClick = (productId) => {
    navigate(`/products/edit/${productId}`)
    setSearchQuery('')
    setShowSearchResults(false)
  }

  return (
    <header className={`sticky top-0 z-30 backdrop-blur-xl border-b transition-colors duration-300
                       ${isDark ? 'bg-dark-400/80 border-gray-800' : 'bg-white/80 border-gray-200'}`}>
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left Side */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button - Solo visible en móvil cuando sidebar está cerrado */}
          <button
            onClick={toggleSidebar}
            className={`lg:hidden p-2 rounded-lg transition-colors
                       ${isDark ? 'hover:bg-dark-200 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-800'}`}
          >
            <FiMenu size={24} />
          </button>
          
          {/* Search Bar */}
          <div ref={searchRef} className="relative hidden md:flex items-center gap-2">
            <div className="relative">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input
                type="text"
                placeholder="Buscar productos, categorías..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim().length >= 2 && setShowSearchResults(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch()
                  }
                  if (e.key === 'Escape') {
                    setShowSearchResults(false)
                  }
                }}
                className={`w-72 rounded-xl pl-11 pr-10 py-2.5 focus:outline-none focus:border-primary-500 
                           focus:ring-2 focus:ring-primary-500/20 transition-all
                           ${isDark 
                             ? 'bg-dark-200 border-gray-700 text-white placeholder-gray-500' 
                             : 'bg-gray-100 border-gray-200 text-gray-800 placeholder-gray-400'} border`}
              />
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(''); setShowSearchResults(false); }}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full transition-colors
                             ${isDark ? 'text-gray-500 hover:text-gray-300 hover:bg-dark-300' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-200'}`}
                >
                  <FiX size={14} />
                </button>
              )}
              
              {/* Search Results Dropdown */}
              <AnimatePresence>
                {showSearchResults && searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`absolute top-full left-0 right-0 mt-2 rounded-xl border shadow-xl overflow-hidden z-50
                               ${isDark ? 'bg-dark-300 border-gray-700' : 'bg-white border-gray-200'}`}
                  >
                    <div className={`px-3 py-2 text-xs font-medium ${isDark ? 'text-gray-500 bg-dark-400' : 'text-gray-400 bg-gray-50'}`}>
                      Resultados rápidos
                    </div>
                    {searchResults.map((product) => (
                      <button
                        key={product.id}
                        onClick={() => handleProductClick(product.id)}
                        className={`w-full px-3 py-2.5 flex items-center gap-3 text-left transition-colors
                                   ${isDark ? 'hover:bg-dark-200' : 'hover:bg-gray-50'}`}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
                                        ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}>
                          {product.image ? (
                            <img src={product.image} alt="" className="w-full h-full object-cover rounded-lg" />
                          ) : (
                            <FiPackage className={isDark ? 'text-gray-500' : 'text-gray-400'} size={18} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-800'}`}>
                            {product.name}
                          </p>
                          <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {product.code} • Stock: {product.stock}
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium
                                         ${product.stock === 0 ? 'bg-red-500/20 text-red-400' : 
                                           product.stock <= (product.minStock || 10) ? 'bg-amber-500/20 text-amber-400' : 
                                           'bg-emerald-500/20 text-emerald-400'}`}>
                          {product.stock}
                        </span>
                      </button>
                    ))}
                    <button
                      onClick={handleSearch}
                      className={`w-full px-3 py-2.5 flex items-center justify-center gap-2 text-sm font-medium transition-colors
                                 ${isDark ? 'bg-dark-400 text-primary-400 hover:bg-dark-200' : 'bg-gray-50 text-primary-600 hover:bg-gray-100'}`}
                    >
                      Ver todos los resultados
                      <FiArrowRight size={14} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button
              onClick={() => setShowScanner(true)}
              className={`p-2.5 rounded-xl border transition-all duration-300 group relative
                         ${isDark 
                           ? 'bg-dark-200 border-gray-700 text-gray-400 hover:text-primary-400 hover:border-primary-500/50' 
                           : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-primary-500 hover:border-primary-500/50'}`}
              title="Escanear código de barras"
            >
              <HiOutlineQrcode size={20} />
              <span className={`absolute -bottom-8 left-1/2 -translate-x-1/2 text-xs whitespace-nowrap px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity
                               ${isDark ? 'bg-dark-100 text-gray-300' : 'bg-gray-800 text-white'}`}>
                Escanear
              </span>
            </button>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`p-2.5 rounded-xl border transition-all duration-300
                       ${isDark 
                         ? 'bg-dark-200 border-gray-700 text-gray-400 hover:text-white hover:border-primary-500/50' 
                         : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-gray-800 hover:border-primary-500/50'}`}
          >
            {isDark ? <FiSun size={20} /> : <FiMoon size={20} />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`relative p-2.5 rounded-xl border transition-all duration-300
                         ${isDark 
                           ? 'bg-dark-200 border-gray-700 text-gray-400 hover:text-white hover:border-primary-500/50' 
                           : 'bg-gray-100 border-gray-200 text-gray-500 hover:text-gray-800 hover:border-primary-500/50'}`}
            >
              <FiBell size={20} />
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full 
                               flex items-center justify-center text-xs text-white font-bold">
                {notifications.length}
              </span>
            </button>

            {/* Notifications Dropdown */}
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className={`absolute right-0 mt-2 w-80 border rounded-2xl shadow-2xl overflow-hidden
                             ${isDark ? 'bg-dark-300 border-gray-700' : 'bg-white border-gray-200'}`}
                >
                  <div className={`p-4 border-b flex items-center justify-between
                                  ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                    <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>Notificaciones</h3>
                    <button 
                      onClick={() => setShowNotifications(false)}
                      className={isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-800'}
                    >
                      <FiX size={18} />
                    </button>
                  </div>
                  
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 border-b transition-colors cursor-pointer
                                   ${isDark ? 'border-gray-700/50 hover:bg-dark-200' : 'border-gray-100 hover:bg-gray-50'}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-2 ${
                            notification.type === 'success' ? 'bg-emerald-500' :
                            notification.type === 'warning' ? 'bg-amber-500' : 'bg-red-500'
                          }`} />
                          <div className="flex-1">
                            <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>{notification.title}</p>
                            <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{notification.message}</p>
                            <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{notification.time}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className={isDark ? 'p-3 bg-dark-200' : 'p-3 bg-gray-50'}>
                    <button className="w-full py-2 text-center text-primary-400 hover:text-primary-300 
                                       text-sm font-medium transition-colors">
                      Ver todas las notificaciones
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Current Date */}
          <div className={`hidden lg:block px-4 py-2 border rounded-xl
                          ${isDark ? 'bg-dark-200 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              {new Date().toLocaleDateString('es-ES', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Barcode Scanner Modal */}
      <BarcodeScanner
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={(barcode) => {
          setSearchQuery(barcode)
          navigate(`/products?search=${encodeURIComponent(barcode)}`)
        }}
      />
    </header>
  )
}
