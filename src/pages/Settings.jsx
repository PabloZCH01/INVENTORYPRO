import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiSettings, FiUser, FiBell, FiShield, FiDatabase, 
  FiMail, FiSave, FiGlobe, FiMoon, FiSun, FiPlus, FiTrash2, FiX, FiDollarSign, FiClock
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const settingsSections = [
  { id: 'profile', label: 'Perfil', icon: FiUser },
  { id: 'notifications', label: 'Notificaciones', icon: FiBell },
  { id: 'appearance', label: 'Apariencia', icon: FiMoon },
  { id: 'security', label: 'Seguridad', icon: FiShield },
  { id: 'system', label: 'Sistema', icon: FiDatabase },
]

// Monedas predeterminadas
const defaultCurrencies = [
  { code: 'MXN', name: 'Peso Mexicano', symbol: '$' },
  { code: 'USD', name: 'Dólar Estadounidense', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'Libra Esterlina', symbol: '£' },
  { code: 'CAD', name: 'Dólar Canadiense', symbol: 'C$' },
  { code: 'ARS', name: 'Peso Argentino', symbol: '$' },
  { code: 'COP', name: 'Peso Colombiano', symbol: '$' },
  { code: 'CLP', name: 'Peso Chileno', symbol: '$' },
  { code: 'PEN', name: 'Sol Peruano', symbol: 'S/' },
  { code: 'BRL', name: 'Real Brasileño', symbol: 'R$' },
  { code: 'JPY', name: 'Yen Japonés', symbol: '¥' },
  { code: 'CNY', name: 'Yuan Chino', symbol: '¥' },
  { code: 'KRW', name: 'Won Surcoreano', symbol: '₩' },
  { code: 'INR', name: 'Rupia India', symbol: '₹' },
  { code: 'CHF', name: 'Franco Suizo', symbol: 'CHF' },
  { code: 'AUD', name: 'Dólar Australiano', symbol: 'A$' },
]

// Zonas horarias predeterminadas
const defaultTimezones = [
  { id: 'America/Mexico_City', name: 'Ciudad de México', offset: 'UTC-6' },
  { id: 'America/Tijuana', name: 'Tijuana', offset: 'UTC-8' },
  { id: 'America/Cancun', name: 'Cancún', offset: 'UTC-5' },
  { id: 'America/Monterrey', name: 'Monterrey', offset: 'UTC-6' },
  { id: 'America/New_York', name: 'Nueva York', offset: 'UTC-5' },
  { id: 'America/Chicago', name: 'Chicago', offset: 'UTC-6' },
  { id: 'America/Denver', name: 'Denver', offset: 'UTC-7' },
  { id: 'America/Los_Angeles', name: 'Los Ángeles', offset: 'UTC-8' },
  { id: 'America/Bogota', name: 'Bogotá', offset: 'UTC-5' },
  { id: 'America/Lima', name: 'Lima', offset: 'UTC-5' },
  { id: 'America/Buenos_Aires', name: 'Buenos Aires', offset: 'UTC-3' },
  { id: 'America/Santiago', name: 'Santiago', offset: 'UTC-3' },
  { id: 'America/Sao_Paulo', name: 'São Paulo', offset: 'UTC-3' },
  { id: 'America/Caracas', name: 'Caracas', offset: 'UTC-4' },
  { id: 'Europe/Madrid', name: 'Madrid', offset: 'UTC+1' },
  { id: 'Europe/London', name: 'Londres', offset: 'UTC+0' },
  { id: 'Europe/Paris', name: 'París', offset: 'UTC+1' },
  { id: 'Europe/Berlin', name: 'Berlín', offset: 'UTC+1' },
  { id: 'Europe/Rome', name: 'Roma', offset: 'UTC+1' },
  { id: 'Asia/Tokyo', name: 'Tokio', offset: 'UTC+9' },
  { id: 'Asia/Shanghai', name: 'Shanghái', offset: 'UTC+8' },
  { id: 'Asia/Dubai', name: 'Dubái', offset: 'UTC+4' },
  { id: 'Asia/Singapore', name: 'Singapur', offset: 'UTC+8' },
  { id: 'Australia/Sydney', name: 'Sídney', offset: 'UTC+11' },
  { id: 'Pacific/Auckland', name: 'Auckland', offset: 'UTC+13' },
]

