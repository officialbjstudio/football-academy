import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '../../supabaseClient'
import {
  Wallet,
  Search,
  Tag,
  QrCode,
  CheckCircle2,
  Clock,
  Filter,
  RotateCcw,
  Users,
  Calendar,
  Phone,
  Banknote
} from 'lucide-react'

const BULAN_LIST = [
  'Januari 2026',
  'Februari 2026',
  'Maret 2026',
  'April 2026',
  'Mei 2026',
  'Juni 2026',
  'Juli 2026',
  'Agustus 2026',
  'September 2026',
  'Oktober 2026',
  'November 2026',
  'Desember 2026'
]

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

const formatRupiah = (angka) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(angka)
}

export default function IuranTab({ siswaList = [] }) {
  const [bulanAktif, setBulanAktif] = useState('Desember 2026')
  const [nominalSpp, setNominalSpp] = useState(150000)
  const [search, setSearch] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')
  const [filterStatus, setFilterStatus] = useState('Semua')
  const [iuranData, setIuranData] = useState([])
  const [loadingId, setLoadingId] = useState(null)

  const fetchIuran = useCallback(async (bulan) => {
    const { data } = await supabase.from('iuran').select('*').eq('bulan', bulan)
    if (data) setIuranData(data)
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadIuran() {
      const { data } = await supabase.from('iuran').select('*').eq('bulan', bulanAktif)
      if (!isMounted || !data) return
      setIuranData(data)
    }

    loadIuran()
    return () => {
      isMounted = false
    }
  }, [bulanAktif])

  const kategoriList = useMemo(() => {
    const unik = Array.from(new Set(siswaList.map((s) => s.kategori).filter(Boolean)))
    return sortKategori(unik)
  }, [siswaList])

  const lunasMap = useMemo(() => {
    const map = {}
    iuranData.forEach((row) => {
      map[row.siswa_id] = row
    })
    return map
  }, [iuranData])

  const toggleStatus = async (siswaId) => {
    setLoadingId(siswaId)
    const existing = lunasMap[siswaId]

    if (existing) {
      // Hapus record pembayaran (ubah jadi Belum Lunas)
      const { error } = await supabase.from('iuran').delete().eq('id', existing.id)
      if (error) {
        alert('Gagal mengubah status: ' + error.message)
      } else {
        await fetchIuran(bulanAktif)
      }
    } else {
      // Simpan record pembayaran baru (Lunas)
      const { error } = await supabase.from('iuran').insert([
        {
          siswa_id: siswaId,
          bulan: bulanAktif,
          nominal: Number(nominalSpp || 0),
          status: 'Lunas',
          tanggal_bayar: new Date().toISOString().split('T')[0]
        }
      ])
      if (error) {
        alert('Gagal menyimpan pembayaran: ' + error.message)
      } else {
        await fetchIuran(bulanAktif)
      }
    }

    setLoadingId(null)
  }

  const stats = useMemo(() => {
    const lunasCount = siswaList.filter((s) => Boolean(lunasMap[s.id])).length
    const belumCount = siswaList.length - lunasCount
    const terkumpul = iuranData.reduce((acc, row) => acc + Number(row.nominal || 0), 0)
    return { lunasCount, belumCount, terkumpul }
  }, [siswaList, lunasMap, iuranData])

  const filteredSiswa = useMemo(() => {
    return siswaList.filter((item) => {
      const q = search.toLowerCase()
      const cocokCari =
        item.nama?.toLowerCase().includes(q) ||
        item.kode_qr?.toLowerCase().includes(q) ||
        item.kategori?.toLowerCase().includes(q) ||
        item.nama_ortu?.toLowerCase().includes(q)

      const cocokKategori = filterKategori === 'Semua' || item.kategori === filterKategori
      const lunas = Boolean(lunasMap[item.id])
      const cocokStatus =
        filterStatus === 'Semua' ||
        (filterStatus === 'Lunas' && lunas) ||
        (filterStatus === 'Belum' && !lunas)

      return cocokCari && cocokKategori && cocokStatus
    })
  }, [siswaList, search, filterKategori, filterStatus, lunasMap])

  const isFiltering = Boolean(search || filterKategori !== 'Semua' || filterStatus !== 'Semua')

  const handleReset = () => {
    setSearch('')
    setFilterKategori('Semua')
    setFilterStatus('Semua')
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Wallet size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
                Iuran SPP
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <Banknote size={10} /> Live
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Catat status pembayaran bulanan siswa tersimpan otomatis.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:flex-none">
            <Calendar
              size={14}
              className="text-[#00AA5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              value={bulanAktif}
              onChange={(e) => setBulanAktif(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-8 pr-3 py-2 text-xs font-bold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
            >
              {BULAN_LIST.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {isFiltering && (
            <button
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 bg-[#212121] hover:bg-black text-white text-xs font-bold px-3 py-2 rounded-lg transition cursor-pointer shrink-0"
              title="Reset filter"
            >
              <RotateCcw size={14} />
            </button>
          )}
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
            <p className="text-lg sm:text-xl font-extrabold text-[#212121] leading-tight tabular-nums mt-0.5">
              {siswaList.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Lunas
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#00AA5B] leading-tight tabular-nums mt-0.5">
              {stats.lunasCount}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Belum
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-rose-600 leading-tight tabular-nums mt-0.5">
              {stats.belumCount}
            </p>
          </div>
        </div>
      </div>

      {/* Total Terkumpul + Nominal Default */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Banknote size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588]">
              Total Terkumpul ({bulanAktif})
            </p>
            <p className="text-lg font-extrabold text-[#212121] tabular-nums leading-tight">
              {formatRupiah(stats.terkumpul)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-[#6D7588] whitespace-nowrap">
            Tarif / Bulan:
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={nominalSpp}
            onChange={(e) => setNominalSpp(e.target.value)}
            className="w-32 bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-1.5 text-xs font-extrabold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B]"
          />
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 space-y-3">
        <div className="relative">
          <Search
            size={16}
            className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            placeholder="Cari nama siswa, kode QR, atau nama ortu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-medium text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {kategoriList.length > 0 && (
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9FA6B2] mr-1">
                <Filter size={12} /> Kategori:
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

          <div className="flex items-center gap-1.5 shrink-0">
            {['Semua', 'Lunas', 'Belum'].map((st) => {
              const aktif = filterStatus === st
              return (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                    aktif
                      ? st === 'Belum'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : st === 'Lunas'
                          ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                          : 'bg-[#212121] text-white border-[#212121]'
                      : 'bg-white text-[#6D7588] border-[#E5E7E9]'
                  }`}
                >
                  {st}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Daftar Pembayaran */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        {filteredSiswa.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
              <Wallet size={24} />
            </div>
            <p className="text-sm font-bold text-[#212121]">Data siswa tidak ditemukan</p>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Ubah filter pencarian atau tambahkan siswa terlebih dahulu.
            </p>
          </div>
        ) : (
          <>
            {/* Versi Mobile */}
            <div className="divide-y divide-[#F0F3F7] md:hidden">
              {filteredSiswa.map((siswa) => {
                const record = lunasMap[siswa.id]
                const lunas = Boolean(record)
                const busy = loadingId === siswa.id

                return (
                  <div
                    key={siswa.id}
                    className="p-3.5 flex items-center justify-between gap-2.5 hover:bg-[#F8FAFC] transition"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm uppercase shrink-0 ${getAvatarColor(
                          siswa.nama
                        )}`}
                      >
                        {siswa.nama?.charAt(0) || 'S'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-[#212121] truncate">
                          {siswa.nama}
                        </p>
                        <div className="flex items-center flex-wrap gap-1 mt-1">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getKategoriBadgeStyle(
                              siswa.kategori
                            )}`}
                          >
                            <Tag size={9} /> {siswa.kategori}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#212121] text-white px-2 py-0.5 rounded-md">
                            <QrCode size={9} /> {siswa.kode_qr}
                          </span>
                        </div>
                        {siswa.no_hp_ortu && (
                          <p className="text-[11px] text-[#6D7588] mt-1 flex items-center gap-1 truncate">
                            <Phone size={10} className="text-[#00AA5B] shrink-0" />
                            <span>
                              {siswa.nama_ortu || 'Ortu'} • {siswa.no_hp_ortu}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => toggleStatus(siswa.id)}
                      disabled={busy}
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-3 py-2 rounded-lg transition cursor-pointer shrink-0 disabled:opacity-60 ${
                        lunas
                          ? 'bg-[#00AA5B] hover:bg-[#009450] text-white'
                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                      }`}
                    >
                      {lunas ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      <span>{busy ? '...' : lunas ? 'Lunas' : 'Belum'}</span>
                    </button>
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
                    <th className="py-3.5 px-4">Nominal</th>
                    <th className="py-3.5 px-4 text-right">Status Bayar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F7] text-sm">
                  {filteredSiswa.map((siswa) => {
                    const record = lunasMap[siswa.id]
                    const lunas = Boolean(record)
                    const busy = loadingId === siswa.id

                    return (
                      <tr key={siswa.id} className="hover:bg-[#F8FAFC] transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs uppercase shrink-0 ${getAvatarColor(
                                siswa.nama
                              )}`}
                            >
                              {siswa.nama?.charAt(0) || 'S'}
                            </div>
                            <div>
                              <p className="font-bold text-[#212121] leading-tight">
                                {siswa.nama}
                              </p>
                              <p className="text-[11px] text-[#6D7588] mt-0.5">
                                {siswa.nama_ortu || '-'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-white bg-[#212121] px-2.5 py-1 rounded-md">
                            <QrCode size={13} className="text-[#00AA5B]" />
                            {siswa.kode_qr}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md ${getKategoriBadgeStyle(
                              siswa.kategori
                            )}`}
                          >
                            <Tag size={11} /> {siswa.kategori}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-xs font-extrabold text-[#212121] tabular-nums">
                          {formatRupiah(lunas ? record.nominal : Number(nominalSpp || 0))}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => toggleStatus(siswa.id)}
                            disabled={busy}
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer disabled:opacity-60 ${
                              lunas
                                ? 'bg-[#00AA5B] hover:bg-[#009450] text-white'
                                : 'bg-rose-600 hover:bg-rose-700 text-white'
                            }`}
                          >
                            {lunas ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                            <span>{busy ? 'Menyimpan...' : lunas ? 'Lunas' : 'Belum Lunas'}</span>
                          </button>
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