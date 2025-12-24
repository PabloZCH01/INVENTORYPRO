import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiDownload, FiPrinter, FiX } from 'react-icons/fi'
import { HiOutlineQrcode } from 'react-icons/hi'
import { BiBarcode } from 'react-icons/bi'
import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'
import { useTheme } from '../../context/ThemeContext'

export default function ProductCodes({ isOpen, onClose, product }) {
  const { isDark } = useTheme()
  const [activeTab, setActiveTab] = useState('barcode')
  const [barcodeDataUrl, setBarcodeDataUrl] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const barcodeCanvasRef = useRef(null)

  // Función para generar código de barras
  const generateBarcode = useCallback(() => {
    if (product?.barcode && barcodeCanvasRef.current) {
      try {
        JsBarcode(barcodeCanvasRef.current, product.barcode, {
          format: 'CODE128',
          width: 2,
          height: 80,
          displayValue: true,
          fontSize: 16,
          margin: 10,
          background: '#ffffff',
          lineColor: '#000000'
        })
        // Convertir a data URL
        const dataUrl = barcodeCanvasRef.current.toDataURL('image/png')
        setBarcodeDataUrl(dataUrl)
      } catch (error) {
        console.error('Error generando código de barras:', error)
      }
    }
  }, [product?.barcode])

  // Generar código de barras cuando se abre el modal (sin importar la pestaña)
  useEffect(() => {
    if (isOpen && product?.barcode) {
      // Pequeño delay para asegurar que el canvas está montado
      const timer = setTimeout(() => {
        generateBarcode()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isOpen, product?.barcode, generateBarcode])

  // Limpiar los estados cuando se cierra el modal
  useEffect(() => {
    if (!isOpen) {
      setBarcodeDataUrl('')
      setQrDataUrl('')
      setActiveTab('barcode')
    }
  }, [isOpen])

  // Generar código QR
  useEffect(() => {
    if (isOpen && product) {
      const qrData = JSON.stringify({
        code: product.code,
        barcode: product.barcode,
        name: product.name,
        brand: product.brand,
        price: product.salePrice
      })
      
      QRCode.toDataURL(qrData, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error('Error generando QR:', err))
    }
  }, [isOpen, product])

  // Descargar imagen
  const handleDownload = (type) => {
    const dataUrl = type === 'barcode' ? barcodeDataUrl : qrDataUrl
    if (!dataUrl) return

    const link = document.createElement('a')
    link.download = `${product.code}_${type}.png`
    link.href = dataUrl
    link.click()
  }

  // Imprimir código
  const handlePrint = (type) => {
    const dataUrl = type === 'barcode' ? barcodeDataUrl : qrDataUrl
    if (!dataUrl) return

    const printWindow = window.open('', '_blank')
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${type === 'barcode' ? 'Código de Barras' : 'Código QR'} - ${product.name}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              padding: 20px;
              font-family: Arial, sans-serif;
              background: white;
            }
            .container {
              text-align: center;
              padding: 30px;
              border: 2px dashed #ccc;
              border-radius: 10px;
            }
            h1 {
              margin: 0 0 10px 0;
              font-size: 24px;
              color: #333;
            }
            p {
              margin: 5px 0;
              color: #666;
            }
            .code-image {
              margin: 20px 0;
            }
            .price {
              font-size: 28px;
              font-weight: bold;
              color: #10b981;
              margin-top: 15px;
            }
            @media print {
              .container {
                border: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>${product.name}</h1>
            <p>Código: ${product.code}</p>
            ${product.brand ? `<p>Marca: ${product.brand}</p>` : ''}
            <div class="code-image">
              <img src="${dataUrl}" alt="${type === 'barcode' ? 'Código de Barras' : 'Código QR'}" />
            </div>
            <p class="price">$${product.salePrice?.toLocaleString() || '0.00'}</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // Estilos
  const bgMain = isDark ? 'bg-dark-300' : 'bg-white'
  const bgSecondary = isDark ? 'bg-dark-400' : 'bg-gray-100'
  const textPrimary = isDark ? 'text-white' : 'text-gray-900'
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-600'
  const borderColor = isDark ? 'border-gray-700' : 'border-gray-200'

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg rounded-2xl shadow-2xl ${bgMain} overflow-hidden`}
          >
            {/* Header */}
            <div className={`flex items-center justify-between p-5 border-b ${borderColor}`}>
              <div>
                <h2 className={`text-xl font-bold ${textPrimary}`}>Códigos del Producto</h2>
                <p className={`text-sm ${textSecondary}`}>{product?.name}</p>
              </div>
              <button
                onClick={onClose}
                className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-400' : 'hover:bg-gray-100'}`}
              >
                <FiX className={textSecondary} size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className={`flex border-b ${borderColor}`}>
              <button
                onClick={() => setActiveTab('barcode')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors ${
                  activeTab === 'barcode'
                    ? 'text-blue-500 border-b-2 border-blue-500 bg-blue-500/10'
                    : `${textSecondary} hover:bg-gray-500/10`
                }`}
              >
                <BiBarcode size={20} />
                Código de Barras
              </button>
              <button
                onClick={() => setActiveTab('qr')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors ${
                  activeTab === 'qr'
                    ? 'text-blue-500 border-b-2 border-blue-500 bg-blue-500/10'
                    : `${textSecondary} hover:bg-gray-500/10`
                }`}
              >
                <HiOutlineQrcode size={20} />
                Código QR
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {activeTab === 'barcode' ? (
                <div className="flex flex-col items-center gap-4">
                  <div className={`p-4 rounded-xl ${bgSecondary} w-full flex justify-center`}>
                    {/* Canvas oculto para generar el código */}
                    <canvas ref={barcodeCanvasRef} style={{ display: 'none' }} />
                    {/* Mostrar la imagen generada */}
                    {barcodeDataUrl ? (
                      <img src={barcodeDataUrl} alt="Código de Barras" style={{ maxWidth: '100%', height: 'auto' }} />
                    ) : (
                      <div className="h-24 flex items-center justify-center">
                        <span className={textSecondary}>Generando código de barras...</span>
                      </div>
                    )}
                  </div>
                  <p className={`text-center ${textSecondary} text-sm`}>
                    Código: <span className={`font-mono font-bold ${textPrimary}`}>{product?.barcode}</span>
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className={`p-4 rounded-xl ${bgSecondary} w-full flex justify-center`}>
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt="Código QR" className="w-48 h-48" />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center">
                        <span className={textSecondary}>Generando...</span>
                      </div>
                    )}
                  </div>
                  <p className={`text-center ${textSecondary} text-sm`}>
                    Escanea para ver la información del producto
                  </p>
                </div>
              )}

              {/* Información del producto */}
              <div className={`mt-4 p-4 rounded-xl ${bgSecondary}`}>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className={textSecondary}>Producto</p>
                    <p className={`font-medium ${textPrimary}`}>{product?.name}</p>
                  </div>
                  <div>
                    <p className={textSecondary}>Código</p>
                    <p className={`font-medium ${textPrimary}`}>{product?.code}</p>
                  </div>
                  {product?.brand && (
                    <div>
                      <p className={textSecondary}>Marca</p>
                      <p className={`font-medium ${textPrimary}`}>{product.brand}</p>
                    </div>
                  )}
                  <div>
                    <p className={textSecondary}>Precio</p>
                    <p className="font-medium text-emerald-400">${product?.salePrice?.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className={`flex items-center gap-3 p-5 border-t ${borderColor}`}>
              <button
                onClick={() => handleDownload(activeTab === 'barcode' ? 'barcode' : 'qr')}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors"
              >
                <FiDownload size={18} />
                Descargar
              </button>
              <button
                onClick={() => handlePrint(activeTab === 'barcode' ? 'barcode' : 'qr')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium transition-colors ${
                  isDark 
                    ? 'bg-dark-400 hover:bg-dark-500 text-white' 
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                }`}
              >
                <FiPrinter size={18} />
                Imprimir
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