export default function Settings() {
  const { user } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [activeSection, setActiveSection] = useState('profile')
  const [loading, setLoading] = useState(false)
  
  // Modales
  const [showAddCurrency, setShowAddCurrency] = useState(false)
  const [showAddTimezone, setShowAddTimezone] = useState(false)
  
  // Monedas y zonas horarias personalizadas
  const [customCurrencies, setCustomCurrencies] = useState([])
  const [customTimezones, setCustomTimezones] = useState([])
  const [newCurrency, setNewCurrency] = useState({ code: '', name: '', symbol: '' })
  const [newTimezone, setNewTimezone] = useState({ id: '', name: '', offset: '' })
  
  const [profileData, setProfileData] = useState({
    fullName: user?.user_metadata?.full_name || 'Usuario',
    email: user?.email || 'usuario@ejemplo.com',
    phone: '+52 55 1234 5678',
    company: 'Mi Empresa'
  })

  const [notifications, setNotifications] = useState({
    lowStock: true,
    newMovements: true,
    dailyReport: false,
    emailAlerts: true
  })

  const [systemSettings, setSystemSettings] = useState({
    minStockThreshold: 10,
    currency: 'MXN',
    language: 'es',
    timezone: 'America/Mexico_City',
    dateFormat: 'DD/MM/YYYY',
    decimalSeparator: ',',
    thousandsSeparator: '.'
  })

  // Cargar configuraciones guardadas
  useEffect(() => {
    const savedCurrencies = localStorage.getItem('customCurrencies')
    const savedTimezones = localStorage.getItem('customTimezones')
    const savedSystemSettings = localStorage.getItem('systemSettings')
    
    if (savedCurrencies) setCustomCurrencies(JSON.parse(savedCurrencies))
    if (savedTimezones) setCustomTimezones(JSON.parse(savedTimezones))
    if (savedSystemSettings) setSystemSettings(JSON.parse(savedSystemSettings))
  }, [])

  // Lista combinada de monedas
  const allCurrencies = [...defaultCurrencies, ...customCurrencies]
  
  // Lista combinada de zonas horarias
  const allTimezones = [...defaultTimezones, ...customTimezones]

  const handleProfileChange = (e) => {
    const { name, value } = e.target
    setProfileData(prev => ({ ...prev, [name]: value }))
  }

  const handleNotificationChange = (key) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSystemChange = (e) => {
    const { name, value } = e.target
    setSystemSettings(prev => ({ ...prev, [name]: value }))
  }

  // Agregar nueva moneda personalizada
  const handleAddCurrency = () => {
    if (!newCurrency.code || !newCurrency.name || !newCurrency.symbol) {
      toast.error('Todos los campos son obligatorios')
      return
    }
    
    if (allCurrencies.find(c => c.code === newCurrency.code.toUpperCase())) {
      toast.error('Ya existe una moneda con ese código')
      return
    }
    
    const currency = {
      code: newCurrency.code.toUpperCase(),
      name: newCurrency.name,
      symbol: newCurrency.symbol,
      isCustom: true
    }
    
    const updated = [...customCurrencies, currency]
    setCustomCurrencies(updated)
    localStorage.setItem('customCurrencies', JSON.stringify(updated))
    setNewCurrency({ code: '', name: '', symbol: '' })
    setShowAddCurrency(false)
    toast.success('Moneda agregada correctamente')
  }

  // Eliminar moneda personalizada
  const handleDeleteCurrency = (code) => {
    const updated = customCurrencies.filter(c => c.code !== code)
    setCustomCurrencies(updated)
    localStorage.setItem('customCurrencies', JSON.stringify(updated))
    
    // Si la moneda eliminada era la seleccionada, cambiar a MXN
    if (systemSettings.currency === code) {
      setSystemSettings(prev => ({ ...prev, currency: 'MXN' }))
    }
    toast.success('Moneda eliminada')
  }

  // Agregar nueva zona horaria personalizada
  const handleAddTimezone = () => {
    if (!newTimezone.id || !newTimezone.name || !newTimezone.offset) {
      toast.error('Todos los campos son obligatorios')
      return
    }
    
    if (allTimezones.find(t => t.id === newTimezone.id)) {
      toast.error('Ya existe una zona horaria con ese ID')
      return
    }
    
    const timezone = {
      ...newTimezone,
      isCustom: true
    }
    
    const updated = [...customTimezones, timezone]
    setCustomTimezones(updated)
    localStorage.setItem('customTimezones', JSON.stringify(updated))
    setNewTimezone({ id: '', name: '', offset: '' })
    setShowAddTimezone(false)
    toast.success('Zona horaria agregada correctamente')
  }

  // Eliminar zona horaria personalizada
  const handleDeleteTimezone = (id) => {
    const updated = customTimezones.filter(t => t.id !== id)
    setCustomTimezones(updated)
    localStorage.setItem('customTimezones', JSON.stringify(updated))
    
    // Si la zona horaria eliminada era la seleccionada, cambiar a Ciudad de México
    if (systemSettings.timezone === id) {
      setSystemSettings(prev => ({ ...prev, timezone: 'America/Mexico_City' }))
    }
    toast.success('Zona horaria eliminada')
  }

  const handleSave = async () => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 1000))
    localStorage.setItem('systemSettings', JSON.stringify(systemSettings))
    toast.success('Configuración guardada correctamente')
    setLoading(false)
  }

  // Theme classes
  const cardBg = isDark ? 'bg-dark-200 border-gray-800' : 'bg-white border-gray-200'
  const innerCardBg = isDark ? 'bg-dark-300' : 'bg-gray-100'
  const textPrimary = isDark ? 'text-white' : 'text-gray-800'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className={`text-3xl font-bold ${textPrimary}`}>Configuración</h1>
        <p className={`mt-1 ${textSecondary}`}>Personaliza tu experiencia en el sistema</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-1"
        >
          <div className={`rounded-2xl border p-4 ${cardBg}`}>
            <nav className="space-y-1">
              {settingsSections.map((section) => {
                const Icon = section.icon
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      activeSection === section.id
                        ? 'bg-primary-600/20 text-primary-400'
                        : `${textSecondary} hover:${textPrimary} ${isDark ? 'hover:bg-dark-300' : 'hover:bg-gray-100'}`
                    }`}
                  >
                    <Icon size={18} />
                    <span className="font-medium">{section.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-3"
        >
          <div className={`rounded-2xl border p-6 ${cardBg}`}>
            {/* Profile Section */}
            {activeSection === 'profile' && (
              <div className="space-y-6">
                <h2 className={`text-xl font-semibold ${textPrimary}`}>Información del Perfil</h2>
                
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-primary-500 to-purple-600 rounded-2xl 
                                  flex items-center justify-center text-white text-2xl font-bold">
                    {profileData.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <button className="btn-secondary">Cambiar foto</button>
                    <p className={`text-sm mt-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>JPG, PNG máximo 5MB</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Nombre Completo
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={profileData.fullName}
                      onChange={handleProfileChange}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={profileData.email}
                      onChange={handleProfileChange}
                      className="input-field"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Teléfono
                    </label>
                    <input
                      type="text"
                      name="phone"
                      value={profileData.phone}
                      onChange={handleProfileChange}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Empresa
                    </label>
                    <input
                      type="text"
                      name="company"
                      value={profileData.company}
                      onChange={handleProfileChange}
                      className="input-field"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Section */}
            {activeSection === 'notifications' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-white">Preferencias de Notificaciones</h2>
                
                <div className="space-y-4">
                  {[
                    { key: 'lowStock', label: 'Alertas de stock bajo', description: 'Recibe notificaciones cuando un producto tenga stock bajo' },
                    { key: 'newMovements', label: 'Nuevos movimientos', description: 'Notificaciones de entradas y salidas de inventario' },
                    { key: 'dailyReport', label: 'Reporte diario', description: 'Recibe un resumen diario por email' },
                    { key: 'emailAlerts', label: 'Alertas por email', description: 'Enviar todas las alertas también por email' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-4 bg-dark-300 rounded-xl">
                      <div>
                        <p className="font-medium text-white">{item.label}</p>
                        <p className="text-sm text-gray-400">{item.description}</p>
                      </div>
                      <button
                        onClick={() => handleNotificationChange(item.key)}
                        className={`relative w-12 h-6 rounded-full transition-colors ${
                          notifications[item.key] ? 'bg-primary-600' : 'bg-gray-600'
                        }`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          notifications[item.key] ? 'left-7' : 'left-1'
                        }`}></div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Appearance Section */}
            {activeSection === 'appearance' && (
              <div className="space-y-6">
                <h2 className={`text-xl font-semibold ${textPrimary}`}>Apariencia</h2>
                
                <div className="space-y-4">
                  <div className={`p-4 rounded-xl ${innerCardBg}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`font-medium ${textPrimary}`}>Tema oscuro</p>
                        <p className={`text-sm ${textSecondary}`}>Cambia entre tema claro y oscuro</p>
                      </div>
                      <button
                        onClick={toggleTheme}
                        className={`relative w-12 h-6 rounded-full transition-colors ${
                          isDark ? 'bg-primary-600' : 'bg-gray-400'
                        }`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          isDark ? 'left-7' : 'left-1'
                        }`}></div>
                      </button>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl ${innerCardBg}`}>
                    <p className={`font-medium mb-3 ${textPrimary}`}>Color primario</p>
                    <div className="flex items-center gap-3">
                      {['#6366f1', '#8b5cf6', '#d946ef', '#10b981', '#f59e0b', '#ef4444'].map((color) => (
                        <button
                          key={color}
                          className={`w-8 h-8 rounded-full border-2 border-transparent transition-colors ${isDark ? 'hover:border-white' : 'hover:border-gray-800'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Security Section */}
            {activeSection === 'security' && (
              <div className="space-y-6">
                <h2 className={`text-xl font-semibold ${textPrimary}`}>Seguridad</h2>
                
                <div className="space-y-4">
                  <div className={`p-4 rounded-xl ${innerCardBg}`}>
                    <h3 className={`font-medium mb-4 ${textPrimary}`}>Cambiar Contraseña</h3>
                    <div className="space-y-4">
                      <input
                        type="password"
                        placeholder="Contraseña actual"
                        className="input-field"
                      />
                      <input
                        type="password"
                        placeholder="Nueva contraseña"
                        className="input-field"
                      />
                      <input
                        type="password"
                        placeholder="Confirmar nueva contraseña"
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-dark-300 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-white">Autenticación de dos factores</p>
                        <p className="text-sm text-gray-400">Añade una capa extra de seguridad</p>
                      </div>
                      <button className="btn-secondary">Configurar</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* System Section */}
            {activeSection === 'system' && (
              <div className="space-y-6">
                <h2 className={`text-xl font-semibold ${textPrimary}`}>Configuración del Sistema</h2>
                
                {/* Configuración básica */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Umbral de stock mínimo
                    </label>
                    <input
                      type="number"
                      name="minStockThreshold"
                      value={systemSettings.minStockThreshold}
                      onChange={handleSystemChange}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Idioma
                    </label>
                    <select
                      name="language"
                      value={systemSettings.language}
                      onChange={handleSystemChange}
                      className="select-field"
                    >
                      <option value="es">Español</option>
                      <option value="en">English</option>
                      <option value="pt">Português</option>
                      <option value="fr">Français</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Formato de fecha
                    </label>
                    <select
                      name="dateFormat"
                      value={systemSettings.dateFormat}
                      onChange={handleSystemChange}
                      className="select-field"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY (31/12/2025)</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY (12/31/2025)</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD (2025-12-31)</option>
                      <option value="DD-MM-YYYY">DD-MM-YYYY (31-12-2025)</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Separador decimal
                    </label>
                    <select
                      name="decimalSeparator"
                      value={systemSettings.decimalSeparator}
                      onChange={handleSystemChange}
                      className="select-field"
                    >
                      <option value=",">Coma (1.234,56)</option>
                      <option value=".">Punto (1,234.56)</option>
                    </select>
                  </div>
                </div>

                {/* Sección de Moneda */}
                <div className={`p-5 rounded-xl border ${isDark ? 'bg-dark-300 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <FiDollarSign className="text-emerald-400" size={20} />
                      <h3 className={`font-semibold ${textPrimary}`}>Moneda</h3>
                    </div>
                    <button
                      onClick={() => setShowAddCurrency(true)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors flex items-center gap-1"
                    >
                      <FiPlus size={14} />
                      Agregar Moneda
                    </button>
                  </div>
                  
                  <div className="mb-4">
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Moneda principal
                    </label>
                    <select
                      name="currency"
                      value={systemSettings.currency}
                      onChange={handleSystemChange}
                      className="select-field"
                    >
                      {allCurrencies.map(currency => (
                        <option key={currency.code} value={currency.code}>
                          {currency.code} - {currency.name} ({currency.symbol})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Lista de monedas personalizadas */}
                  {customCurrencies.length > 0 && (
                    <div>
                      <p className={`text-sm font-medium mb-2 ${textSecondary}`}>Monedas personalizadas:</p>
                      <div className="space-y-2">
                        {customCurrencies.map(currency => (
                          <div 
                            key={currency.code} 
                            className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
                                {currency.symbol}
                              </span>
                              <div>
                                <p className={`font-medium ${textPrimary}`}>{currency.code}</p>
                                <p className={`text-sm ${textSecondary}`}>{currency.name}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteCurrency(currency.code)}
                              className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Sección de Zona Horaria */}
                <div className={`p-5 rounded-xl border ${isDark ? 'bg-dark-300 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <FiClock className="text-blue-400" size={20} />
                      <h3 className={`font-semibold ${textPrimary}`}>Zona Horaria</h3>
                    </div>
                    <button
                      onClick={() => setShowAddTimezone(true)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors flex items-center gap-1"
                    >
                      <FiPlus size={14} />
                      Agregar Zona
                    </button>
                  </div>
                  
                  <div className="mb-4">
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                      Zona horaria del sistema
                    </label>
                    <select
                      name="timezone"
                      value={systemSettings.timezone}
                      onChange={handleSystemChange}
                      className="select-field"
                    >
                      <optgroup label="América">
                        {allTimezones.filter(t => t.id.startsWith('America')).map(tz => (
                          <option key={tz.id} value={tz.id}>
                            {tz.name} ({tz.offset})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Europa">
                        {allTimezones.filter(t => t.id.startsWith('Europe')).map(tz => (
                          <option key={tz.id} value={tz.id}>
                            {tz.name} ({tz.offset})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Asia">
                        {allTimezones.filter(t => t.id.startsWith('Asia')).map(tz => (
                          <option key={tz.id} value={tz.id}>
                            {tz.name} ({tz.offset})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Oceanía">
                        {allTimezones.filter(t => t.id.startsWith('Australia') || t.id.startsWith('Pacific')).map(tz => (
                          <option key={tz.id} value={tz.id}>
                            {tz.name} ({tz.offset})
                          </option>
                        ))}
                      </optgroup>
                      {customTimezones.length > 0 && (
                        <optgroup label="Personalizadas">
                          {customTimezones.map(tz => (
                            <option key={tz.id} value={tz.id}>
                              {tz.name} ({tz.offset})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>

                  {/* Lista de zonas horarias personalizadas */}
                  {customTimezones.length > 0 && (
                    <div>
                      <p className={`text-sm font-medium mb-2 ${textSecondary}`}>Zonas horarias personalizadas:</p>
                      <div className="space-y-2">
                        {customTimezones.map(tz => (
                          <div 
                            key={tz.id} 
                            className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-dark-400' : 'bg-gray-100'}`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400">
                                <FiClock size={18} />
                              </span>
                              <div>
                                <p className={`font-medium ${textPrimary}`}>{tz.name}</p>
                                <p className={`text-sm ${textSecondary}`}>{tz.id} • {tz.offset}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteTimezone(tz.id)}
                              className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Save Button */}
            <div className={`flex justify-end pt-6 mt-6 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <button
                onClick={handleSave}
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
                    Guardar Cambios
                  </span>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Modal Agregar Moneda */}
      <AnimatePresence>
        {showAddCurrency && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAddCurrency(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md mx-4 rounded-2xl border ${isDark ? 'bg-dark-200 border-gray-700' : 'bg-white border-gray-200'} p-6`}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                    <FiDollarSign className="text-emerald-400" size={20} />
                  </div>
                  <h3 className={`text-lg font-semibold ${textPrimary}`}>Agregar Nueva Moneda</h3>
                </div>
                <button
                  onClick={() => setShowAddCurrency(false)}
                  className={`p-2 rounded-lg ${isDark ? 'hover:bg-dark-300' : 'hover:bg-gray-100'} transition-colors`}
                >
                  <FiX className={textSecondary} size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Código (3 letras) *
                  </label>
                  <input
                    type="text"
                    value={newCurrency.code}
                    onChange={(e) => setNewCurrency({ ...newCurrency, code: e.target.value.toUpperCase().slice(0, 3) })}
                    placeholder="Ej: GTQ"
                    maxLength={3}
                    className="input-field uppercase"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Nombre de la moneda *
                  </label>
                  <input
                    type="text"
                    value={newCurrency.name}
                    onChange={(e) => setNewCurrency({ ...newCurrency, name: e.target.value })}
                    placeholder="Ej: Quetzal Guatemalteco"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Símbolo *
                  </label>
                  <input
                    type="text"
                    value={newCurrency.symbol}
                    onChange={(e) => setNewCurrency({ ...newCurrency, symbol: e.target.value.slice(0, 3) })}
                    placeholder="Ej: Q"
                    maxLength={3}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddCurrency(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddCurrency}
                  className="btn-success"
                >
                  <FiPlus className="mr-1" />
                  Agregar Moneda
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Agregar Zona Horaria */}
      <AnimatePresence>
        {showAddTimezone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAddTimezone(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md mx-4 rounded-2xl border ${isDark ? 'bg-dark-200 border-gray-700' : 'bg-white border-gray-200'} p-6`}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                    <FiClock className="text-blue-400" size={20} />
                  </div>
                  <h3 className={`text-lg font-semibold ${textPrimary}`}>Agregar Zona Horaria</h3>
                </div>
                <button
                  onClick={() => setShowAddTimezone(false)}
                  className={`p-2 rounded-lg ${isDark ? 'hover:bg-dark-300' : 'hover:bg-gray-100'} transition-colors`}
                >
                  <FiX className={textSecondary} size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    ID de zona horaria *
                  </label>
                  <input
                    type="text"
                    value={newTimezone.id}
                    onChange={(e) => setNewTimezone({ ...newTimezone, id: e.target.value })}
                    placeholder="Ej: America/Guatemala"
                    className="input-field"
                  />
                  <p className={`text-xs mt-1 ${textSecondary}`}>Formato: Continente/Ciudad</p>
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Nombre para mostrar *
                  </label>
                  <input
                    type="text"
                    value={newTimezone.name}
                    onChange={(e) => setNewTimezone({ ...newTimezone, name: e.target.value })}
                    placeholder="Ej: Guatemala"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    Offset UTC *
                  </label>
                  <select
                    value={newTimezone.offset}
                    onChange={(e) => setNewTimezone({ ...newTimezone, offset: e.target.value })}
                    className="select-field"
                  >
                    <option value="">Seleccionar offset</option>
                    <option value="UTC-12">UTC-12</option>
                    <option value="UTC-11">UTC-11</option>
                    <option value="UTC-10">UTC-10</option>
                    <option value="UTC-9">UTC-9</option>
                    <option value="UTC-8">UTC-8</option>
                    <option value="UTC-7">UTC-7</option>
                    <option value="UTC-6">UTC-6</option>
                    <option value="UTC-5">UTC-5</option>
                    <option value="UTC-4">UTC-4</option>
                    <option value="UTC-3">UTC-3</option>
                    <option value="UTC-2">UTC-2</option>
                    <option value="UTC-1">UTC-1</option>
                    <option value="UTC+0">UTC+0</option>
                    <option value="UTC+1">UTC+1</option>
                    <option value="UTC+2">UTC+2</option>
                    <option value="UTC+3">UTC+3</option>
                    <option value="UTC+4">UTC+4</option>
                    <option value="UTC+5">UTC+5</option>
                    <option value="UTC+6">UTC+6</option>
                    <option value="UTC+7">UTC+7</option>
                    <option value="UTC+8">UTC+8</option>
                    <option value="UTC+9">UTC+9</option>
                    <option value="UTC+10">UTC+10</option>
                    <option value="UTC+11">UTC+11</option>
                    <option value="UTC+12">UTC+12</option>
                    <option value="UTC+13">UTC+13</option>
                    <option value="UTC+14">UTC+14</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddTimezone(false)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddTimezone}
                  className="btn-primary"
                >
                  <FiPlus className="mr-1" />
                  Agregar Zona
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
