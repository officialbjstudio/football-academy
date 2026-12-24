import { useState } from 'react'
import { supabase } from '../../../supabaseClient'
import { ArrowLeft, Plus, Pencil, Trash2, Check, X, Tag } from 'lucide-react'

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

export default function KategoriManager({ kategoriList = [], onRefresh, onBack }) {
  const [namaBaru, setNamaBaru] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingNama, setEditingNama] = useState('')
  const [loading, setLoading] = useState(false)

  const handleTambah = async (e) => {
    e.preventDefault()
    if (!namaBaru.trim()) return

    setLoading(true)
    const { error } = await supabase.from('kategori').insert([{ nama: namaBaru.trim() }])
    setLoading(false)

    if (error) {
      alert('Gagal menambah kategori: ' + error.message)
      return
    }
    setNamaBaru('')
    onRefresh()
  }

  const handleUpdate = async (id) => {
    if (!editingNama.trim()) return

    setLoading(true)
    const { error } = await supabase
      .from('kategori')
      .update({ nama: editingNama.trim() })
      .eq('id', id)
    setLoading(false)

    if (error) {
      alert('Gagal mengubah kategori: ' + error.message)
      return
    }
    setEditingId(null)
    setEditingNama('')
    onRefresh()
  }

  const handleHapus = async (id, nama) => {
    if (!window.confirm(`Hapus kategori "${nama}"?`)) return

    const { error } = await supabase.from('kategori').delete().eq('id', id)
    if (error) {
      alert('Gagal menghapus kategori: ' + error.message)
      return
    }
    onRefresh()
  }

  return (
    <div className="space-y-4">
      {/* Header Solid */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-[#212121] hover:bg-black text-white flex items-center justify-center transition cursor-pointer shrink-0"
            title="Kembali"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-[#212121] truncate">
                Kelola Kategori
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full shrink-0">
                <Tag size={10} /> {kategoriList.length}
              </span>
            </div>
            <p className="text-xs text-[#6D7588] truncate">
              Tambah, edit, atau hapus kategori umur / kelas siswa.
            </p>
          </div>
        </div>
      </div>

      {/* Form Tambah Kategori */}
      <form
        onSubmit={handleTambah}
        className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Tag
            size={15}
            className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            placeholder="Nama kategori baru (misal: U-8, Putri, dll)"
            value={namaBaru}
            onChange={(e) => setNamaBaru(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>{loading ? 'Menyimpan...' : 'Tambah'}</span>
        </button>
      </form>

      {/* List Kategori */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] divide-y divide-[#F0F3F7] overflow-hidden">
        {kategoriList.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
              <Tag size={24} />
            </div>
            <p className="text-sm font-bold text-[#212121]">Belum ada kategori</p>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Tambahkan kategori umur seperti U-7, U-10, U-12, atau Senior di atas.
            </p>
          </div>
        ) : (
          kategoriList.map((kat) => (
            <div
              key={kat.id}
              className="p-3.5 flex items-center justify-between gap-2.5 hover:bg-[#F8FAFC] transition"
            >
              {editingId === kat.id ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="text"
                    value={editingNama}
                    onChange={(e) => setEditingNama(e.target.value)}
                    className="flex-1 bg-white border-2 border-[#00AA5B] rounded-lg px-3 py-1.5 text-xs font-bold text-[#212121] focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdate(kat.id)}
                    disabled={loading}
                    className="w-8 h-8 flex items-center justify-center bg-[#00AA5B] hover:bg-[#009450] text-white rounded-lg cursor-pointer shrink-0"
                    title="Simpan"
                  >
                    <Check size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="w-8 h-8 flex items-center justify-center bg-[#212121] hover:bg-black text-white rounded-lg cursor-pointer shrink-0"
                    title="Batal"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${getKategoriBadgeStyle(
                        kat.nama
                      )}`}
                    >
                      <Tag size={16} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-extrabold text-[#212121] truncate block">
                        {kat.nama}
                      </span>
                      <span
                        className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md mt-0.5 ${getKategoriBadgeStyle(
                          kat.nama
                        )}`}
                      >
                        Aktif
                      </span>
                    </div>
                  </div>

                  {/* Tombol Edit & Hapus Solid Sejajar */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(kat.id)
                        setEditingNama(kat.nama)
                      }}
                      className="w-8 h-8 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition cursor-pointer"
                      title="Edit kategori"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHapus(kat.id, kat.nama)}
                      className="w-8 h-8 flex items-center justify-center bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition cursor-pointer"
                      title="Hapus kategori"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}