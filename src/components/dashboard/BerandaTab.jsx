import { useMemo } from 'react'
import {
  Users,
  QrCode,
  UserCheck,
  FileText,
  UserX,
  Clock,
  Tag,
  CheckCircle2,
  ArrowRight,
  Trophy
} from 'lucide-react'

const AVATAR_COLORS = [
  'bg-[#00AA5B] text-white',
  'bg-blue-600 text-white',
  'bg-violet-600 text-white',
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
  if (k.includes('15')) return 'bg-indigo-600 text-white'
  if (k.includes('18')) return 'bg-purple-600 text-white'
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

export default function BerandaTab({
  siswaList = [],
  rekapList = [],
  onNavigate,
  session
}) {
  const email = session?.user?.email || ''
  const namaPelatih = email ? email.split('@')[0] : 'Pelatih'

  // Gunakan waktu lokal perangkat (WIB) agar tidak selisih 7 jam seperti UTC/toISOString()
  const now = new Date()
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-')

  const tanggalHariIni = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  const absenHariIni = useMemo(() => {
    return rekapList.filter((item) => {
      const tgl = String(item.tanggal || '').slice(0, 10)
      return tgl === today
    })
  }, [rekapList, today])

  const statistikHariIni = useMemo(() => {
    let hadir = 0
    let izin = 0
    let alpa = 0

    absenHariIni.forEach((item) => {
      const status = String(item.status || item.keterangan || 'hadir').toLowerCase()
      if (status.includes('izin') || status.includes('sakit')) {
        izin += 1
      } else if (status.includes('alpa') || status.includes('alpha') || status.includes('tidak')) {
        alpa += 1
      } else {
        hadir += 1
      }
    })

    return { hadir, izin, alpa }
  }, [absenHariIni])

  const hadirHariIni = useMemo(() => {
    return absenHariIni.filter((item) => {
      const status = String(item.status || item.keterangan || 'hadir').toLowerCase()
      return !status.includes('izin') && !status.includes('sakit') && !status.includes('alpa') && !status.includes('alpha') && !status.includes('tidak')
    })
  }, [absenHariIni])

  const shortcutMenus = [
    { id: 'siswa', label: 'Data Siswa', img: '/icons/siswa.png', bg: 'bg-blue-50 border-blue-100' },
    { id: 'scan', label: 'Scan QR', img: '/icons/scan.png', bg: 'bg-emerald-50 border-emerald-100' },
    { id: 'rekap', label: 'Rekap', img: '/icons/rekap.png', bg: 'bg-indigo-50 border-indigo-100' },
    { id: 'jadwal', label: 'Jadwal', img: '/icons/jadwal.png', bg: 'bg-amber-50 border-amber-100' },
    { id: 'program', label: 'Program', img: '/icons/program.png', bg: 'bg-lime-50 border-lime-100' },
    { id: 'formasi', label: 'Formasi Tim', img: '/icons/formasi.png', bg: 'bg-green-50 border-green-100' },
    { id: 'evaluasi', label: 'Evaluasi', img: '/icons/evaluasi.png', bg: 'bg-orange-50 border-orange-100' },
    { id: 'iuran', label: 'Iuran SPP', img: '/icons/iuran.png', bg: 'bg-teal-50 border-teal-100' },
    { id: 'kartu', label: 'Cetak Kartu', img: '/icons/kartu.png', bg: 'bg-purple-50 border-purple-100' },
    { id: 'master', label: 'Master Data', img: '/icons/master.png', bg: 'bg-cyan-50 border-cyan-100' },
    { id: 'laporan', label: 'Laporan', img: '/icons/laporan.png', bg: 'bg-rose-50 border-rose-100' },
    { id: 'pengaturan', label: 'Identitas', img: '/icons/pengaturan.png', bg: 'bg-slate-100 border-slate-200' }
  ]

  return (
    <div className="space-y-4">
      {/* Banner Utama Hijau Solid */}
      <div className="bg-[#00AA5B] rounded-xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
        <Trophy
          size={110}
          className="absolute -right-4 -bottom-6 text-white/10 -rotate-12 pointer-events-none"
        />
        <div className="flex items-center gap-3.5 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-white text-[#00AA5B] flex items-center justify-center shrink-0">
            <Trophy size={24} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-white/85 uppercase tracking-wider">
              {tanggalHariIni}
            </p>
            <h2 className="text-base sm:text-lg font-extrabold leading-tight capitalize mt-0.5">
              Halo, Coach {namaPelatih}!
            </h2>
            <p className="text-xs text-white/90 mt-0.5">
              Siap kelola absensi latihan sepak bola hari ini?
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate && onNavigate('scan')}
          className="relative z-10 inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F0F3F7] text-[#00AA5B] text-xs font-extrabold px-4 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <QrCode size={16} />
          <span>Scan QR Sekarang</span>
        </button>
      </div>

      {/* 4 Card Ringkasan Berwarna dengan Watermark Ikon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="relative overflow-hidden bg-blue-600 rounded-xl p-3.5 text-white shadow-sm flex items-center gap-3">
          <Users
            size={64}
            className="absolute -right-3 -bottom-3 text-white/15 -rotate-12 pointer-events-none"
          />
          <div className="relative z-10 w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div className="relative z-10 min-w-0">
            <p className="text-[11px] font-semibold text-white/85 leading-tight truncate">
              Total Siswa
            </p>
            <p className="text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {siswaList.length}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[#00AA5B] rounded-xl p-3.5 text-white shadow-sm flex items-center gap-3">
          <UserCheck
            size={64}
            className="absolute -right-3 -bottom-3 text-white/15 -rotate-12 pointer-events-none"
          />
          <div className="relative z-10 w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <UserCheck size={20} />
          </div>
          <div className="relative z-10 min-w-0">
            <p className="text-[11px] font-semibold text-white/85 leading-tight truncate">
              Hadir
            </p>
            <p className="text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {statistikHariIni.hadir}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-amber-500 rounded-xl p-3.5 text-white shadow-sm flex items-center gap-3">
          <FileText
            size={64}
            className="absolute -right-3 -bottom-3 text-white/15 -rotate-12 pointer-events-none"
          />
          <div className="relative z-10 w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <FileText size={20} />
          </div>
          <div className="relative z-10 min-w-0">
            <p className="text-[11px] font-semibold text-white/85 leading-tight truncate">
              Izin
            </p>
            <p className="text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {statistikHariIni.izin}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-rose-600 rounded-xl p-3.5 text-white shadow-sm flex items-center gap-3">
          <UserX
            size={64}
            className="absolute -right-3 -bottom-3 text-white/15 -rotate-12 pointer-events-none"
          />
          <div className="relative z-10 w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <UserX size={20} />
          </div>
          <div className="relative z-10 min-w-0">
            <p className="text-[11px] font-semibold text-white/85 leading-tight truncate">
              Alpa
            </p>
            <p className="text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {statistikHariIni.alpa}
            </p>
          </div>
        </div>
      </div>

      {/* Menu Akses Cepat (Ikon 3D dengan Background Pastel) */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#212121]">Akses Cepat</h3>
          <span className="text-[11px] font-bold text-[#6D7588]">
            {shortcutMenus.length} Layanan
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {shortcutMenus.map((menu) => (
            <button
              key={menu.id}
              onClick={() => onNavigate && onNavigate(menu.id)}
              className="flex flex-col items-center gap-1.5 p-1 rounded-xl hover:bg-[#F8FAFC] active:scale-95 transition cursor-pointer"
            >
              <div
                className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl border flex items-center justify-center p-1.5 shrink-0 ${menu.bg}`}
              >
                <img
                  src={menu.img}
                  alt={menu.label}
                  className="w-full h-full object-contain drop-shadow-sm"
                />
              </div>
              <span className="text-[11px] font-bold text-[#212121] text-center leading-tight">
                {menu.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Kehadiran Terbaru Hari Ini */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#F0F3F7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-[#212121]">
              Hadir Hari Ini
            </h3>
            <span className="text-[10px] font-bold bg-[#00AA5B] text-white px-2 py-0.5 rounded-full">
              {hadirHariIni.length}
            </span>
          </div>
          <button
            onClick={() => onNavigate && onNavigate('rekap')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#00AA5B] hover:underline cursor-pointer"
          >
            <span>Lihat Semua</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {hadirHariIni.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2">
              <QrCode size={22} />
            </div>
            <p className="text-xs font-bold text-[#212121]">
              Belum ada absensi hari ini
            </p>
            <p className="text-[11px] text-[#6D7588] mt-0.5">
              Tekan tombol Scan QR Sekarang untuk mulai absensi latihan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F0F3F7]">
            {hadirHariIni.slice(0, 5).map((item) => {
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
                      <p className="text-sm font-extrabold text-[#212121] truncate">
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
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#212121] text-white px-2 py-0.5 rounded-md">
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