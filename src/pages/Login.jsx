import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiMail, FiLock, FiEye, FiEyeOff, FiPackage, FiArrowLeft, FiShield, FiCheck, FiKey, FiAlertCircle } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { getStoredUsers, updateUser } from '../context/AuthContext'
import emailjs from '@emailjs/browser'
import { EMAILJS_CONFIG, isEmailJSConfigured } from '../config/emailjs'
import toast from 'react-hot-toast'

export default function Login() {
  const { signIn } = useAuth()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  
  // Estados para recuperación de contraseña
  const [showRecoveryModal, setShowRecoveryModal] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState(1) // 1: email, 2: código, 3: nueva contraseña
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [recoveryLoading, setRecoveryLoading] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      await signIn(formData.email, formData.password)
      toast.success('¡Bienvenido de vuelta!')
    } catch (error) {
      toast.error(error.message || 'Error de autenticación')
    } finally {
      setLoading(false)
    }
  }

  // Generar código de verificación aleatorio de 6 dígitos
  const generateVerificationCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString()
  }

  // Función para enviar email con EmailJS
  const sendVerificationEmail = async (userEmail, userName, code) => {
    // Verificar si EmailJS está configurado
    if (!isEmailJSConfigured()) {
      console.warn('EmailJS no está configurado. Revisa src/config/emailjs.js')
      return { success: false, demo: true }
    }

    try {
      const templateParams = {
        to_email: userEmail,
        to_name: userName || 'Usuario',
        verification_code: code,
        from_name: EMAILJS_CONFIG.FROM_NAME
      }

      const response = await emailjs.send(
        EMAILJS_CONFIG.SERVICE_ID,
        EMAILJS_CONFIG.TEMPLATE_ID,
        templateParams,
        EMAILJS_CONFIG.PUBLIC_KEY
      )

      console.log('Email enviado:', response.status, response.text)
      return { success: true, demo: false }
    } catch (error) {
      console.error('Error al enviar email:', error)
      return { success: false, demo: false, error }
    }
  }

  // Paso 1: Verificar email y enviar código
  const handleSendCode = async (e) => {
    e.preventDefault()
    setRecoveryLoading(true)

    try {
      const users = getStoredUsers()
      const user = users.find(u => u.email.toLowerCase() === recoveryEmail.toLowerCase())

      if (!user) {
        toast.error('No existe una cuenta con ese correo electrónico')
        setRecoveryLoading(false)
        return
      }

      if (user.status === 'inactive') {
        toast.error('Esta cuenta está desactivada. Contacta al administrador.')
        setRecoveryLoading(false)
        return
      }

      // Generar código
      const code = generateVerificationCode()
      setGeneratedCode(code)

      // Enviar email con el código
      const emailResult = await sendVerificationEmail(user.email, user.fullName, code)

      // Guardar código en localStorage con expiración (5 minutos)
      const recoveryData = {
        email: recoveryEmail.toLowerCase(),
        code: code,
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutos
        attempts: 0
      }
      localStorage.setItem('password_recovery', JSON.stringify(recoveryData))

      if (emailResult.success) {
        // Email enviado exitosamente
        toast.success('Código de verificación enviado a tu correo')
      } else if (emailResult.demo) {
        // EmailJS no configurado - modo demo
        toast.error(
          'EmailJS no configurado. Configura las credenciales en src/config/emailjs.js',
          { duration: 5000 }
        )
        toast(`Código temporal: ${code}`, {
          icon: '⚠️',
          duration: 15000,
          style: {
            background: '#f59e0b',
            color: '#000',
            fontWeight: 'bold'
          }
        })
      } else {
        // Error al enviar email
        toast.error('Error al enviar el correo. Verifica la configuración de EmailJS.')
        setRecoveryLoading(false)
        return
      }

      setRecoveryStep(2)
    } catch (error) {
      console.error('Error en recuperación:', error)
      toast.error('Error al procesar la solicitud')
    } finally {
      setRecoveryLoading(false)
    }
  }

  // Paso 2: Verificar código
  const handleVerifyCode = async (e) => {
    e.preventDefault()
    setRecoveryLoading(true)

    try {
      const recoveryData = JSON.parse(localStorage.getItem('password_recovery'))

      if (!recoveryData) {
        toast.error('Sesión de recuperación expirada. Intenta de nuevo.')
        resetRecoveryForm()
        return
      }

      // Verificar intentos máximos
      if (recoveryData.attempts >= 5) {
        toast.error('Demasiados intentos fallidos. Solicita un nuevo código.')
        localStorage.removeItem('password_recovery')
        resetRecoveryForm()
        return
      }

      // Verificar expiración
      if (Date.now() > recoveryData.expiresAt) {
        toast.error('El código ha expirado. Solicita uno nuevo.')
        localStorage.removeItem('password_recovery')
        resetRecoveryForm()
        return
      }

      // Verificar código
      if (verificationCode !== recoveryData.code) {
        recoveryData.attempts += 1
        localStorage.setItem('password_recovery', JSON.stringify(recoveryData))
        toast.error(`Código incorrecto. Intentos restantes: ${5 - recoveryData.attempts}`)
        setRecoveryLoading(false)
        return
      }

      await new Promise(resolve => setTimeout(resolve, 500))
      toast.success('Código verificado correctamente')
      setRecoveryStep(3)
    } catch (error) {
      toast.error('Error al verificar el código')
    } finally {
      setRecoveryLoading(false)
    }
  }

  // Paso 3: Cambiar contraseña
  const handleChangePassword = async (e) => {
    e.preventDefault()
    setRecoveryLoading(true)

    try {
      // Validaciones
      if (newPassword.length < 6) {
        toast.error('La contraseña debe tener al menos 6 caracteres')
        setRecoveryLoading(false)
        return
      }

      if (newPassword !== confirmPassword) {
        toast.error('Las contraseñas no coinciden')
        setRecoveryLoading(false)
        return
      }

      const recoveryData = JSON.parse(localStorage.getItem('password_recovery'))
      if (!recoveryData) {
        toast.error('Sesión expirada. Intenta de nuevo.')
        resetRecoveryForm()
        return
      }

      // Actualizar contraseña del usuario
      const users = getStoredUsers()
      const user = users.find(u => u.email.toLowerCase() === recoveryData.email)
      
      if (user) {
        updateUser(user.id, { password: newPassword })
        
        // Limpiar datos de recuperación
        localStorage.removeItem('password_recovery')

        await new Promise(resolve => setTimeout(resolve, 1000))
        toast.success('¡Contraseña actualizada exitosamente!')

        // Cerrar modal y rellenar email para facilitar inicio de sesión
        setFormData(prev => ({ ...prev, email: user.email }))
        resetRecoveryForm()
      } else {
        toast.error('Usuario no encontrado')
        resetRecoveryForm()
      }
    } catch (error) {
      toast.error('Error al cambiar la contraseña')
    } finally {
      setRecoveryLoading(false)
    }
  }

  // Resetear formulario de recuperación
  const resetRecoveryForm = () => {
    setShowRecoveryModal(false)
    setRecoveryStep(1)
    setRecoveryEmail('')
    setVerificationCode('')
    setGeneratedCode('')
    setNewPassword('')
    setConfirmPassword('')
  }

  // Reenviar código
  const handleResendCode = async () => {
    setRecoveryLoading(true)
    
    try {
      // Obtener datos del usuario
      const users = getStoredUsers()
      const user = users.find(u => u.email.toLowerCase() === recoveryEmail.toLowerCase())
      
      if (!user) {
        toast.error('Error al reenviar código')
        setRecoveryLoading(false)
        return
      }

      const code = generateVerificationCode()
      setGeneratedCode(code)
      
      const recoveryData = {
        email: recoveryEmail.toLowerCase(),
        code: code,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0
      }
      localStorage.setItem('password_recovery', JSON.stringify(recoveryData))
      
      // Enviar email con el nuevo código
      const emailResult = await sendVerificationEmail(user.email, user.fullName, code)
      
      if (emailResult.success) {
        toast.success('Nuevo código enviado a tu correo')
      } else if (emailResult.demo) {
        toast.error('EmailJS no configurado', { duration: 3000 })
        toast(`Código temporal: ${code}`, {
          icon: '⚠️',
          duration: 15000,
          style: {
            background: '#f59e0b',
            color: '#000',
            fontWeight: 'bold'
          }
        })
      } else {
        toast.error('Error al enviar el correo')
      }
      
      setVerificationCode('')
    } catch (error) {
      toast.error('Error al reenviar código')
    } finally {
      setRecoveryLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark-400 flex">
      {/* Left Side - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-600/20 via-purple-600/10 to-dark-400"></div>
        
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <motion.div
            animate={{ 
              x: [0, 100, 0],
              y: [0, -50, 0],
            }}
            transition={{ duration: 20, repeat: Infinity }}
            className="absolute top-20 left-20 w-72 h-72 bg-primary-500/20 rounded-full blur-3xl"
          />
          <motion.div
            animate={{ 
              x: [0, -50, 0],
              y: [0, 100, 0],
            }}
            transition={{ duration: 15, repeat: Infinity }}
            className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"
          />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full p-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-primary-500 to-purple-600 rounded-3xl 
                            flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-primary-500/30">
              <FiPackage className="w-12 h-12 text-white" />
            </div>
            
            <h1 className="text-5xl font-bold gradient-text mb-4">InventoryPro</h1>
            <p className="text-xl text-gray-400 max-w-md">
              Sistema de gestión de inventario profesional y moderno para tu negocio
            </p>

            <div className="mt-12 grid grid-cols-3 gap-6">
              {[
                { value: '99.9%', label: 'Uptime' },
                { value: '10K+', label: 'Usuarios' },
                { value: '24/7', label: 'Soporte' }
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + index * 0.1 }}
                  className="text-center"
                >
                  <p className="text-3xl font-bold text-white">{stat.value}</p>
                  <p className="text-gray-500 text-sm">{stat.label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-purple-600 rounded-2xl 
                            flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary-500/20">
              <FiPackage className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold gradient-text">InventoryPro</h1>
          </div>

          {/* Form Card */}
          <div className="bg-dark-300 rounded-3xl p-8 border border-gray-800 shadow-2xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white">
                Iniciar Sesión
              </h2>
              <p className="text-gray-400 mt-2">
                Ingresa tus credenciales para continuar
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Correo Electrónico
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-dark-400 border border-gray-700">
                    <FiMail className="text-gray-400" size={18} />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="correo@ejemplo.com"
                    className="input-field flex-1"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Contraseña
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-dark-400 border border-gray-700">
                    <FiLock className="text-gray-400" size={18} />
                  </div>
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="input-field w-full pr-11"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    >
                      {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 rounded border-gray-600 bg-dark-200 
                                                        text-primary-500 focus:ring-primary-500" />
                    <span className="text-sm text-gray-400">Recordarme</span>
                  </label>
                  <button 
                    type="button" 
                    onClick={() => setShowRecoveryModal(true)}
                    className="text-sm text-primary-400 hover:text-primary-300 transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 text-lg disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 spinner"></div>
                    Cargando...
                  </span>
                ) : (
                  'Iniciar Sesión'
                )}
              </button>
            </form>

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-dark-300 text-gray-500">InventoryPro</span>
                </div>
              </div>

              <p className="mt-4 text-center text-xs text-gray-500">
                Sistema de gestión de inventario empresarial
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Modal de Recuperación de Contraseña */}
      <AnimatePresence>
        {showRecoveryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && resetRecoveryForm()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-dark-300 rounded-3xl p-8 border border-gray-800 shadow-2xl w-full max-w-md"
            >
              {/* Header con indicador de pasos */}
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-purple-600 rounded-2xl 
                                flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary-500/20">
                  {recoveryStep === 1 && <FiMail className="w-8 h-8 text-white" />}
                  {recoveryStep === 2 && <FiShield className="w-8 h-8 text-white" />}
                  {recoveryStep === 3 && <FiKey className="w-8 h-8 text-white" />}
                </div>
                
                <h2 className="text-2xl font-bold text-white">
                  {recoveryStep === 1 && 'Recuperar Contraseña'}
                  {recoveryStep === 2 && 'Verificar Código'}
                  {recoveryStep === 3 && 'Nueva Contraseña'}
                </h2>
                <p className="text-gray-400 mt-2">
                  {recoveryStep === 1 && 'Ingresa tu correo electrónico para recibir un código de verificación'}
                  {recoveryStep === 2 && 'Ingresa el código de 6 dígitos enviado a tu correo'}
                  {recoveryStep === 3 && 'Establece tu nueva contraseña segura'}
                </p>

                {/* Indicador de pasos */}
                <div className="flex items-center justify-center gap-2 mt-6">
                  {[1, 2, 3].map((step) => (
                    <div key={step} className="flex items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                        step < recoveryStep 
                          ? 'bg-emerald-500 text-white' 
                          : step === recoveryStep 
                            ? 'bg-primary-500 text-white' 
                            : 'bg-dark-400 text-gray-500 border border-gray-700'
                      }`}>
                        {step < recoveryStep ? <FiCheck size={16} /> : step}
                      </div>
                      {step < 3 && (
                        <div className={`w-8 h-0.5 ${step < recoveryStep ? 'bg-emerald-500' : 'bg-gray-700'}`} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Paso 1: Email */}
              {recoveryStep === 1 && (
                <form onSubmit={handleSendCode} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Correo Electrónico
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-dark-400 border border-gray-700">
                        <FiMail className="text-gray-400" size={18} />
                      </div>
                      <input
                        type="email"
                        value={recoveryEmail}
                        onChange={(e) => setRecoveryEmail(e.target.value)}
                        placeholder="correo@ejemplo.com"
                        className="input-field flex-1"
                        required
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={resetRecoveryForm}
                      className="flex-1 btn-secondary py-3"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={recoveryLoading || !recoveryEmail}
                      className="flex-1 btn-primary py-3 disabled:opacity-50"
                    >
                      {recoveryLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 spinner"></div>
                          Enviando...
                        </span>
                      ) : (
                        'Enviar Código'
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Paso 2: Código de verificación */}
              {recoveryStep === 2 && (
                <form onSubmit={handleVerifyCode} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Código de Verificación
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-dark-400 border border-gray-700">
                        <FiShield className="text-gray-400" size={18} />
                      </div>
                      <input
                        type="text"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="input-field flex-1 text-center text-2xl tracking-[0.5em] font-mono"
                        maxLength={6}
                        required
                        autoFocus
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      El código expira en 5 minutos
                    </p>
                  </div>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={recoveryLoading}
                      className="text-sm text-primary-400 hover:text-primary-300 transition-colors disabled:opacity-50"
                    >
                      ¿No recibiste el código? Reenviar
                    </button>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setRecoveryStep(1)}
                      className="flex items-center justify-center gap-2 flex-1 btn-secondary py-3"
                    >
                      <FiArrowLeft size={16} />
                      Atrás
                    </button>
                    <button
                      type="submit"
                      disabled={recoveryLoading || verificationCode.length !== 6}
                      className="flex-1 btn-primary py-3 disabled:opacity-50"
                    >
                      {recoveryLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 spinner"></div>
                          Verificando...
                        </span>
                      ) : (
                        'Verificar'
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Paso 3: Nueva contraseña */}
              {recoveryStep === 3 && (
                <form onSubmit={handleChangePassword} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Nueva Contraseña
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-dark-400 border border-gray-700">
                        <FiLock className="text-gray-400" size={18} />
                      </div>
                      <div className="relative flex-1">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="input-field w-full pr-11"
                          required
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                        >
                          {showNewPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Confirmar Contraseña
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-dark-400 border border-gray-700">
                        <FiLock className="text-gray-400" size={18} />
                      </div>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repite tu contraseña"
                        className="input-field flex-1"
                        required
                      />
                    </div>
                    {confirmPassword && newPassword !== confirmPassword && (
                      <p className="text-xs text-red-400 mt-2">Las contraseñas no coinciden</p>
                    )}
                    {confirmPassword && newPassword === confirmPassword && newPassword.length >= 6 && (
                      <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                        <FiCheck size={12} /> Las contraseñas coinciden
                      </p>
                    )}
                  </div>

                  {/* Indicador de fortaleza */}
                  <div className="space-y-2">
                    <p className="text-xs text-gray-500">Fortaleza de la contraseña:</p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((level) => {
                        const strength = 
                          (newPassword.length >= 6 ? 1 : 0) +
                          (newPassword.length >= 8 ? 1 : 0) +
                          (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) ? 1 : 0) +
                          (/[0-9]/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword) ? 1 : 0)
                        return (
                          <div
                            key={level}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              level <= strength
                                ? strength <= 1 ? 'bg-red-500'
                                  : strength === 2 ? 'bg-amber-500'
                                  : strength === 3 ? 'bg-emerald-400'
                                  : 'bg-emerald-500'
                                : 'bg-gray-700'
                            }`}
                          />
                        )
                      })}
                    </div>
                    <p className="text-xs text-gray-500">
                      Usa mayúsculas, números y símbolos para mayor seguridad
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={resetRecoveryForm}
                      className="flex-1 btn-secondary py-3"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={recoveryLoading || newPassword.length < 6 || newPassword !== confirmPassword}
                      className="flex-1 btn-success py-3 disabled:opacity-50"
                    >
                      {recoveryLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 spinner"></div>
                          Guardando...
                        </span>
                      ) : (
                        'Cambiar Contraseña'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
