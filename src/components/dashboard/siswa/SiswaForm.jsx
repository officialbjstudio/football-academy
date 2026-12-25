import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../../supabaseClient'
import {
  ArrowLeft,
  Save,
  User,
  QrCode,
  Tag,
  Phone,
  MapPin,
  RefreshCw,
  Shield,
  Camera,
  Trash2
} from 'lucide-react'

const DEFAULT_POSISI = ['Kiper', 'Pemain Belakang', 'Gelandang', 'Penyerang', 'Belum Ditentukan']

// Sesuaikan nama bucket ini dengan nama bucket foto di Supabase Storage kamu
const STORAGE_BUCKET = 'siswa'

export default function SiswaForm({ initialData, kategoriList = [], onSaved, onCancel }) {
  const isEdit = Boolean(initialData?.id)
  const [loading, setLoading] = useState(false)
  const [posisiList, setPosisiList] = useState(DEFAULT_POSISI)

  const fileInputRef = useRef(null)
  const [fotoFile, setFotoFile] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(initialData?.foto_url || '')
  const [hapusFoto, setHapusFoto] = useState(false)

  const [form, setForm] = useState({
    nama: initialData?.nama || '',
    kode_qr: initialData?.kode_qr || '',
    kategori: initialData?.kategori || kategoriList[0]?.nama || '',
    jenis_kelamin: initialData?.jenis_kelamin || 'L',
    tanggal_lahir: initialData?.tanggal_lahir || '',
    posisi: initialData?.posisi || 'Belum Ditentukan',
    nama_ortu: initialData?.nama_ortu || '',
    no_hp_ortu: initialData?.no_hp_ortu || '',
    alamat: initialData?.alamat || ''
  })

  // Ambil daftar posisi langsung dari Master Data (tabel posisi)
  useEffect(() => {
    let isMounted = true

    async function loadPosisi() {
      const { data, error } = await supabase
        .from('posisi')
        .select('nama')
        .order('id', { ascending: true })

      if (!isMounted || error || !data || data.length === 0) return

      const list = data.map((p) => p.nama)
      setPosisiList(list)
      if (!isEdit) {
        setForm((prev) => ({
          ...prev,
          posisi: list.includes(prev.posisi) ? prev.posisi : list[0]
        }))
      }
    }

    loadPosisi()

    return () => {
      isMounted = false
    }
  }, [isEdit])

  const generateKodeQR = () => {
    const random = Math.floor(1000 + Math.random() * 9000)
    return `BRK-${random}`
  }

  const handlePilihFoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Pilih file gambar (JPG, PNG, atau WEBP).')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran foto maksimal 2MB.')
      return
    }

    setFotoFile(file)
    setHapusFoto(false)
    setFotoPreview(URL.createObjectURL(file))
  }

  const handleHapusFoto = () => {
    setFotoFile(null)
    setFotoPreview('')
    setHapusFoto(true)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nama.trim()) return

    setLoading(true)

    let finalFotoUrl = initialData?.foto_url || null

    if (hapusFoto) {
      finalFotoUrl = null
    }

    if (fotoFile) {
      const ext = fotoFile.name.split('.').pop() || 'jpg'
      const fileName = `siswa-${Date.now()}-${Math.floor(Math.random() * 1000)}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, fotoFile, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) {
        setLoading(false)
        alert('Gagal mengunggah foto: ' + uploadError.message)
        return
      }

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(fileName)

      finalFotoUrl = urlData?.publicUrl || null
    }

    const payload = {
      nama: form.nama.trim(),
      kode_qr: form.kode_qr.trim() || generateKodeQR(),
      kategori: form.kategori,
      jenis_kelamin: form.jenis_kelamin,
      tanggal_lahir: form.tanggal_lahir || null,
      posisi: form.posisi,
      nama_ortu: form.nama_ortu.trim() || null,
      no_hp_ortu: form.no_hp_ortu.trim() || null,
      no_wa_ortu: form.no_hp_ortu.trim() || null,
      alamat: form.alamat.trim() || null,
      foto_url: finalFotoUrl
    }

    const { error } = isEdit
      ? await supabase.from('siswa').update(payload).eq('id', initialData.id)
      : await supabase.from('siswa').insert([payload])

    setLoading(false)

    if (error) {
      alert(`Gagal ${isEdit ? 'memperbarui' : 'menambah'} siswa: ` + error.message)
      return
    }

    onSaved()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Header Solid */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="w-10 h-10 rounded-xl bg-[#212121] hover:bg-black text-white flex items-center justify-center transition cursor-pointer shrink-0"
            title="Kembali"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-[#212121] truncate">
                {isEdit ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <span
                className={`inline-flex items-center text-[10px] font-bold text-white px-2 py-0.5 rounded-full shrink-0 ${
                  isEdit ? 'bg-blue-600' : 'bg-[#00AA5B]'
                }`}
              >
                {isEdit ? 'Edit' : 'Baru'}
              </span>
            </div>
            <p className="text-xs text-[#6D7588] truncate">
              Lengkapi identitas pemain, foto profil, dan kontak orang tua / wali.
            </p>
          </div>
        </div>
      </div>

      {/* Identitas Anak */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-4">
        <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F0F3F7]">
          <div className="w-8 h-8 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <User size={16} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#212121]">Identitas Pemain</h3>
            <p className="text-[11px] text-[#6D7588]">
              Data utama profil siswa dan kartu QR absensi.
            </p>
          </div>
        </div>

        {/* Upload / Edit Foto Profil */}
        <div className="flex items-center gap-4 p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7E9]">
          <div className="w-16 h-16 rounded-2xl bg-[#00AA5B] text-white flex items-center justify-center font-extrabold text-xl uppercase overflow-hidden shrink-0 border-2 border-white shadow-sm">
            {fotoPreview ? (
              <img
                src={fotoPreview}
                alt="Preview Foto"
                className="w-full h-full object-cover"
              />
            ) : (
              form.nama?.charAt(0) || <User size={24} />
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-extrabold text-[#212121]">Foto Profil Siswa</p>
            <p className="text-[11px] text-[#6D7588]">
              Format JPG/PNG, maksimal 2MB.
            </p>
            <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePilihFoto}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                <Camera size={13} />
                <span>{fotoPreview ? 'Ganti Foto' : 'Pilih Foto'}</span>
              </button>

              {fotoPreview && (
                <button
                  type="button"
                  onClick={handleHapusFoto}
                  className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Nama Lengkap *
            </label>
            <input
              type="text"
              placeholder="Contoh: Budi Santoso"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Kode QR (Kosongkan = otomatis)
            </label>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <QrCode
                  size={15}
                  className="text-[#00AA5B] absolute left-3 top-1/2 -translate-y-1/2"
                />
                <input
                  type="text"
                  placeholder="BRK-1234"
                  value={form.kode_qr}
                  onChange={(e) => setForm({ ...form, kode_qr: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3 py-2.5 text-xs font-mono font-bold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                />
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, kode_qr: generateKodeQR() })}
                className="px-3 bg-[#212121] hover:bg-black text-white rounded-lg transition cursor-pointer shrink-0"
                title="Buat Kode QR Acak"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Kategori / Kelompok Usia *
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
                {kategoriList.length === 0 ? (
                  <option value="">Belum ada kategori</option>
                ) : (
                  kategoriList.map((k) => (
                    <option key={k.id} value={k.nama}>
                      {k.nama}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Jenis Kelamin
            </label>
            <select
              value={form.jenis_kelamin}
              onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value })}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Tanggal Lahir
            </label>
            <input
              type="date"
              value={form.tanggal_lahir}
              onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value })}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Posisi Bermain
            </label>
            <div className="relative">
              <Shield
                size={14}
                className="text-blue-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <select
                value={form.posisi}
                onChange={(e) => setForm({ ...form, posisi: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              >
                {posisiList.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Kontak Orang Tua / Wali */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-4">
        <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#F0F3F7]">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Phone size={16} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#212121]">
              Orang Tua / Wali & Alamat
            </h3>
            <p className="text-[11px] text-[#6D7588]">
              Informasi kontak darurat dan domisili siswa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Nama Orang Tua / Wali
            </label>
            <input
              type="text"
              placeholder="Contoh: Pak Ahmad"
              value={form.nama_ortu}
              onChange={(e) => setForm({ ...form, nama_ortu: e.target.value })}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              No. HP / WhatsApp Ortu
            </label>
            <div className="relative">
              <Phone
                size={14}
                className="text-[#00AA5B] absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="tel"
                placeholder="Contoh: 081234567890"
                value={form.no_hp_ortu}
                onChange={(e) => setForm({ ...form, no_hp_ortu: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Alamat Lengkap
            </label>
            <div className="relative">
              <MapPin
                size={14}
                className="text-amber-500 absolute left-3 top-3"
              />
              <textarea
                rows={3}
                placeholder="Tulis alamat tempat tinggal siswa..."
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tombol Aksi Solid */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="bg-[#212121] hover:bg-black text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
        >
          <Save size={15} />
          <span>{loading ? 'Menyimpan...' : isEdit ? 'Update Siswa' : 'Simpan Siswa'}</span>
        </button>
      </div>
    </form>
  )
}