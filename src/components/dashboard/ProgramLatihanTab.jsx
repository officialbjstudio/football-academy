import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../supabaseClient'
import ConfirmModal from '../ConfirmModal'
import {
  Dumbbell,
  Plus,
  Search,
  Pencil,
  Trash2,
  Clock,
  Tag,
  Calendar,
  ArrowLeft,
  Save,
  Filter,
  Target,
  FileText
} from 'lucide-react'

const DEFAULT_FOKUS = [
  'Teknik Dasar',
  'Fisik & Stamina',
  'Taktik & Formasi',
  'Passing & Control',
  'Shooting & Finishing',
  'Kiper (Goalkeeper)',
  'Game Internal'
]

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

const getFokusBadgeStyle = (fokus = '') => {
  const f = fokus.toLowerCase()
  if (f.includes('fisik')) return 'bg-rose-600 text-white'
  if (f.includes('taktik')) return 'bg-blue-600 text-white'
  if (f.includes('kiper')) return 'bg-orange-500 text-white'
  if (f.includes('shooting')) return 'bg-purple-600 text-white'
  if (f.includes('game')) return 'bg-emerald-600 text-white'
  return 'bg-slate-700 text-white'
}

export default function ProgramLatihanTab({ onNotify }) {
  const [programs, setPrograms] = useState([])
  const [kategoriList, setKategoriList] = useState([])
  const [fokusList, setFokusList] = useState([]) // [{ id, nama }]
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [view, setView] = useState('list') // 'list' | 'form'
  const [editingId, setEditingId] = useState(null)

  const [search, setSearch] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')

  const [deleteTarget, setDeleteTarget] = useState(null) // { id, judul }
  const [deleting, setDeleting] = useState(false)

  const [form, setForm] = useState({
    judul: '',
    kategori: '',
    fokus_latihan: DEFAULT_FOKUS[0],
    durasi_menit: 90,
    tanggal: '',
    deskripsi: ''
  })

  const notify = (type, message) => {
    if (onNotify) {
      onNotify(type, message)
    } else {
      alert(message)
    }
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    const [progRes, katRes, fokRes] = await Promise.all([
      supabase
        .from('program_latihan')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('kategori').select('*').order('nama', { ascending: true }),
      supabase.from('fokus_latihan').select('*').order('nama', { ascending: true })
    ])

    if (progRes.data) setPrograms(progRes.data)

    if (katRes.data) {
      setKategoriList(katRes.data)
      setForm((prev) =>
        !prev.kategori && katRes.data.length > 0
          ? { ...prev, kategori: katRes.data[0].nama }
          : prev
      )
    }

    if (fokRes.data && fokRes.data.length > 0) {
      setFokusList(fokRes.data)
      setForm((prev) =>
        !prev.fokus_latihan
          ? { ...prev, fokus_latihan: fokRes.data[0].nama }
          : prev
      )
    } else {
      setFokusList([])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadData])

  const opsiFokus =
    fokusList.length > 0 ? fokusList.map((f) => f.nama) : DEFAULT_FOKUS

  // === CRUD PROGRAM LATIHAN ===
  const openCreateForm = () => {
    setEditingId(null)
    setForm({
      judul: '',
      kategori: kategoriList[0]?.nama || 'Semua Usia',
      fokus_latihan: opsiFokus[0] || DEFAULT_FOKUS[0],
      durasi_menit: 90,
      tanggal: new Date().toISOString().slice(0, 10),
      deskripsi: ''
    })
    setView('form')
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setForm({
      judul: item.judul || '',
      kategori: item.kategori || '',
      fokus_latihan: item.fokus_latihan || opsiFokus[0] || DEFAULT_FOKUS[0],
      durasi_menit: item.durasi_menit || 90,
      tanggal: item.tanggal || '',
      deskripsi: item.deskripsi || ''
    })
    setView('form')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.judul.trim()) return

    setSaving(true)
    const payload = {
      judul: form.judul.trim(),
      kategori: form.kategori || 'Semua Usia',
      fokus_latihan: form.fokus_latihan,
      durasi_menit: Number(form.durasi_menit) || 90,
      tanggal: form.tanggal || null,
      deskripsi: form.deskripsi.trim() || null
    }

    const { error } = editingId
      ? await supabase.from('program_latihan').update(payload).eq('id', editingId)
      : await supabase.from('program_latihan').insert([payload])

    setSaving(false)

    if (error) {
      notify(
        'error',
        `Gagal ${editingId ? 'memperbarui' : 'menambah'} program: ${error.message}`
      )
      return
    }

    notify(
      'success',
      `Program latihan berhasil ${editingId ? 'diperbarui' : 'ditambahkan'}!`
    )
    setView('list')
    setEditingId(null)
    loadData()
  }

  const handleHapus = (id, judul) => {
    setDeleteTarget({ id, judul })
  }

  const confirmHapus = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const { error } = await supabase
      .from('program_latihan')
      .delete()
      .eq('id', deleteTarget.id)
    setDeleting(false)

    if (error) {
      setDeleteTarget(null)
      notify('error', 'Gagal menghapus program: ' + error.message)
      return
    }

    const nama = deleteTarget.judul
    setDeleteTarget(null)
    notify('success', `Program "${nama}" berhasil dihapus!`)
    loadData()
  }

  const filteredPrograms = programs.filter((item) => {
    const cocokKategori = filterKategori === 'Semua' || item.kategori === filterKategori
    const q = search.toLowerCase()
    const cocokCari =
      item.judul?.toLowerCase().includes(q) ||
      item.fokus_latihan?.toLowerCase().includes(q) ||
      item.deskripsi?.toLowerCase().includes(q)
    return cocokKategori && cocokCari
  })

  // Tampilan Form Tambah / Edit
  if (view === 'form') {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('list')}
            className="w-10 h-10 rounded-xl bg-[#212121] hover:bg-black text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-[#212121] truncate">
                {editingId ? 'Edit Program Latihan' : 'Tambah Program Latihan'}
              </h2>
              <span
                className={`text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${
                  editingId ? 'bg-blue-600' : 'bg-[#00AA5B]'
                }`}
              >
                {editingId ? 'Edit' : 'Baru'}
              </span>
            </div>
            <p className="text-xs text-[#6D7588] truncate">
              Susun materi, durasi, dan target latihan tim.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Judul Program Latihan *
              </label>
              <input
                type="text"
                placeholder="Contoh: Latihan Passing Segitiga & Finishing"
                value={form.judul}
                onChange={(e) => setForm({ ...form, judul: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Kategori Usia *
              </label>
              <div className="relative">
                <Tag
                  size={14}
                  className="text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <select
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                  required
                >
                  <option value="Semua Usia">Semua Usia</option>
                  {kategoriList.map((k) => (
                    <option key={k.id} value={k.nama}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Fokus Latihan
              </label>
              <div className="relative">
                <Target
                  size={14}
                  className="text-blue-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <select
                  value={form.fokus_latihan}
                  onChange={(e) => setForm({ ...form, fokus_latihan: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                >
                  {opsiFokus.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                  {form.fokus_latihan && !opsiFokus.includes(form.fokus_latihan) && (
                    <option value={form.fokus_latihan}>{form.fokus_latihan}</option>
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Durasi (Menit)
              </label>
              <div className="relative">
                <Clock
                  size={14}
                  className="text-[#00AA5B] absolute left-3 top-1/2 -translate-y-1/2"
                />
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={form.durasi_menit}
                  onChange={(e) => setForm({ ...form, durasi_menit: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Tanggal Pelaksanaan
              </label>
              <input
                type="date"
                value={form.tanggal}
                onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Deskripsi / Rincian Menu Latihan
              </label>
              <div className="relative">
                <FileText
                  size={14}
                  className="text-[#6D7588] absolute left-3 top-3"
                />
                <textarea
                  rows={4}
                  placeholder="Contoh:&#10;1. Pemanasan & stretching (15 mnt)&#10;2. Rondo / kucing-kucingan (20 mnt)&#10;3. Passing drill segitiga (25 mnt)&#10;4. Small sided game (30 mnt)"
                  value={form.deskripsi}
                  onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setView('list')}
            className="bg-[#212121] hover:bg-black text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Save size={15} />
            <span>
              {saving
                ? 'Menyimpan...'
                : editingId
                ? 'Update Program'
                : 'Simpan Program'}
            </span>
          </button>
        </div>
      </form>
    )
  }

  // Tampilan List Program Latihan
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Dumbbell size={22} />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
              Program Latihan
            </h2>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Kelola jadwal materi, fokus latihan & durasi tim.
            </p>
          </div>
        </div>

        <button
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Tambah Program</span>
        </button>
      </div>

      {/* Pencarian & Filter */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 space-y-3">
        <div className="relative">
          <Search
            size={16}
            className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            placeholder="Cari judul program, fokus, atau materi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-medium text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
          />
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9FA6B2] mr-1">
            <Filter size={12} /> Filter:
          </span>
          {['Semua', 'Semua Usia', ...kategoriList.map((k) => k.nama)].map((kat) => {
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
      </div>

      {/* Daftar Card Program */}
      {loading ? (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-8 text-center text-xs font-bold text-[#6D7588]">
          Memuat program latihan...
        </div>
      ) : filteredPrograms.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
            <Dumbbell size={24} />
          </div>
          <p className="text-sm font-bold text-[#212121]">Belum ada program latihan</p>
          <p className="text-xs text-[#6D7588] mt-0.5">
            Tekan tombol Tambah Program untuk mulai menyusun menu latihan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredPrograms.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col justify-between gap-3 hover:border-[#00AA5B]/40 transition"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#212121] leading-snug">
                    {item.judul}
                  </h3>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditForm(item)}
                      className="w-8 h-8 flex items-center justify-center bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition cursor-pointer"
                      title="Edit program"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleHapus(item.id, item.judul)}
                      className="w-8 h-8 flex items-center justify-center bg-rose-600 text-white hover:bg-rose-700 rounded-lg transition cursor-pointer"
                      title="Hapus program"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center flex-wrap gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getKategoriBadgeStyle(
                      item.kategori
                    )}`}
                  >
                    <Tag size={9} /> {item.kategori}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${getFokusBadgeStyle(
                      item.fokus_latihan
                    )}`}
                  >
                    <Target size={9} /> {item.fokus_latihan}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#F0F3F7] text-[#212121] px-2 py-0.5 rounded-md">
                    <Clock size={9} className="text-[#00AA5B]" /> {item.durasi_menit} mnt
                  </span>
                </div>

                {item.deskripsi && (
                  <p className="text-xs text-[#6D7588] whitespace-pre-line leading-relaxed pt-1">
                    {item.deskripsi}
                  </p>
                )}
              </div>

              {item.tanggal && (
                <div className="pt-2.5 border-t border-[#F0F3F7] flex items-center gap-1.5 text-[11px] font-semibold text-[#6D7588]">
                  <Calendar size={12} className="text-amber-500" />
                  <span>
                    {new Date(item.tanggal).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Program Latihan?"
        message={`Program "${deleteTarget?.judul || ''}" akan dihapus permanen dan tidak bisa dikembalikan.`}
        loading={deleting}
        onConfirm={confirmHapus}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}