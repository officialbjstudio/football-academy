import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast?.message) return
    const timer = setTimeout(() => {
      onClose?.()
    }, 4000)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast?.message) return null

  const isSuccess = toast.type === 'success'

  return (
    <>
      <style>{`
        @keyframes modalIn {
          0% {
            opacity: 0;
            transform: scale(0.92) translateY(8px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes drawCircle {
          to { stroke-dashoffset: 0; }
        }
        @keyframes drawMark {
          to { stroke-dashoffset: 0; }
        }
        @keyframes barShrink {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
        .toast-card-in {
          animation: modalIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .toast-circle {
          stroke-dasharray: 150;
          stroke-dashoffset: 150;
          animation: drawCircle 0.45s cubic-bezier(0.65, 0, 0.45, 1) forwards;
        }
        .toast-mark {
          stroke-dasharray: 42;
          stroke-dashoffset: 42;
          animation: drawMark 0.3s 0.3s cubic-bezier(0.65, 0, 0.45, 1) forwards;
        }
        .toast-bar {
          transform-origin: left;
          animation: barShrink 4s linear forwards;
        }
      `}</style>

      {/* Backdrop gelap lembut + blur */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-[100] bg-black/35 backdrop-blur-[4px] flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="toast-card-in relative w-full max-w-[330px] bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-100 overflow-hidden"
        >
          {/* Tombol tutup kecil */}
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Tutup"
          >
            <X size={16} />
          </button>

          <div className="px-6 pt-7 pb-6 text-center">
            {/* Ikon SVG Check / Cross Clean */}
            <div className="w-16 h-16 mx-auto mb-4">
              <svg viewBox="0 0 52 52" className="w-full h-full">
                <circle
                  className="toast-circle"
                  cx="26"
                  cy="26"
                  r="23"
                  fill={isSuccess ? '#ECFDF5' : '#FFF1F2'}
                  stroke={isSuccess ? '#00AA5B' : '#E11D48'}
                  strokeWidth="2.8"
                />
                {isSuccess ? (
                  <path
                    className="toast-mark"
                    fill="none"
                    stroke="#00AA5B"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.5 27l6.5 6.5 14.5-14.5"
                  />
                ) : (
                  <path
                    className="toast-mark"
                    fill="none"
                    stroke="#E11D48"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    d="M18.5 18.5l15 15M33.5 18.5l-15 15"
                  />
                )}
              </svg>
            </div>

            <p
              className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${
                isSuccess ? 'text-[#00AA5B]' : 'text-rose-600'
              }`}
            >
              {isSuccess ? 'Notifikasi Berhasil' : 'Notifikasi Sistem'}
            </p>

            <h3 className="text-base font-extrabold text-slate-900">
              {isSuccess ? 'Proses Selesai!' : 'Terjadi Kesalahan'}
            </h3>

            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed break-words">
              {toast.message}
            </p>

            <p className="text-[11px] text-slate-400 mt-3">
              {isSuccess
                ? 'Perubahan sudah tersimpan dengan aman.'
                : 'Silakan periksa kembali data atau koneksi Anda.'}
            </p>

            <button
              onClick={onClose}
              className={`mt-5 w-full py-2.5 rounded-xl text-xs font-bold text-white active:scale-[0.98] transition cursor-pointer ${
                isSuccess
                  ? 'bg-[#00AA5B] hover:bg-[#009450]'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isSuccess ? 'Selesai & Tutup' : 'Oke, Mengerti'}
            </button>
          </div>

          {/* Progress bar tipis di bawah */}
          <div className="h-[3px] w-full bg-slate-100">
            <div
              className={`h-full toast-bar ${
                isSuccess ? 'bg-[#00AA5B]' : 'bg-rose-600'
              }`}
            />
          </div>
        </div>
      </div>
    </>
  )
}