import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { supabase } from '../../supabaseClient'
import { Html5Qrcode } from 'html5-qrcode'
import {
  QrCode,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertCircle,
  Users,
  Clock,
  Tag,
  Search,
  UserCheck,
  Keyboard,
  X
} from 'lucide-react'

const AVATAR_COLORS = [
  'bg-[#00AA5B] text-white',
  'bg-blue-600 text-white',
  'bg-teal-600 text-white',
  'bg-amber-500 text-white',
  'bg-rose-600 text-white',
  'bg-cyan-600 text-white'
]

const getAvatarColor = (name = '') => {
  const index = (name.charCodeAt(0) || 0) % AVATAR_COLORS.length
  return AVATAR_COLORS[index]
}

const getKategoriBadgeStyle = (kat = '') => {
  const k = kat.toLowerCase()
  if (k.includes('7') || k.includes('8')) return 'bg-sky-600 text-white'
  if (k.includes('10')) return 'bg-[#00AA5B] text-white'
  if (k.includes('12')) return 'bg-teal-600 text-white'
  if (k.includes('15')) return 'bg-cyan-600 text-white'
  if (k.includes('18')) return 'bg-blue-600 text-white'
  if (k === 'senior') return 'bg-amber-500 text-white'
  return 'bg-slate-600 text-white'
}

const formatJam = (createdAt) => {
  if (!createdAt) return '-'
  const date = new Date(createdAt)
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getLocalToday = () => {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-')
}

// Efek suara menggunakan Web Audio API (tanpa perlu file mp3)
const playSound = (type) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()

    const playTone = (freq, startOffset, duration, waveType = 'sine', gainVal = 0.25) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = waveType
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset)
      gain.gain.setValueAtTime(gainVal, ctx.currentTime + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + startOffset)
      osc.stop(ctx.currentTime + startOffset + duration)
    }

    if (type === 'success') {
      // Nada naik ceria: Ding-Dong
      playTone(587.33, 0, 0.14, 'sine', 0.3) // D5
      playTone(880, 0.13, 0.22, 'sine', 0.3) // A5
    } else if (type === 'info') {
      // Sudah absen: Bip-Bip datar
      playTone(440, 0, 0.1, 'triangle', 0.25)
      playTone(440, 0.14, 0.1, 'triangle', 0.25)
    } else {
      // Gagal / QR tidak dikenal: Buzz rendah
      playTone(220, 0, 0.25, 'sawtooth', 0.18)
      playTone(170, 0.15, 0.25, 'sawtooth', 0.18)
    }

    // Tutup context setelah suara selesai
    setTimeout(() => {
      if (ctx.state !== 'closed') ctx.close().catch(() => {})
    }, 800)
  } catch {
    // Abaikan jika browser/perangkat memblokir audio otomatis
  }
}

