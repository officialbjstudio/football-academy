import { useState, useMemo } from 'react'
import {
  BarChart3,
  Users,
  CheckCircle2,
  Calendar,
  Tag,
  Download,
  Filter,
  RotateCcw,
  Clock,
  QrCode,
  TrendingUp
} from 'lucide-react'
import { downloadLaporanCSV } from '../../utils/exportLaporanCSV'

const getKategoriBadgeStyle = (kat = '') => {
  const k = kat.toLowerCase()
  if (k.includes('7') || k.includes('8')) return 'bg-sky-600 text-white'
  if (k.includes('10')) return 'bg-[#00AA5B] text-white'
  if (k.includes('12')) return 'bg-teal-600 text-white'
  if (k.includes('15')) return 'bg-blue-600 text-white'
  if (k.includes('18')) return 'bg-cyan-600 text-white'
  if (k === 'senior') return 'bg-amber-500 text-white'
  return 'bg-slate-500 text-white'
}

const getKategoriBarColor = (kat = '') => {
  const k = kat.toLowerCase()
  if (k.includes('7') || k.includes('8')) return 'bg-sky-600'
  if (k.includes('10')) return 'bg-[#00AA5B]'
  if (k.includes('12')) return 'bg-teal-600'
  if (k.includes('15')) return 'bg-blue-600'
  if (k.includes('18')) return 'bg-cyan-600'
  if (k === 'senior') return 'bg-amber-500'
  return 'bg-slate-500'
}

const sortKategori = (list) => {
  return [...list].sort((a, b) => {
    const getOrder = (nama) => {
      const match = nama.match(/^U-(\d+)$/i)
      if (match) return parseInt(match[1], 10)
      if (nama.toLowerCase() === 'senior') return 999
      return 1000
    }
    const orderA = getOrder(a)
    const orderB = getOrder(b)
    if (orderA !== orderB) return orderA - orderB
    return a.localeCompare(b)
  })
}

