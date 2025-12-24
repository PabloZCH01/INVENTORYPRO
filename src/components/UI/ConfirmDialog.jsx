import { motion, AnimatePresence } from 'framer-motion'
import { FiAlertTriangle, FiX } from 'react-icons/fi'

export default function ConfirmDialog({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = '¿Estás seguro?',
  message = 'Esta acción no se puede deshacer.',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  type = 'danger'
}) {
  const buttonColors = {
    danger: 'btn-danger',
    warning: 'btn-warning',
    success: 'btn-success',
    primary: 'btn-primary'
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-dark-300 rounded-2xl shadow-2xl border border-gray-700 max-w-md w-full p-6"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                type === 'danger' ? 'bg-red-500/20' : 
                type === 'warning' ? 'bg-amber-500/20' : 'bg-primary-500/20'
              }`}>
                <FiAlertTriangle className={`w-6 h-6 ${
                  type === 'danger' ? 'text-red-400' : 
                  type === 'warning' ? 'text-amber-400' : 'text-primary-400'
                }`} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">{title}</h3>
                <p className="text-gray-400 text-sm mt-1">{message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={onClose} className="btn-secondary">
                {cancelText}
              </button>
              <button onClick={onConfirm} className={buttonColors[type]}>
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