export default function ScannerTab({ siswaList = [], rekapList = [], onRefresh }) {
  const [mode, setMode] = useState('camera') // 'camera' | 'manual'
  const [isScanning, setIsScanning] = useState(false)
  const [kodeInput, setKodeInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [notif, setNotif] = useState(null) // { type, title, message, time, kategori }

  // State internal cadangan
  const [localSiswa, setLocalSiswa] = useState([])
  const [localRekap, setLocalRekap] = useState([])

  const scannerRef = useRef(null)
  const lastScanRef = useRef({ code: '', time: 0 })
  const notifTimerRef = useRef(null)
  const today = getLocalToday()

  const fetchLocalData = useCallback(async () => {
    const [siswaRes, absenRes] = await Promise.all([
      supabase.from('siswa').select('*').order('nama', { ascending: true }),
      supabase
        .from('absensi')
        .select('*, siswa(id, nama, kategori, kode_qr)')
        .eq('tanggal', today)
        .order('created_at', { ascending: false })
    ])

    if (!siswaRes.error && siswaRes.data) {
      setLocalSiswa(siswaRes.data)
    }
    if (!absenRes.error && absenRes.data) {
      setLocalRekap(absenRes.data)
    }
  }, [today])

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      const [siswaRes, absenRes] = await Promise.all([
        supabase.from('siswa').select('*').order('nama', { ascending: true }),
        supabase
          .from('absensi')
          .select('*, siswa(id, nama, kategori, kode_qr)')
          .eq('tanggal', today)
          .order('created_at', { ascending: false })
      ])

      if (!isMounted) return
      if (!siswaRes.error && siswaRes.data) {
        setLocalSiswa(siswaRes.data)
      }
      if (!absenRes.error && absenRes.data) {
        setLocalRekap(absenRes.data)
      }
    }

    loadInitial()

    return () => {
      isMounted = false
    }
  }, [today])

  const activeSiswaList = siswaList.length > 0 ? siswaList : localSiswa

  const hadirHariIni = useMemo(() => {
    const fromProps = rekapList.filter(
      (item) => String(item.tanggal || '').slice(0, 10) === today
    )
    return fromProps.length > 0 ? fromProps : localRekap
  }, [rekapList, localRekap, today])

  const closeNotif = () => {
    if (notifTimerRef.current) clearTimeout(notifTimerRef.current)
    setNotif(null)
  }

  const showNotif = (type, title, message, kategori = '') => {
    playSound(type)
    if (notifTimerRef.current) clearTimeout(notifTimerRef.current)
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    })
    setNotif({ type, title, message, time: nowTime, kategori })
    notifTimerRef.current = setTimeout(() => {
      setNotif(null)
    }, 3500)
  }

  useEffect(() => {
    return () => {
      if (notifTimerRef.current) clearTimeout(notifTimerRef.current)
    }
  }, [])

  const prosesAbsen = async (rawCode) => {
    const code = (rawCode || '').trim()
    if (!code) return

    // Cegah double scan beruntun dari kamera dalam 4 detik
    const now = Date.now()
    if (lastScanRef.current.code === code && now - lastScanRef.current.time < 4000) {
      return
    }
    lastScanRef.current = { code, time: now }

    let siswa = activeSiswaList.find(
      (s) => s.kode_qr?.trim().toLowerCase() === code.toLowerCase() || String(s.id) === code
    )

    if (!siswa) {
      const { data, error: fetchErr } = await supabase
        .from('siswa')
        .select('*')
        .ilike('kode_qr', code)
        .maybeSingle()

      if (!fetchErr && data) {
        siswa = data
      }
    }

    if (!siswa) {
      showNotif(
        'error',
        'QR Tidak Dikenal',
        `Kode "${code}" tidak ditemukan di data siswa.`
      )
      return
    }

    const dataSudahAbsen = hadirHariIni.find((r) => r.siswa_id === siswa.id)
    if (dataSudahAbsen) {
      const jamTadi = formatJam(dataSudahAbsen.created_at)
      showNotif(
        'info',
        'Sudah Tercatat Hadir',
        `${siswa.nama} sudah absen pukul ${jamTadi} WIB.`,
        siswa.kategori
      )
      return
    }

    setLoading(true)
    const { error } = await supabase.from('absensi').insert([
      {
        siswa_id: siswa.id,
        tanggal: today,
        status_hadir: 'Hadir'
      }
    ])
    setLoading(false)

    if (error) {
      showNotif('error', 'Gagal Menyimpan', error.message)
      return
    }

    setKodeInput('')
    showNotif('success', 'Berhasil Hadir!', siswa.nama, siswa.kategori)
    fetchLocalData()
    if (onRefresh) onRefresh()
  }

  const stopCamera = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop()
      } catch {
        // Abaikan jika kamera sudah berhenti
      }
    }
    setIsScanning(false)
  }

  const startCamera = async () => {
    closeNotif()
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader-box')
      }
      await scannerRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          prosesAbsen(decodedText)
        },
        () => {}
      )
      setIsScanning(true)
    } catch {
      showNotif(
        'error',
        'Kamera Terblokir',
        'Izinkan akses kamera di aplikasi atau gunakan mode Manual.'
      )
      setIsScanning(false)
    }
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {})
      }
    }
  }, [])

  const handleManualSubmit = (e) => {
    e.preventDefault()
    if (!kodeInput.trim()) return
    prosesAbsen(kodeInput)
  }

  const notifTheme =
    notif?.type === 'success'
      ? {
          wrap: 'border-[#00AA5B] bg-white',
          iconBg: 'bg-[#00AA5B]',
          titleColor: 'text-[#008748]',
          bar: 'bg-[#00AA5B]'
        }
      : notif?.type === 'info'
        ? {
            wrap: 'border-blue-600 bg-white',
            iconBg: 'bg-blue-600',
            titleColor: 'text-blue-700',
            bar: 'bg-blue-600'
          }
        : {
            wrap: 'border-rose-600 bg-white',
            iconBg: 'bg-rose-600',
            titleColor: 'text-rose-700',
            bar: 'bg-rose-600'
          }

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes slideDown {
          0% { opacity: 0; transform: translateY(-16px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes shrinkBar {
          from { width: 100%; }
          to { width: 0%; }
        }
        .animate-slide-down {
          animation: slideDown 0.22s ease-out forwards;
        }
        .animate-shrink-bar {
          animation: shrinkBar 3.5s linear forwards;
        }
      `}</style>

      {/* Toast Notifikasi Atas (Tidak Menutupi Kamera) */}
      {notif && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm">
          <div
            className={`animate-slide-down rounded-2xl border-l-4 shadow-xl overflow-hidden ${notifTheme.wrap}`}
          >
            <div className="p-3.5 flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${notifTheme.iconBg}`}
              >
                {notif.type === 'success' ? (
                  <CheckCircle2 size={22} />
                ) : notif.type === 'info' ? (
                  <UserCheck size={20} />
                ) : (
                  <AlertCircle size={20} />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className={`text-xs font-extrabold leading-tight ${notifTheme.titleColor}`}>
                  {notif.title}
                </p>
                <p className="text-sm font-bold text-[#1F2937] truncate mt-0.5">
                  {notif.message}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  {notif.kategori && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#F0F3F7] text-[#374151] px-2 py-0.5 rounded-full">
                      <Tag size={9} /> {notif.kategori}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#6D7588]">
                    <Clock size={9} /> {notif.time} WIB
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeNotif}
                className="p-1.5 text-[#9FA6B2] hover:text-[#1F2937] rounded-lg cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="h-1 w-full bg-[#F0F3F7]">
              <div className={`h-full animate-shrink-bar ${notifTheme.bar}`} />
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <QrCode size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#1F2937]">
                Scan QR Absensi
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <Camera size={10} /> Live
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Arahkan kamera ke kartu QR siswa atau ketik kode manual.
            </p>
          </div>
        </div>

        {/* Toggle Mode Kamera / Manual */}
        <div className="flex items-center gap-1.5 bg-[#F0F3F7] p-1 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              mode === 'camera'
                ? 'bg-[#00AA5B] text-white'
                : 'text-[#6D7588] hover:text-[#1F2937]'
            }`}
          >
            <Camera size={14} />
            <span>Kamera</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera()
              setMode('manual')
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              mode === 'manual'
                ? 'bg-slate-800 text-white'
                : 'text-[#6D7588] hover:text-[#1F2937]'
            }`}
          >
            <Keyboard size={14} />
            <span>Manual</span>
          </button>
        </div>
      </div>

      {/* 3 Ringkasan Mini */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Total Siswa
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#1F2937] leading-tight tabular-nums mt-0.5">
              {activeSiswaList.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <UserCheck size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Hadir
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#00AA5B] leading-tight tabular-nums mt-0.5">
              {hadirHariIni.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${
              isScanning ? 'bg-[#00AA5B]' : 'bg-amber-500'
            }`}
          >
            <QrCode size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Status
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-[#1F2937] leading-tight mt-1">
              {isScanning ? 'Aktif' : 'Siap'}
            </p>
          </div>
        </div>
      </div>

      {/* Area Scanner Kamera */}
      {mode === 'camera' ? (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 flex flex-col items-center gap-4">
          <div className="w-full max-w-sm bg-slate-900 rounded-2xl overflow-hidden border-2 border-[#E5E7E9] relative min-h-[260px] flex items-center justify-center">
            <div id="qr-reader-box" className="w-full" />
            {!isScanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center bg-slate-900">
                <div className="w-14 h-14 rounded-2xl bg-[#00AA5B] text-white flex items-center justify-center mb-3">
                  <QrCode size={28} />
                </div>
                <p className="text-sm font-extrabold">Kamera Belum Aktif</p>
                <p className="text-xs text-white/70 mt-1">
                  Tekan tombol di bawah untuk mulai memindai kartu QR siswa.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isScanning ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-2 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
              >
                <Camera size={16} />
                <span>Mulai Kamera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
              >
                <CameraOff size={16} />
                <span>Matikan Kamera</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleManualSubmit}
          className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F0F3F7]">
            <div className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
              <Keyboard size={17} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1F2937]">
                Absen Manual via Kode QR
              </h3>
              <p className="text-[11px] text-[#6D7588]">
                Cocok saat menggunakan barcode scanner atau laptop tanpa kamera.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                size={16}
                className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                placeholder="Ketik kode QR siswa (contoh: FUT-1234)..."
                value={kodeInput}
                onChange={(e) => setKodeInput(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-semibold text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={loading || !kodeInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer shrink-0"
            >
              <CheckCircle2 size={15} />
              <span>{loading ? 'Menyimpan...' : 'Catat Hadir'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Daftar Hadir Hari Ini */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#F0F3F7] flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#1F2937]">
            Daftar Hadir Hari Ini
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
            {hadirHariIni.length} Siswa
          </span>
        </div>

        {hadirHariIni.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-xs font-bold text-[#1F2937]">Belum ada siswa yang scan hari ini</p>
            <p className="text-[11px] text-[#6D7588] mt-0.5">
              Hasil scan akan langsung muncul di sini secara otomatis.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F0F3F7]">
            {hadirHariIni.map((item) => {
              const nama = item.siswa?.nama || 'Siswa Tidak Dikenal'
              const kategori = item.siswa?.kategori || '-'
              const kodeQr = item.siswa?.kode_qr || '-'

              return (
                <div
                  key={item.id}
                  className="p-3.5 flex items-center justify-between gap-2.5 hover:bg-[#F8FAFC] transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm uppercase shrink-0 ${getAvatarColor(
                        nama
                      )}`}
                    >
                      {nama.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-[#1F2937] truncate">
                        {nama}
                      </p>
                      <div className="flex items-center flex-wrap gap-1 mt-1">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getKategoriBadgeStyle(
                            kategori
                          )}`}
                        >
                          <Tag size={9} /> {kategori}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-slate-800 text-white px-2 py-0.5 rounded-md">
                          <QrCode size={9} /> {kodeQr}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-1 rounded-lg">
                      <CheckCircle2 size={11} /> Hadir
                    </span>
                    <p className="text-[10px] font-medium text-[#6D7588] mt-1 flex items-center justify-end gap-1">
                      <Clock size={10} className="text-blue-600" />
                      {formatJam(item.created_at)} WIB
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}