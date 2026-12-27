import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../../supabaseClient'
import {
  Users,
  Plus,
  Search,
  Trash2,
  QrCode,
  Pencil,
  Tag,
  Phone,
  Shield,
  Trophy,
  UserCheck,
  Filter
} from 'lucide-react'
import SiswaForm from './siswa/SiswaForm'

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

const getPosisiBadgeStyle = (posisi = '') => {
  const p = posisi.toLowerCase()
  if (p.includes('kiper') || p.includes('penjaga')) return 'bg-orange-500 text-white'
  if (p.includes('belakang') || p.includes('bek')) return 'bg-blue-600 text-white'
  if (p.includes('gelandang') || p.includes('tengah')) return 'bg-emerald-600 text-white'
  if (p.includes('penyerang') || p.includes('striker') || p.includes('depan')) return 'bg-rose-500 text-white'
  return 'bg-slate-500 text-white'
}

const sortKategori = (data) => {
  return [...data].sort((a, b) => {
    const getOrder = (nama) => {
      const match = nama.match(/^U-(\d+)$/i)
      if (match) return parseInt(match[1], 10)
      if (nama.toLowerCase() === 'senior') return 999
      return 1000
    }

    const orderA = getOrder(a.nama)
    const orderB = getOrder(b.nama)

    if (orderA !== orderB) return orderA - orderB
    return a.nama.localeCompare(b.nama)
  })
}

