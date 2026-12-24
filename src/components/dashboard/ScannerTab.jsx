import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../supabaseClient'
import { Html5Qrcode } from 'html5-qrcode'
import { CheckCircle, AlertTriangle, XCircle, Camera, RefreshCw } from 'lucide-react'

export default function ScannerTab({ session, onScanComplete }) {
  const [scanResult, setScanResult] = useState(null)
  const [cameraError, setCameraError] = useState('')
  const [isStarting, setIsStarting] = useState(true)
  const isProcessing = useRef(false)
  const html5QrCodeRef = useRef(null)

  useEffect(() => {
    if (!session) return

    let isMounted = true
    const html5QrCode = new Html5Qrcode('reader')
    html5QrCodeRef.current = html5QrCode

    async function startCamera() {
      setIsStarting(true)
      setCameraError('')
      try {
        await html5QrCode.start(
          { facingMode: 'environment' }, // Otomatis pakai kamera belakang di HP
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
            aspectRatio: 1.0
          },
          onScanSuccess,
          () => {}
        )
        if (isMounted) setIsStarting(false)
      } catch {
        if (isMounted) {
          setIsStarting(false)
          setCameraError(
            'Kamera belum diizinkan atau tidak terdeteksi. Pastikan izin kamera sudah aktif di browser.'
          )
        }
      }
    }

    async function onScanSuccess(decodedText) {
      if (isProcessing.current) return
      isProcessing.current = true

      const { data: siswa, error: errSiswa } = await supabase
        .from('siswa')
        .select('*')
        .eq('kode_qr', decodedText.trim().toUpperCase())
        .single()

      if (errSiswa || !siswa) {
        tampilkanNotif('error', 'QR Tidak Dikenal', `Kode "${decodedText}" tidak terdaftar.`)
        return
      }

      const now = new Date()
      const jam = now.getHours()
      const menit = now.getMinutes()
      const statusHadir = jam > 16 || (jam === 16 && menit > 15) ? 'Terlambat' : 'Hadir'

      const { error: errAbsen } = await supabase.from('absensi').insert([
        {
          siswa_id: siswa.id,
          status_hadir: statusHadir,
          pelatih: session.user.email
        }
      ])

      if (errAbsen) {
        if (errAbsen.code === '23505') {
          tampilkanNotif(
            'warn',
            'Sudah Absen!',
            `${siswa.nama} (${siswa.kategori}) sudah tercatat hari ini.`
          )
        } else {
          tampilkanNotif('error', 'Gagal Menyimpan', errAbsen.message)
        }
        return
      }

      if (siswa.sisa_kuota > 0) {
        await supabase
          .from('siswa')
          .update({ sisa_kuota: siswa.sisa_kuota - 1 })
          .eq('id', siswa.id)
      }

      tampilkanNotif(
        'success',
        `${statusHadir} — ${siswa.nama}`,
        `Kategori: ${siswa.kategori} • Sisa kuota: ${Math.max(0, siswa.sisa_kuota - 1)}x`
      )

      onScanComplete()
    }

    function tampilkanNotif(type, title, desc) {
      setScanResult({ type, title, desc })
      setTimeout(() => {
        setScanResult(null)
        isProcessing.current = false
      }, 2800)
    }

    // Beri sedikit jeda agar div #reader siap
    const timer = setTimeout(startCamera, 150)

    return () => {
      isMounted = false
      clearTimeout(timer)
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current
          .stop()
          .then(() => html5QrCodeRef.current.clear())
          .catch(() => {})
      }
    }
  }, [session, onScanComplete])

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-3 shadow-sm border border-slate-100 overflow-hidden relative">
        {/* Tempat Video Kamera */}
        <div
          id="reader"
          className="rounded-2xl overflow-hidden bg-slate-900 min-h-[280px] flex items-center justify-center"
        ></div>

        {/* Loading saat kamera baru dibuka */}
        {isStarting && !cameraError && (
          <div className="absolute inset-3 rounded-2xl bg-slate-900/90 text-white flex flex-col items-center justify-center gap-2">
            <Camera size={28} className="animate-pulse text-emerald-400" />
            <p className="text-xs font-medium">Membuka kamera...</p>
          </div>
        )}

        {/* Pesan kalau kamera ditolak / error */}
        {cameraError && (
          <div className="absolute inset-3 rounded-2xl bg-slate-50 border border-slate-200 p-5 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
              <Camera size={24} />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{cameraError}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              <RefreshCw size={14} /> Muat Ulang
            </button>
          </div>
        )}
      </div>

      {/* Notifikasi Hasil Scan */}
      {scanResult && (
        <div
          className={`p-4 rounded-2xl shadow-lg flex items-start gap-3 text-white ${
            scanResult.type === 'success'
              ? 'bg-emerald-600'
              : scanResult.type === 'warn'
              ? 'bg-amber-500'
              : 'bg-red-500'
          }`}
        >
          {scanResult.type === 'success' && <CheckCircle className="shrink-0 mt-0.5" size={20} />}
          {scanResult.type === 'warn' && <AlertTriangle className="shrink-0 mt-0.5" size={20} />}
          {scanResult.type === 'error' && <XCircle className="shrink-0 mt-0.5" size={20} />}
          <div>
            <h2 className="font-bold text-sm">{scanResult.title}</h2>
            <p className="text-xs opacity-95 mt-0.5">{scanResult.desc}</p>
          </div>
        </div>
      )}

      <p className="text-center text-xs text-slate-400">
        Arahkan kamera ke QR Code pada kartu anggota siswa.
      </p>
    </div>
  )
}