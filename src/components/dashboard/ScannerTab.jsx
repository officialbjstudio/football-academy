import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../supabaseClient'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

export default function ScannerTab({ session, onScanComplete }) {
  const [scanResult, setScanResult] = useState(null)
  const isProcessing = useRef(false)

  useEffect(() => {
    if (!session) return

    let scanner = null
    const timeoutId = setTimeout(() => {
      const readerEl = document.getElementById('reader')
      if (!readerEl) return

      readerEl.innerHTML = ''
      scanner = new Html5QrcodeScanner(
        'reader',
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          rememberLastUsedCamera: true
        },
        false
      )

      scanner.render(onScanSuccess, () => {})
    }, 150)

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
          tampilkanNotif('warn', 'Sudah Absen!', `${siswa.nama} (${siswa.kategori}) sudah tercatat hari ini.`)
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

    return () => {
      clearTimeout(timeoutId)
      if (scanner) {
        scanner.clear().catch(() => {})
      }
    }
  }, [session, onScanComplete])

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-3 shadow-sm border border-slate-100 overflow-hidden">
        <div id="reader" className="rounded-2xl overflow-hidden min-h-[260px]"></div>
      </div>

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