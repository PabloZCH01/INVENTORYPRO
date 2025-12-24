import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiX, FiCamera, FiMaximize2, FiZap } from 'react-icons/fi'
import { Html5Qrcode } from 'html5-qrcode'
import { useTheme } from '../../context/ThemeContext'

export default function BarcodeScanner({ isOpen, onClose, onScan }) {
  const { isDark } = useTheme()
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState(null)
  const [cameras, setCameras] = useState([])
  const [selectedCamera, setSelectedCamera] = useState(null)
  const scannerRef = useRef(null)
  const html5QrCodeRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      // Obtener lista de cámaras disponibles
      Html5Qrcode.getCameras()
        .then(devices => {
          if (devices && devices.length) {
            setCameras(devices)
            // Preferir cámara trasera
            const backCamera = devices.find(d => 
              d.label.toLowerCase().includes('back') || 
              d.label.toLowerCase().includes('rear') ||
              d.label.toLowerCase().includes('trasera')
            )
            setSelectedCamera(backCamera?.id || devices[0].id)
          } else {
            setError('No se encontraron cámaras disponibles')
          }
        })
        .catch(err => {
          console.error('Error getting cameras:', err)
          setError('Error al acceder a las cámaras. Verifica los permisos.')
        })
    }

    return () => {
      stopScanning()
    }
  }, [isOpen])

  useEffect(() => {
    if (selectedCamera && isOpen && !isScanning) {
      startScanning()
    }
  }, [selectedCamera, isOpen])

  const startScanning = async () => {
    if (!selectedCamera || isScanning) return

    try {
      setError(null)
      
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode('barcode-reader')
      }

      await html5QrCodeRef.current.start(
        selectedCamera,
        {
          fps: 10,
          qrbox: { width: 250, height: 150 },
          aspectRatio: 1.777778
        },
        (decodedText, decodedResult) => {
          // Código escaneado exitosamente
          console.log('Barcode scanned:', decodedText)
          onScan(decodedText)
          stopScanning()
          onClose()
        },
        (errorMessage) => {
          // Error de escaneo (ignorar, es normal mientras busca)
        }
      )
      
      setIsScanning(true)
    } catch (err) {
      console.error('Error starting scanner:', err)
      setError('Error al iniciar el escáner. Verifica los permisos de la cámara.')
    }
  }

  const stopScanning = async () => {
    if (html5QrCodeRef.current && isScanning) {
      try {
        await html5QrCodeRef.current.stop()
        setIsScanning(false)
      } catch (err) {
        console.error('Error stopping scanner:', err)
      }
    }
  }

  const handleClose = () => {
    stopScanning()
    onClose()
  }

  const handleCameraChange = (e) => {
    stopScanning().then(() => {
      setSelectedCamera(e.target.value)
    })
  }

  if (!isOpen) return null

  const overlayBg = isDark ? 'bg-black/80' : 'bg-black/70'
  const cardBg = isDark ? 'bg-dark-200' : 'bg-white'
  const textPrimary = isDark ? 'text-white' : 'text-gray-900'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const borderColor = isDark ? 'border-gray-700' : 'border-gray-200'

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`fixed inset-0 ${overlayBg} backdrop-blur-sm z-50 flex items-center justify-center p-4`}
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className={`${cardBg} rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className={`flex items-center justify-between p-4 border-b ${borderColor}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-500/20 rounded-xl flex items-center justify-center">
                <FiCamera className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <h3 className={`font-semibold ${textPrimary}`}>Escanear Código de Barras</h3>
                <p className={`text-sm ${textSecondary}`}>Apunta la cámara al código</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className={`p-2 rounded-lg ${isDark ? 'hover:bg-dark-300' : 'hover:bg-gray-100'} transition-colors`}
            >
              <FiX className={`w-5 h-5 ${textSecondary}`} />
            </button>
          </div>

          {/* Camera Selection */}
          {cameras.length > 1 && (
            <div className={`px-4 py-3 border-b ${borderColor}`}>
              <select
                value={selectedCamera || ''}
                onChange={handleCameraChange}
                className={`w-full px-3 py-2 rounded-lg border ${
                  isDark 
                    ? 'bg-dark-300 border-gray-700 text-white' 
                    : 'bg-gray-50 border-gray-300 text-gray-900'
                }`}
              >
                {cameras.map(camera => (
                  <option key={camera.id} value={camera.id}>
                    {camera.label || `Cámara ${camera.id}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Scanner Area */}
          <div className="p-4">
            <div className="relative rounded-xl overflow-hidden bg-black">
              {/* Scanner Container */}
              <div 
                id="barcode-reader" 
                ref={scannerRef}
                className="w-full"
                style={{ minHeight: '300px' }}
              />

              {/* Scanning Overlay */}
              {isScanning && (
                <div className="absolute inset-0 pointer-events-none">
                  {/* Corner Markers */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-40">
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-500 rounded-tl-lg" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-500 rounded-tr-lg" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-500 rounded-bl-lg" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-500 rounded-br-lg" />
                    
                    {/* Scanning Line Animation */}
                    <motion.div
                      className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary-500 to-transparent"
                      initial={{ top: 0 }}
                      animate={{ top: '100%' }}
                      transition={{ 
                        duration: 2, 
                        repeat: Infinity, 
                        ease: 'linear' 
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                  <div className="text-center p-6">
                    <FiCamera className="w-12 h-12 text-red-400 mx-auto mb-3" />
                    <p className="text-white mb-2">Error de Cámara</p>
                    <p className="text-gray-400 text-sm">{error}</p>
                    <button
                      onClick={startScanning}
                      className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      Reintentar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Instructions */}
            <div className={`mt-4 p-4 rounded-xl ${isDark ? 'bg-dark-300' : 'bg-gray-100'}`}>
              <div className="flex items-start gap-3">
                <FiZap className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className={`font-medium ${textPrimary}`}>Consejos para escanear</p>
                  <ul className={`text-sm ${textSecondary} mt-1 space-y-1`}>
                    <li>• Asegúrate de tener buena iluminación</li>
                    <li>• Mantén el código centrado en el recuadro</li>
                    <li>• Mantén la cámara estable a 15-30cm del código</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`p-4 border-t ${borderColor} flex justify-end gap-3`}>
            <button
              onClick={handleClose}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
