import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../supabaseClient'
import ConfirmModal from '../ConfirmModal'
import {
  Tag,
  Shield,
  Target,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Database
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

function CrudSection({
  title,
  subtitle,
  tableName,
  icon: Icon,
  iconBg,
  placeholder,
  badgeMode = 'default', // 'kategori' | 'fokus' | 'default'
  onNotify
}) {
  const [items, setItems] = useState([])
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [loading, setLoading] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null) // { id, nama }
  const [deleting, setDeleting] = useState(false)

  const notify = (type, message) => {
    if (onNotify) {
      onNotify(type, message)
    } else {
      alert(message)
    }
  }

  const fetchItems = useCallback(async () => {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .order('id', { ascending: true })
    if (!error && data) setItems(data)
  }, [tableName])

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .order('id', { ascending: true })
      if (!isMounted) return
      if (!error && data) setItems(data)
    }

    loadInitial()

    return () => {
      isMounted = false
    }
  }, [tableName])

  const handleAdd = async (e) => {
    e.preventDefault()
    const val = newName.trim()
    if (!val) return

    setLoading(true)
    const { error } = await supabase.from(tableName).insert([{ nama: val }])
    setLoading(false)

    if (error) {
      notify('error', `Gagal menambah ${title}: ` + error.message)
      return
    }
    setNewName('')
    notify('success', `"${val}" berhasil ditambahkan ke ${title}!`)
    fetchItems()
  }

  const handleUpdate = async (id) => {
    const val = editingName.trim()
    if (!val) return

    const { error } = await supabase
      .from(tableName)
      .update({ nama: val })
      .eq('id', id)
    if (error) {
      notify('error', `Gagal memperbarui ${title}: ` + error.message)
      return
    }
    setEditingId(null)
    setEditingName('')
    notify('success', `Data ${title} berhasil diperbarui!`)
    fetchItems()
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', deleteTarget.id)
    setDeleting(false)

    if (error) {
      setDeleteTarget(null)
      notify('error', `Gagal menghapus ${title}: ` + error.message)
      return
    }

    const nama = deleteTarget.nama
    setDeleteTarget(null)
    notify('success', `"${nama}" berhasil dihapus dari ${title}!`)
    fetchItems()
  }

  return (
    <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden flex flex-col">
      {/* Header Section */}
      <div className="px-4 py-3.5 border-b border-[#F0F3F7] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg text-white flex items-center justify-center shrink-0 ${iconBg}`}
          >
            <Icon size={15} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#212121] truncate">
              {title}
            </h3>
            <p className="text-[11px] text-[#6D7588] truncate">{subtitle}</p>
          </div>
        </div>
        <span className="text-[11px] font-bold text-[#6D7588] shrink-0">
          {items.length} data
        </span>
      </div>

      {/* Form Tambah */}
      <form
        onSubmit={handleAdd}
        className="p-3.5 border-b border-[#F0F3F7] bg-[#F8FAFC] flex gap-2"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-white border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-medium text-[#212121] focus:outline-none focus:border-[#00AA5B] transition"
        />
        <button
          type="submit"
          disabled={loading || !newName.trim()}
          className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-50 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer shrink-0"
        >
          <Plus size={14} />
          <span>Tambah</span>
        </button>
      </form>

      {/* Daftar Item */}
      {items.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-xs font-bold text-[#212121]">Belum ada data</p>
          <p className="text-[11px] text-[#6D7588] mt-0.5">
            Tambahkan data baru melalui kolom di atas.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F0F3F7]">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-3.5 flex items-center justify-between gap-2 hover:bg-[#F8FAFC] transition"
            >
              {editingId === item.id ? (
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="flex-1 bg-white border border-[#00AA5B] rounded-lg px-3 py-1.5 text-xs font-bold text-[#212121] focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdate(item.id)}
                    className="p-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white rounded-lg transition cursor-pointer"
                    title="Simpan"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="p-1.5 bg-[#212121] hover:bg-black text-white rounded-lg transition cursor-pointer"
                    title="Batal"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <>
                  {badgeMode === 'kategori' ? (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md ${getKategoriBadgeStyle(
                        item.nama
                      )}`}
                    >
                      <Tag size={10} /> {item.nama}
                    </span>
                  ) : badgeMode === 'fokus' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#212121]">
                      <Target size={13} className="text-[#00AA5B]" />
                      {item.nama}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#212121]">
                      <Shield size={13} className="text-blue-600" />
                      {item.nama}
                    </span>
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id)
                        setEditingName(item.nama)
                      }}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: item.id, nama: item.nama })}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Hapus ${title}?`}
        message={`"${deleteTarget?.nama || ''}" akan dihapus permanen dari ${title}.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default function MasterDataTab({ onNotify }) {
  return (
    <div className="space-y-4">
      {/* Header Seragam dengan LaporanTab */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Database size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
                Master Data Akademi
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                CRUD
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Kelola kelompok usia, posisi bermain, dan fokus latihan Football Academy Barudak FC.
            </p>
          </div>
        </div>
      </div>

      {/* Grid CRUD Master Data */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CrudSection
          title="Kelompok Usia / Kategori"
          subtitle="Contoh: U-8, U-10, U-12, U-15, Senior"
          tableName="kategori"
          icon={Tag}
          iconBg="bg-amber-500"
          placeholder="Ketik kategori baru (mis: U-14)..."
          badgeMode="kategori"
          onNotify={onNotify}
        />
        <CrudSection
          title="Posisi Bermain"
          subtitle="Contoh: Kiper, Bek, Gelandang, Penyerang"
          tableName="posisi"
          icon={Shield}
          iconBg="bg-blue-600"
          placeholder="Ketik posisi baru..."
          badgeMode="default"
          onNotify={onNotify}
        />
        <div className="md:col-span-2">
          <CrudSection
            title="Fokus Latihan"
            subtitle="Opsi ini otomatis muncul di dropdown Program Latihan"
            tableName="fokus_latihan"
            icon={Target}
            iconBg="bg-[#00AA5B]"
            placeholder="Ketik fokus latihan baru (mis: Dribbling & Agility)..."
            badgeMode="fokus"
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  )
}