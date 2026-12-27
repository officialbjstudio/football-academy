import { useState, useMemo } from 'react'
import {
  ClipboardList,
  Search,
  Calendar,
  Clock,
  Tag,
  QrCode,
  CheckCircle2,
  Filter,
  RotateCcw,
  Users
} from 'lucide-react'

// Palet warna SOLID tanpa ungu & tanpa hitam
const AVATAR_COLORS = [
  'bg-[#00AA5B] text-white',
  'bg-blue-600 text-white',
  'bg-teal-600 text-white',
  'bg-amber-500 text-white',
  'bg-rose-500 text-white',
  'bg-sky-600 text-white'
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
  if (k.includes('15')) return 'bg-blue-600 text-white'
  if (k.includes('18')) return 'bg-cyan-600 text-white'
  if (k === 'senior') return 'bg-amber-500 text-white'
  return 'bg-slate-500 text-white'
}

const getKategoriCardAccent = (kat = '') => {
  const k = kat.toLowerCase()
  if (k.includes('7') || k.includes('8')) return 'border-sky-200 bg-sky-50 text-sky-700'
  if (k.includes('10')) return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (k.includes('12')) return 'border-teal-200 bg-teal-50 text-teal-700'
  if (k.includes('15')) return 'border-blue-200 bg-blue-50 text-blue-700'
  if (k.includes('18')) return 'border-cyan-200 bg-cyan-50 text-cyan-700'
  if (k === 'senior') return 'border-amber-200 bg-amber-50 text-amber-700'
  return 'border-slate-200 bg-slate-50 text-slate-700'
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

export default function RekapTab({ rekapList = [] }) {
  const [search, setSearch] = useState('')
  const [filterTanggal, setFilterTanggal] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')

  const today = new Date().toISOString().split('T')[0]

  // Ambil daftar kategori unik dari data absensi & urutkan
  const kategoriList = useMemo(() => {
    const unik = Array.from(
      new Set(rekapList.map((item) => item.siswa?.kategori).filter(Boolean))
    )
    return sortKategori(unik)
  }, [rekapList])

  // Hitung jumlah kehadiran per kategori usia
  const countPerKategori = useMemo(() => {
    const map = {}
    rekapList.forEach((item) => {
      const kat = item.siswa?.kategori
      if (kat) {
        map[kat] = (map[kat] || 0) + 1
      }
    })
    return map
  }, [rekapList])

  const hadirHariIniCount = useMemo(() => {
    return rekapList.filter((item) => item.tanggal === today).length
  }, [rekapList, today])

  const filteredRekap = useMemo(() => {
    return rekapList.filter((item) => {
      const nama = item.siswa?.nama || ''
      const kodeQr = item.siswa?.kode_qr || ''
      const kategori = item.siswa?.kategori || ''
      const q = search.toLowerCase()

      const cocokCari =
        nama.toLowerCase().includes(q) ||
        kodeQr.toLowerCase().includes(q) ||
        kategori.toLowerCase().includes(q)

      const cocokTanggal = !filterTanggal || item.tanggal === filterTanggal
      const cocokKategori = filterKategori === 'Semua' || kategori === filterKategori

      return cocokCari && cocokTanggal && cocokKategori
    })
  }, [rekapList, search, filterTanggal, filterKategori])

  const isFiltering = Boolean(search || filterTanggal || filterKategori !== 'Semua')

  const handleReset = () => {
    setSearch('')
    setFilterTanggal('')
    setFilterKategori('Semua')
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <ClipboardList size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-slate-800">
                Rekap Absensi
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <CheckCircle2 size={10} /> Riwayat
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Pantau daftar kehadiran siswa berdasarkan tanggal dan kategori.
            </p>
          </div>
        </div>

        {isFiltering && (
          <button
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-lg transition cursor-pointer shrink-0"
          >
            <RotateCcw size={14} />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      {/* 3 Ringkasan Utama dengan Watermark Ikon */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="relative overflow-hidden bg-blue-600 text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <ClipboardList
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <ClipboardList size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-blue-100 leading-tight">
              Total Rekap
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {rekapList.length}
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
              Hari Ini
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {hadirHariIniCount}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-amber-500 text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <Users
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-amber-50 leading-tight">
              Tampil
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {filteredRekap.length}
            </p>
          </div>
        </div>
      </div>

      {/* Card Jumlah Hadir per Kelompok Usia dengan Watermark Ikon */}
      {kategoriList.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-xs font-extrabold text-slate-700">
              Kehadiran per Kelompok Usia
            </p>
            <span className="text-[10px] font-semibold text-[#6D7588]">
              Klik untuk filter
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {kategoriList.map((kat) => {
              const jml = countPerKategori[kat] || 0
              const aktif = filterKategori === kat
              return (
                <button
                  key={kat}
                  type="button"
                  onClick={() => setFilterKategori(aktif ? 'Semua' : kat)}
                  className={`relative overflow-hidden rounded-xl border p-2.5 text-center transition cursor-pointer ${
                    aktif
                      ? `${getKategoriBadgeStyle(kat)} border-transparent shadow-sm scale-[1.02]`
                      : getKategoriCardAccent(kat)
                  }`}
                >
                  <CheckCircle2
                    size={38}
                    strokeWidth={1.5}
                    className={`pointer-events-none absolute -right-2 -bottom-2 ${
                      aktif ? 'text-white/20' : 'opacity-10'
                    }`}
                  />
                  <p className="relative z-10 text-[11px] font-bold truncate opacity-90">
                    {kat}
                  </p>
                  <p className="relative z-10 text-lg font-extrabold tabular-nums leading-tight mt-0.5">
                    {jml}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Filter Cari, Tanggal & Kategori (flex-wrap, bebas scrollbar di HP) */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search
              size={16}
              className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              placeholder="Cari nama siswa atau kode QR..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
          </div>

          <div className="relative">
            <Calendar
              size={15}
              className="text-[#00AA5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="date"
              value={filterTanggal}
              onChange={(e) => setFilterTanggal(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-3 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
          </div>
        </div>

        {kategoriList.length > 0 && (
          <div className="flex items-start sm:items-center gap-2">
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
      </div>

      {/* Daftar Rekap */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        {filteredRekap.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
              <ClipboardList size={24} />
            </div>
            <p className="text-sm font-bold text-slate-800">Belum ada data rekap absensi</p>
            <p className="text-xs text-[#6D7588] mt-0.5">
              {isFiltering
                ? 'Coba ubah filter tanggal, kategori, atau kata kunci pencarian.'
                : 'Data kehadiran akan muncul otomatis setelah melakukan Scan QR.'}
            </p>
          </div>
        ) : (
          <>
            {/* Versi Mobile */}
            <div className="divide-y divide-[#F0F3F7] md:hidden">
              {filteredRekap.map((item) => {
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
                        <p className="text-sm font-extrabold text-slate-800 truncate">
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
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md">
                            <QrCode size={9} className="text-[#00AA5B]" /> {kodeQr}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 mt-1.5 text-[11px] font-medium text-[#6D7588]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} className="text-[#00AA5B]" />
                            {formatTanggal(item.tanggal)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} className="text-blue-600" />
                            {formatJam(item.created_at)} WIB
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-1 rounded-lg shrink-0">
                      <CheckCircle2 size={11} /> Hadir
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Versi Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E5E7E9] text-[11px] font-extrabold uppercase tracking-wider text-[#6D7588]">
                    <th className="py-3.5 px-4">Siswa</th>
                    <th className="py-3.5 px-4">Kode QR</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4">Tanggal</th>
                    <th className="py-3.5 px-4">Jam Scan</th>
                    <th className="py-3.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F7] text-sm">
                  {filteredRekap.map((item) => {
                    const nama = item.siswa?.nama || 'Siswa Tidak Dikenal'
                    const kategori = item.siswa?.kategori || '-'
                    const kodeQr = item.siswa?.kode_qr || '-'

                    return (
                      <tr key={item.id} className="hover:bg-[#F8FAFC] transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs uppercase shrink-0 ${getAvatarColor(
                                nama
                              )}`}
                            >
                              {nama.charAt(0)}
                            </div>
                            <span className="font-bold text-slate-800">{nama}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
                            <QrCode size={13} className="text-[#00AA5B]" />
                            {kodeQr}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md ${getKategoriBadgeStyle(
                              kategori
                            )}`}
                          >
                            <Tag size={11} /> {kategori}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={13} className="text-[#00AA5B]" />
                            {formatTanggal(item.tanggal)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-xs font-semibold text-[#6D7588]">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock size={13} className="text-blue-600" />
                            {formatJam(item.created_at)} WIB
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#00AA5B] text-white px-2.5 py-1 rounded-md">
                            <CheckCircle2 size={12} /> Hadir
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}