const formatTanggal = (tgl) => {
  if (!tgl) return '-'
  const date = new Date(`${tgl}T00:00:00`)
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const formatJam = (createdAt) => {
  if (!createdAt) return '-'
  const date = new Date(createdAt)
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function LaporanTab({ siswaList = [], rekapList = [], onNotify }) {
  const [filterKategori, setFilterKategori] = useState('Semua')
  const today = new Date().toISOString().split('T')[0]

  const kategoriList = useMemo(() => {
    const fromSiswa = siswaList.map((s) => s.kategori).filter(Boolean)
    const fromRekap = rekapList.map((r) => r.siswa?.kategori).filter(Boolean)
    const unik = Array.from(new Set([...fromSiswa, ...fromRekap]))
    return sortKategori(unik)
  }, [siswaList, rekapList])

  const filteredSiswa = useMemo(() => {
    if (filterKategori === 'Semua') return siswaList
    return siswaList.filter((s) => s.kategori === filterKategori)
  }, [siswaList, filterKategori])

  const filteredRekap = useMemo(() => {
    if (filterKategori === 'Semua') return rekapList
    return rekapList.filter((r) => r.siswa?.kategori === filterKategori)
  }, [rekapList, filterKategori])

  const hadirHariIni = useMemo(() => {
    return filteredRekap.filter((r) => r.tanggal === today).length
  }, [filteredRekap, today])

  const ringkasanKategori = useMemo(() => {
    return kategoriList.map((kat) => {
      const jumlahSiswa = siswaList.filter((s) => s.kategori === kat).length
      const jumlahHadir = rekapList.filter((r) => r.siswa?.kategori === kat).length
      return { kategori: kat, jumlahSiswa, jumlahHadir }
    })
  }, [kategoriList, siswaList, rekapList])

  const maxHadir = useMemo(() => {
    const vals = ringkasanKategori.map((k) => k.jumlahHadir)
    return Math.max(...vals, 1)
  }, [ringkasanKategori])

  const handleExportCSV = () => {
    const res = downloadLaporanCSV({
      filteredRekap,
      filterKategori,
      totalSiswa: filteredSiswa.length,
      hadirHariIni
    })
    if (onNotify) {
      onNotify(res.ok ? 'success' : 'error', res.message)
    } else if (!res.ok) {
      alert(res.message)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <BarChart3 size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-slate-800">
                Laporan Akademi
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <TrendingUp size={10} /> Statistik
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Ringkasan jumlah siswa, kehadiran per kategori, dan ekspor data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {filterKategori !== 'Semua' && (
            <button
              onClick={() => setFilterKategori('Semua')}
              className="inline-flex items-center justify-center gap-1.5 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold px-3 py-2.5 rounded-lg transition cursor-pointer"
              title="Reset filter"
            >
              <RotateCcw size={14} />
            </button>
          )}
          <button
            onClick={handleExportCSV}
            disabled={filteredRekap.length === 0}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Download size={15} />
            <span>Unduh Excel</span>
          </button>
        </div>
      </div>

      {/* 3 Ringkasan Utama dengan Watermark Ikon */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="relative overflow-hidden bg-blue-600 text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <Users
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-blue-100 leading-tight">
              Total Siswa
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {filteredSiswa.length}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[#00AA5B] text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <CheckCircle2
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-emerald-50 leading-tight">
              Kehadiran
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {filteredRekap.length}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-amber-500 text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <Calendar
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Calendar size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-amber-50 leading-tight">
              Hari Ini
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {hadirHariIni}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Kategori (flex-wrap, bebas scrollbar di HP) */}
      {kategoriList.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 flex items-start sm:items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6D7588] shrink-0 pt-1.5 sm:pt-0">
            <Filter size={12} /> Filter:
          </span>
          <div className="flex items-center flex-wrap gap-1.5 py-0.5">
            {['Semua', ...kategoriList].map((kat) => {
              const aktif = filterKategori === kat
              return (
                <button
                  key={kat}
                  onClick={() => setFilterKategori(kat)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                    aktif
                      ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                      : 'bg-[#F8FAFC] text-slate-600 border-[#E5E7E9] hover:border-[#00AA5B] hover:text-[#00AA5B]'
                  }`}
                >
                  {kat}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Ringkasan per Kategori dengan Progress Bar Solid */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-3.5">
        <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F0F3F7]">
          <div className="w-8 h-8 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Tag size={15} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Statistik per Kategori
            </h3>
            <p className="text-[11px] text-[#6D7588]">
              Perbandingan jumlah siswa dan total scan absensi.
            </p>
          </div>
        </div>

        {ringkasanKategori.length === 0 ? (
          <p className="text-xs text-[#6D7588] text-center py-6">
            Belum ada data kategori untuk ditampilkan.
          </p>
        ) : (
          <div className="space-y-3">
            {ringkasanKategori.map((row) => {
              const persen = Math.round((row.jumlahHadir / maxHadir) * 100)
              return (
                <div key={row.kategori} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getKategoriBadgeStyle(
                          row.kategori
                        )}`}
                      >
                        <Tag size={9} /> {row.kategori}
                      </span>
                      <span className="text-[#6D7588] font-medium">
                        {row.jumlahSiswa} siswa
                      </span>
                    </div>
                    <span className="font-extrabold text-slate-800 tabular-nums">
                      {row.jumlahHadir} hadir
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#F0F3F7] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getKategoriBarColor(
                        row.kategori
                      )}`}
                      style={{ width: `${row.jumlahHadir > 0 ? Math.max(persen, 8) : 0}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Daftar Riwayat Terbaru */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#F0F3F7] flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800">
            Riwayat Absensi Terakhir
          </h3>
          <span className="text-[11px] font-bold text-[#6D7588]">
            {filteredRekap.length} data
          </span>
        </div>

        {filteredRekap.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-xs font-bold text-slate-800">Belum ada riwayat absensi</p>
            <p className="text-[11px] text-[#6D7588] mt-0.5">
              Data akan muncul otomatis setelah siswa melakukan Scan QR.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F0F3F7]">
            {filteredRekap.slice(0, 10).map((item) => (
              <div
                key={item.id}
                className="p-3.5 flex items-center justify-between gap-2.5 hover:bg-[#F8FAFC] transition"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-800 truncate">
                    {item.siswa?.nama || 'Siswa Tidak Dikenal'}
                  </p>
                  <div className="flex items-center flex-wrap gap-1.5 mt-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getKategoriBadgeStyle(
                        item.siswa?.kategori || ''
                      )}`}
                    >
                      <Tag size={9} /> {item.siswa?.kategori || '-'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md">
                      <QrCode size={9} className="text-[#00AA5B]" /> {item.siswa?.kode_qr || '-'}
                    </span>
                  </div>
                </div>

                <div className="text-right text-[11px] font-medium text-[#6D7588] shrink-0">
                  <p className="font-bold text-slate-800">{formatTanggal(item.tanggal)}</p>
                  <p className="inline-flex items-center gap-1 mt-0.5">
                    <Clock size={10} className="text-blue-600" />
                    {formatJam(item.created_at)} WIB
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}