import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '../../supabaseClient'
import {
  CalendarDays,
  Plus,
  Clock,
  MapPin,
  Tag,
  User,
  Pencil,
  Trash2,
  X,
  Save,
  Filter
} from 'lucide-react'

const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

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

const EMPTY_FORM = {
  hari: 'Senin',
  jam_mulai: '16:00',
  jam_selesai: '18:00',
  kategori: '',
  lapangan: 'Lapangan A',
  pelatih: '',
  catatan: ''
}

export default function JadwalTab() {
  const [jadwalList, setJadwalList] = useState([])
  const [kategoriList, setKategoriList] = useState([])
  const [filterHari, setFilterHari] = useState('Semua')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(false)

  const fetchData = useCallback(async () => {
    const [{ data: jData }, { data: kData }] = await Promise.all([
      supabase.from('jadwal').select('*').order('id', { ascending: false }),
      supabase.from('kategori').select('*')
    ])
    if (jData) setJadwalList(jData)
    if (kData) setKategoriList(sortKategori(kData))
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      const [{ data: jData }, { data: kData }] = await Promise.all([
        supabase.from('jadwal').select('*').order('id', { ascending: false }),
        supabase.from('kategori').select('*')
      ])
      if (!isMounted) return
      if (jData) setJadwalList(jData)
      if (kData) setKategoriList(sortKategori(kData))
    }

    loadInitial()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredJadwal = useMemo(() => {
    if (filterHari === 'Semua') return jadwalList
    return jadwalList.filter((j) => j.hari === filterHari)
  }, [jadwalList, filterHari])

  const openTambah = () => {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      kategori: kategoriList[0]?.nama || 'U-12'
    })
    setShowForm(true)
  }

  const openEdit = (item) => {
    setEditingId(item.id)
    setForm({
      hari: item.hari || 'Senin',
      jam_mulai: item.jam_mulai || '16:00',
      jam_selesai: item.jam_selesai || '18:00',
      kategori: item.kategori || '',
      lapangan: item.lapangan || '',
      pelatih: item.pelatih || '',
      catatan: item.catatan || ''
    })
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.kategori.trim() || !form.lapangan.trim()) return

    setLoading(true)
    const payload = {
      hari: form.hari,
      jam_mulai: form.jam_mulai,
      jam_selesai: form.jam_selesai,
      kategori: form.kategori.trim(),
      lapangan: form.lapangan.trim(),
      pelatih: form.pelatih.trim() || null,
      catatan: form.catatan.trim() || null
    }

    const { error } = editingId
      ? await supabase.from('jadwal').update(payload).eq('id', editingId)
      : await supabase.from('jadwal').insert([payload])

    setLoading(false)

    if (error) {
      alert('Gagal menyimpan jadwal: ' + error.message)
      return
    }

    setShowForm(false)
    setEditingId(null)
    fetchData()
  }

  const handleHapus = async (id, hari, kategori) => {
    if (!window.confirm(`Hapus jadwal ${kategori} hari ${hari}?`)) return
    const { error } = await supabase.from('jadwal').delete().eq('id', id)
    if (error) {
      alert('Gagal menghapus jadwal: ' + error.message)
      return
    }
    fetchData()
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <CalendarDays size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
                Jadwal Latihan
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <Clock size={10} /> Live
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Atur jadwal latihan mingguan setiap kategori umur.
            </p>
          </div>
        </div>

        <button
          onClick={openTambah}
          className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Tambah Jadwal</span>
        </button>
      </div>

      {/* Form Tambah / Edit */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border-2 border-[#00AA5B] p-4 space-y-3"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#F0F3F7]">
            <h3 className="text-sm font-extrabold text-[#212121]">
              {editingId ? 'Edit Jadwal Latihan' : 'Tambah Jadwal Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg bg-[#F0F3F7] text-[#6D7588] hover:text-[#212121] cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Hari
              </label>
              <select
                value={form.hari}
                onChange={(e) => setForm({ ...form, hari: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-semibold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
              >
                {HARI_LIST.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Jam Mulai
              </label>
              <input
                type="time"
                value={form.jam_mulai}
                onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-semibold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Jam Selesai
              </label>
              <input
                type="time"
                value={form.jam_selesai}
                onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-semibold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Kategori
              </label>
              <select
                value={form.kategori}
                onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-semibold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
                required
              >
                {kategoriList.length === 0 ? (
                  <option value="U-12">U-12</option>
                ) : (
                  kategoriList.map((k) => (
                    <option key={k.id} value={k.nama}>
                      {k.nama}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Lapangan
              </label>
              <input
                type="text"
                placeholder="Contoh: Lapangan A"
                value={form.lapangan}
                onChange={(e) => setForm({ ...form, lapangan: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-medium text-[#212121] focus:outline-none focus:border-[#00AA5B]"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Pelatih
              </label>
              <input
                type="text"
                placeholder="Nama pelatih"
                value={form.pelatih}
                onChange={(e) => setForm({ ...form, pelatih: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-medium text-[#212121] focus:outline-none focus:border-[#00AA5B]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="bg-[#F0F3F7] text-[#6D7588] text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
            >
              <Save size={14} />
              <span>{loading ? 'Menyimpan...' : 'Simpan Jadwal'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Hari (flex-wrap, bebas scrollbar) */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 flex items-center flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9FA6B2] mr-1">
          <Filter size={12} /> Hari:
        </span>
        {['Semua', ...HARI_LIST].map((hari) => {
          const aktif = filterHari === hari
          return (
            <button
              key={hari}
              onClick={() => setFilterHari(hari)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition cursor-pointer ${
                aktif
                  ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                  : 'bg-white text-[#6D7588] border-[#E5E7E9] hover:border-[#00AA5B] hover:text-[#00AA5B]'
              }`}
            >
              {hari}
            </button>
          )
        })}
      </div>

      {/* Daftar Jadwal */}
      {filteredJadwal.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
            <CalendarDays size={24} />
          </div>
          <p className="text-sm font-bold text-[#212121]">Belum ada jadwal latihan</p>
          <p className="text-xs text-[#6D7588] mt-0.5">
            Klik tombol Tambah Jadwal untuk membuat jadwal mingguan baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredJadwal.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#212121] text-white flex items-center justify-center font-extrabold text-xs uppercase shrink-0">
                    {item.hari?.slice(0, 3)}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#212121]">{item.hari}</p>
                    <p className="text-[11px] font-bold text-[#00AA5B] inline-flex items-center gap-1">
                      <Clock size={11} /> {item.jam_mulai} - {item.jam_selesai} WIB
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-md shrink-0 ${getKategoriBadgeStyle(
                    item.kategori
                  )}`}
                >
                  <Tag size={9} /> {item.kategori}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[#6D7588] border-t border-[#F0F3F7] pt-2.5">
                <p className="flex items-center gap-1.5 font-semibold text-[#212121]">
                  <MapPin size={13} className="text-amber-500 shrink-0" />
                  <span>{item.lapangan}</span>
                </p>
                {item.pelatih && (
                  <p className="flex items-center gap-1.5 font-medium">
                    <User size={13} className="text-blue-600 shrink-0" />
                    <span>Pelatih: {item.pelatih}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-1">
                <button
                  onClick={() => openEdit(item)}
                  className="w-8 h-8 flex items-center justify-center bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition cursor-pointer"
                  title="Edit jadwal"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => handleHapus(item.id, item.hari, item.kategori)}
                  className="w-8 h-8 flex items-center justify-center bg-rose-600 text-white hover:bg-rose-700 rounded-lg transition cursor-pointer"
                  title="Hapus jadwal"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}