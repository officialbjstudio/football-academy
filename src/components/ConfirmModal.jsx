import { Trash2, X } from 'lucide-react'

export default function ConfirmModal({
  open,
  title = 'Konfirmasi Hapus',
  message = 'Apakah Anda yakin ingin menghapus data ini?',
  confirmText = 'Ya, Hapus',
  cancelText = 'Batal',
  loading = false,
  onConfirm,
  onCancel
}) {
  if (!open) return null

  return (
    <>
      <style>{`
        @keyframes confirmPopIn {
          0% {
            opacity: 0;
            transform: scale(0.92) translateY(8px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .confirm-card-in {
          animation: confirmPopIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <div
        onClick={!loading ? onCancel : undefined}
        className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-[4px] flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="confirm-card-in relative w-full max-w-[340px] bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.2)] border border-slate-100 overflow-hidden"
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="absolute top-3.5 right-3.5 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
            aria-label="Tutup"
          >
            <X size={16} />
          </button>

          <div className="px-6 pt-7 pb-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={26} strokeWidth={2.2} />
            </div>

            <p className="text-[10px] font-bold uppercase tracking-widest text-rose-600 mb-1">
              Peringatan
            </p>
            <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed break-words">
              {message}
            </p>

            <div className="grid grid-cols-2 gap-2.5 mt-6">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer disabled:opacity-50"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className="py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Menghapus...' : confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}