export default function SiswaTab({ siswaList = [], onRefresh }) {
  const [view, setView] = useState('list') // 'list' | 'form'
  const [selectedSiswa, setSelectedSiswa] = useState(null)
  const [kategoriList, setKategoriList] = useState([])
  const [search, setSearch] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')

  // Panggil data kategori dari Master Data (tabel kategori)
  useEffect(() => {
    let isMounted = true

    async function loadKategori() {
      const { data } = await supabase.from('kategori').select('*')
      if (!isMounted || !data) return
      setKategoriList(sortKategori(data))
    }

    loadKategori()

    return () => {
      isMounted = false
    }
  }, [])

  // Hitung jumlah siswa per kategori usia
  const countPerKategori = useMemo(() => {
    const map = {}
    siswaList.forEach((s) => {
      const k = s.kategori || 'Lainnya'
      map[k] = (map[k] || 0) + 1
    })
    return map
  }, [siswaList])

  const filteredSiswa = siswaList.filter((item) => {
    const cocokKategori = filterKategori === 'Semua' || item.kategori === filterKategori
    const q = search.toLowerCase()
    const cocokCari =
      item.nama?.toLowerCase().includes(q) ||
      item.kode_qr?.toLowerCase().includes(q) ||
      item.kategori?.toLowerCase().includes(q) ||
      item.nama_ortu?.toLowerCase().includes(q) ||
      item.posisi?.toLowerCase().includes(q)
    return cocokKategori && cocokCari
  })

  const handleHapus = async (id, nama) => {
    if (!window.confirm(`Hapus siswa "${nama}"?`)) return
    const { error } = await supabase.from('siswa').delete().eq('id', id)
    if (error) {
      alert('Gagal menghapus siswa: ' + error.message)
      return
    }
    if (onRefresh) onRefresh()
  }

  // Pindah ke halaman Tambah / Edit Siswa
  if (view === 'form') {
    return (
      <SiswaForm
        initialData={selectedSiswa}
        kategoriList={kategoriList}
        onSaved={() => {
          setView('list')
          setSelectedSiswa(null)
          if (onRefresh) onRefresh()
        }}
        onCancel={() => {
          setView('list')
          setSelectedSiswa(null)
        }}
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Header Aksi */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Users size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-slate-800">
                Data Siswa
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <Trophy size={10} /> Barudak FC
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Kelola profil lengkap pemain, kelompok usia &amp; kode QR.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setSelectedSiswa(null)
            setView('form')
          }}
          className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Tambah Siswa</span>
        </button>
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
              {siswaList.length}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-amber-500 text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <Tag
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <Tag size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-amber-50 leading-tight">
              Kategori
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {kategoriList.length}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[#00AA5B] text-white rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3 shadow-sm">
          <UserCheck
            size={64}
            strokeWidth={1.5}
            className="pointer-events-none absolute -right-3 -bottom-3 text-white/15"
          />
          <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <UserCheck size={18} />
          </div>
          <div className="relative z-10">
            <p className="text-[11px] font-semibold text-emerald-50 leading-tight">
              Tampil
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums mt-0.5">
              {filteredSiswa.length}
            </p>
          </div>
        </div>
      </div>

      {/* Card Jumlah Siswa per Usia dengan Watermark Ikon */}
      {kategoriList.length > 0 && (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-xs font-extrabold text-slate-700">
              Jumlah Siswa per Kelompok Usia
            </p>
            <span className="text-[10px] font-semibold text-[#6D7588]">
              Klik untuk filter
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {kategoriList.map((kat) => {
              const jml = countPerKategori[kat.nama] || 0
              const aktif = filterKategori === kat.nama
              return (
                <button
                  key={kat.id}
                  type="button"
                  onClick={() => setFilterKategori(aktif ? 'Semua' : kat.nama)}
                  className={`relative overflow-hidden rounded-xl border p-2.5 text-center transition cursor-pointer ${
                    aktif
                      ? `${getKategoriBadgeStyle(kat.nama)} border-transparent shadow-sm scale-[1.02]`
                      : getKategoriCardAccent(kat.nama)
                  }`}
                >
                  <Users
                    size={38}
                    strokeWidth={1.5}
                    className={`pointer-events-none absolute -right-2 -bottom-2 ${
                      aktif ? 'text-white/20' : 'opacity-10'
                    }`}
                  />
                  <p className="relative z-10 text-[11px] font-bold truncate opacity-90">
                    {kat.nama}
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

      {/* Search & Filter Kategori (Rapi di HP tanpa scrollbar) */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 space-y-3">
        <div className="relative">
          <Search
            size={16}
            className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            placeholder="Cari nama siswa, kode QR, posisi, atau nama ortu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
          />
        </div>

        <div className="flex items-start sm:items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6D7588] shrink-0 pt-1.5 sm:pt-0">
            <Filter size={12} /> Filter:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap py-0.5">
            {['Semua', ...kategoriList.map((k) => k.nama)].map((kat) => {
              const aktif = filterKategori === kat
              return (
                <button
                  key={kat}
                  onClick={() => setFilterKategori(kat)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                    aktif
                      ? 'bg-[#00AA5B] text-white border-[#00AA5B] shadow-xs'
                      : 'bg-[#F8FAFC] text-slate-600 border-[#E5E7E9] hover:border-[#00AA5B] hover:text-[#00AA5B]'
                  }`}
                >
                  {kat}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Daftar Siswa */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        {filteredSiswa.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
              <Users size={24} />
            </div>
            <p className="text-sm font-bold text-slate-800">Data siswa tidak ditemukan</p>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Coba ubah kata kunci pencarian atau tambah siswa baru.
            </p>
          </div>
        ) : (
          <>
            {/* Versi Mobile */}
            <div className="divide-y divide-[#F0F3F7] md:hidden">
              {filteredSiswa.map((siswa) => (
                <div
                  key={siswa.id}
                  className="p-3.5 flex items-center justify-between gap-2.5 hover:bg-[#F8FAFC] transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm uppercase shrink-0 overflow-hidden ${getAvatarColor(
                        siswa.nama
                      )}`}
                    >
                      {siswa.foto_url ? (
                        <img
                          src={siswa.foto_url}
                          alt={siswa.nama}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        siswa.nama?.charAt(0) || 'S'
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-slate-800 truncate">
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

                        {siswa.posisi && siswa.posisi !== 'Belum Ditentukan' && (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getPosisiBadgeStyle(
                              siswa.posisi
                            )}`}
                          >
                            <Shield size={9} /> {siswa.posisi}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md">
                          <QrCode size={9} className="text-[#00AA5B]" /> {siswa.kode_qr}
                        </span>
                      </div>

                      {siswa.no_hp_ortu && (
                        <p className="text-[11px] font-medium text-[#6D7588] mt-1 flex items-center gap-1 truncate">
                          <Phone size={10} className="text-[#00AA5B] shrink-0" />
                          <span>
                            {siswa.nama_ortu || 'Ortu'} • {siswa.no_hp_ortu}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setSelectedSiswa(siswa)
                        setView('form')
                      }}
                      className="w-8 h-8 flex items-center justify-center bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition cursor-pointer"
                      title="Edit siswa"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleHapus(siswa.id, siswa.nama)}
                      className="w-8 h-8 flex items-center justify-center bg-rose-500 text-white hover:bg-rose-600 rounded-lg transition cursor-pointer"
                      title="Hapus siswa"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Versi Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E5E7E9] text-[11px] font-extrabold uppercase tracking-wider text-[#6D7588]">
                    <th className="py-3.5 px-4">Siswa</th>
                    <th className="py-3.5 px-4">Kode QR</th>
                    <th className="py-3.5 px-4">Kategori &amp; Posisi</th>
                    <th className="py-3.5 px-4">Kontak Ortu</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F7] text-sm">
                  {filteredSiswa.map((siswa) => (
                    <tr key={siswa.id} className="hover:bg-[#F8FAFC] transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs uppercase shrink-0 overflow-hidden ${getAvatarColor(
                              siswa.nama
                            )}`}
                          >
                            {siswa.foto_url ? (
                              <img
                                src={siswa.foto_url}
                                alt={siswa.nama}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              siswa.nama?.charAt(0) || 'S'
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 leading-tight">
                              {siswa.nama}
                            </p>
                            <p className="text-[11px] font-medium text-[#6D7588] mt-0.5">
                              {siswa.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
                          <QrCode size={13} className="text-[#00AA5B]" />
                          {siswa.kode_qr}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md ${getKategoriBadgeStyle(
                              siswa.kategori
                            )}`}
                          >
                            <Tag size={11} /> {siswa.kategori}
                          </span>
                          {siswa.posisi && (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md ${getPosisiBadgeStyle(
                                siswa.posisi
                              )}`}
                            >
                              <Shield size={11} /> {siswa.posisi}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-bold text-slate-800">
                          {siswa.nama_ortu || '-'}
                        </p>
                        {siswa.no_hp_ortu ? (
                          <p className="text-[#6D7588] inline-flex items-center gap-1 mt-0.5">
                            <Phone size={11} className="text-[#00AA5B]" />
                            {siswa.no_hp_ortu}
                          </p>
                        ) : (
                          <p className="text-[#9FA6B2]">-</p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedSiswa(siswa)
                              setView('form')
                            }}
                            className="p-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition cursor-pointer"
                            title="Edit siswa"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleHapus(siswa.id, siswa.nama)}
                            className="p-2 bg-rose-500 text-white hover:bg-rose-600 rounded-lg transition cursor-pointer"
                            title="Hapus siswa"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}