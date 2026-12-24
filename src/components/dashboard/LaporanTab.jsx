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

const getKategoriBarColor = (kat = '') => {
  const k = kat.toLowerCase()
  if (k.includes('7') || k.includes('8')) return 'bg-sky-600'
  if (k.includes('10')) return 'bg-[#00AA5B]'
  if (k.includes('12')) return 'bg-teal-600'
  if (k.includes('15')) return 'bg-indigo-600'
  if (k.includes('18')) return 'bg-purple-600'
  if (k === 'senior') return 'bg-amber-500'
  return 'bg-slate-600'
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

export default function LaporanTab({ siswaList = [], rekapList = [] }) {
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
    if (filteredRekap.length === 0) {
      alert('Belum ada data absensi untuk diunduh.')
      return
    }

    const header = ['Nama Siswa', 'Kode QR', 'Kategori', 'Tanggal', 'Jam Scan', 'Status']
    const rows = filteredRekap.map((item) => [
      `"${(item.siswa?.nama || '-').replace(/"/g, '""')}"`,
      item.siswa?.kode_qr || '-',
      item.siswa?.kategori || '-',
      item.tanggal || '-',
      formatJam(item.created_at),
      'Hadir'
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [header.join(','), ...rows.map((e) => e.join(','))].join('\n')

    const link = document.createElement('a')
    link.setAttribute('href', encodeURI(csvContent))
    link.setAttribute(
      'download',
      `laporan-absensi-${filterKategori.toLowerCase()}-${today}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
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
              <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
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
              className="inline-flex items-center justify-center gap-1.5 bg-[#212121] hover:bg-black text-white text-xs font-bold px-3 py-2.5 rounded-lg transition cursor-pointer"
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
            <span>Unduh CSV</span>
          </button>
        </div>
      </div>

      {/* 3 Ringkasan Mini: Tumpuk rapi di HP (ga kepotong), menyamping di Desktop */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Total Siswa
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#212121] leading-tight tabular-nums mt-0.5">
              {filteredSiswa.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Kehadiran
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#00AA5B] leading-tight tabular-nums mt-0.5">
              {filteredRekap.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Calendar size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Hari Ini
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#212121] leading-tight tabular-nums mt-0.5">
              {hadirHariIni}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Kategori (flex-wrap, bebas scrollbar) */}
      {kategoriList.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 flex items-center flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9FA6B2] mr-1">
            <Filter size={12} /> Filter:
          </span>
          {['Semua', ...kategoriList].map((kat) => {
            const aktif = filterKategori === kat
            return (
              <button
                key={kat}
                onClick={() => setFilterKategori(kat)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition cursor-pointer ${
                  aktif
                    ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                    : 'bg-white text-[#6D7588] border-[#E5E7E9] hover:border-[#00AA5B] hover:text-[#00AA5B]'
                }`}
              >
                {kat}
              </button>
            )
          })}
        </div>
      )}

      {/* Ringkasan per Kategori dengan Progress Bar Solid */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-3.5">
        <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F0F3F7]">
          <div className="w-8 h-8 rounded-lg bg-[#212121] text-white flex items-center justify-center shrink-0">
            <Tag size={15} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#212121]">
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
                    <span className="font-extrabold text-[#212121] tabular-nums">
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
          <h3 className="text-sm font-extrabold text-[#212121]">
            Riwayat Absensi Terakhir
          </h3>
          <span className="text-[11px] font-bold text-[#6D7588]">
            {filteredRekap.length} data
          </span>
        </div>

        {filteredRekap.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-xs font-bold text-[#212121]">Belum ada riwayat absensi</p>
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
                  <p className="text-xs font-extrabold text-[#212121] truncate">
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
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#212121] text-white px-2 py-0.5 rounded-md">
                      <QrCode size={9} /> {item.siswa?.kode_qr || '-'}
                    </span>
                  </div>
                </div>

                <div className="text-right text-[11px] font-medium text-[#6D7588] shrink-0">
                  <p className="font-bold text-[#212121]">{formatTanggal(item.tanggal)}</p>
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