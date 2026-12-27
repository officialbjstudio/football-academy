import { useState, useRef } from 'react'
import { supabase } from '../../supabaseClient'
import Toast from '../Toast'
import {
  User,
  Mail,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Save,
  LogOut,
  Trophy,
  Database,
  Smartphone,
  Camera,
  Phone,
  Award,
  MapPin,
  Briefcase,
  FileText
} from 'lucide-react'

export default function AkunTab({ session, onNotify }) {
  const user = session?.user
  const meta = user?.user_metadata || {}
  const email = user?.email || '-'
  const namaDefault = email !== '-' ? email.split('@')[0] : 'Pelatih'

  // Fallback toast lokal pakai komponen global Toast.jsx
  const [localToast, setLocalToast] = useState({ type: '', message: '' })

  const notify = (type, message) => {
    if (onNotify) {
      onNotify(type, message)
    } else {
      setLocalToast({ type, message })
    }
  }

  // State Identitas Pelatih
  const [profil, setProfil] = useState({
    nama_lengkap: meta.nama_lengkap || namaDefault,
    no_hp: meta.no_hp || '',
    lisensi: meta.lisensi || '',
    spesialisasi: meta.spesialisasi || 'Pelatih Kepala',
    alamat: meta.alamat || '',
    bio: meta.bio || '',
    foto_url: meta.foto_url || ''
  })
  const [fotoFile, setFotoFile] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(meta.foto_url || '')
  const [savingProfil, setSavingProfil] = useState(false)
  const fileInputRef = useRef(null)

  // State Ubah Password
  const [passwordBaru, setPasswordBaru] = useState('')
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const inisial = (profil.nama_lengkap || namaDefault).charAt(0).toUpperCase()

  const handlePilihFoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      notify('error', 'File harus berupa gambar (JPG/PNG/WEBP).')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      notify('error', 'Ukuran foto maksimal 2 MB.')
      return
    }

    setFotoFile(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  const handleSimpanProfil = async (e) => {
    e.preventDefault()
    setSavingProfil(true)

    let fotoUrlFinal = profil.foto_url
    let warningFoto = ''

    try {
      // 1. Upload foto jika user memilih file baru
      if (fotoFile) {
        const ext = fotoFile.name.split('.').pop() || 'jpg'
        const fileName = `pelatih/${user.id}-${Date.now()}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('siswa')
          .upload(fileName, fotoFile, { upsert: true })

        if (uploadError) {
          warningFoto = `Data disimpan, tapi foto gagal: ${uploadError.message} (pastikan bucket "siswa" sudah dibuat & ada policy INSERT).`
        } else {
          const { data: urlData } = supabase.storage
            .from('siswa')
            .getPublicUrl(fileName)
          fotoUrlFinal = urlData.publicUrl
        }
      }

      // 2. Simpan data identitas teks ke Supabase Auth user_metadata
      const payload = {
        nama_lengkap: profil.nama_lengkap.trim() || namaDefault,
        no_hp: profil.no_hp.trim(),
        lisensi: profil.lisensi.trim(),
        spesialisasi: profil.spesialisasi.trim() || 'Pelatih Kepala',
        alamat: profil.alamat.trim(),
        bio: profil.bio.trim(),
        foto_url: fotoUrlFinal
      }

      const { error } = await supabase.auth.updateUser({
        data: payload
      })

      if (error) throw error

      setProfil(payload)
      setFotoFile(null)

      if (warningFoto) {
        notify('error', warningFoto)
      } else {
        notify('success', 'Identitas pelatih berhasil disimpan!')
      }
    } catch (err) {
      notify('error', 'Gagal menyimpan identitas: ' + err.message)
    } finally {
      setSavingProfil(false)
    }
  }

  const handleUbahPassword = async (e) => {
    e.preventDefault()

    if (passwordBaru.length < 6) {
      notify('error', 'Password baru minimal 6 karakter.')
      return
    }

    if (passwordBaru !== konfirmasiPassword) {
      notify('error', 'Konfirmasi password tidak cocok.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: passwordBaru })
    setLoading(false)

    if (error) {
      notify('error', 'Gagal mengubah password: ' + error.message)
      return
    }

    setPasswordBaru('')
    setKonfirmasiPassword('')
    notify('success', 'Password berhasil diperbarui!')
  }

  const handleLogout = async () => {
    if (!window.confirm('Yakin ingin keluar dari akun?')) return
    await supabase.auth.signOut()
  }

  return (
    <div className="space-y-4">
      {/* Pakai komponen global Toast.jsx jika onNotify belum dikirim dari DashboardPage */}
      {!onNotify && (
        <Toast
          toast={localToast}
          onClose={() => setLocalToast({ type: '', message: '' })}
        />
      )}

      {/* Header Profil */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-2xl bg-[#00AA5B] text-white flex items-center justify-center font-extrabold text-2xl overflow-hidden border-2 border-[#E5E7E9]">
              {fotoPreview ? (
                <img
                  src={fotoPreview}
                  alt={profil.nama_lengkap}
                  className="w-full h-full object-cover"
                />
              ) : (
                inisial
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#212121] hover:bg-black text-white flex items-center justify-center border-2 border-white cursor-pointer transition"
              title="Ganti Foto Profil"
            >
              <Camera size={13} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePilihFoto}
              className="hidden"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#212121] truncate">
                {profil.nama_lengkap || namaDefault}
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full shrink-0">
                <ShieldCheck size={11} /> {profil.spesialisasi || 'Pelatih'}
              </span>
            </div>
            <p className="text-xs text-[#6D7588] flex items-center gap-1.5 mt-1 truncate">
              <Mail size={13} className="text-[#00AA5B] shrink-0" />
              <span className="truncate">{email}</span>
            </p>
            {profil.lisensi && (
              <p className="text-[11px] font-semibold text-amber-600 flex items-center gap-1 mt-0.5 truncate">
                <Award size={12} className="shrink-0" />
                <span>{profil.lisensi}</span>
              </p>
            )}
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <LogOut size={15} />
          <span>Keluar Akun</span>
        </button>
      </div>

      {/* Form Identitas Lengkap Pelatih */}
      <form
        onSubmit={handleSimpanProfil}
        className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#F0F3F7]">
          <div className="w-9 h-9 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <User size={17} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#212121]">
              Identitas Lengkap Pelatih
            </h3>
            <p className="text-[11px] text-[#6D7588]">
              Lengkapi data diri dan foto profil pelatih Barudak FC.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Nama Lengkap *
            </label>
            <div className="relative">
              <User
                size={14}
                className="text-[#00AA5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Nama lengkap pelatih"
                value={profil.nama_lengkap}
                onChange={(e) => setProfil({ ...profil, nama_lengkap: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              No. WhatsApp / HP
            </label>
            <div className="relative">
              <Phone
                size={14}
                className="text-blue-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="tel"
                placeholder="08xxxxxxxxxx"
                value={profil.no_hp}
                onChange={(e) => setProfil({ ...profil, no_hp: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Jabatan / Spesialisasi
            </label>
            <div className="relative">
              <Briefcase
                size={14}
                className="text-indigo-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <select
                value={profil.spesialisasi}
                onChange={(e) => setProfil({ ...profil, spesialisasi: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              >
                <option value="Pelatih Kepala">Pelatih Kepala</option>
                <option value="Asisten Pelatih">Asisten Pelatih</option>
                <option value="Pelatih Kiper">Pelatih Kiper</option>
                <option value="Pelatih Fisik">Pelatih Fisik</option>
                <option value="Admin / Manajer">Admin / Manajer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Lisensi Kepelatihan
            </label>
            <div className="relative">
              <Award
                size={14}
                className="text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Contoh: Lisensi D Nasional / C AFC"
                value={profil.lisensi}
                onChange={(e) => setProfil({ ...profil, lisensi: e.target.value })}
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
                className="text-rose-500 absolute left-3 top-3 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Contoh: Jl. Raya Cihamerang, Sukabumi"
                value={profil.alamat}
                onChange={(e) => setProfil({ ...profil, alamat: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Bio / Catatan Singkat
            </label>
            <div className="relative">
              <FileText
                size={14}
                className="text-[#6D7588] absolute left-3 top-3 pointer-events-none"
              />
              <textarea
                rows={3}
                placeholder="Contoh: Melatih kelompok usia U-10 & U-12 sejak 2022..."
                value={profil.bio}
                onChange={(e) => setProfil({ ...profil, bio: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 bg-[#F0F3F7] hover:bg-[#E5E7E9] text-[#212121] text-xs font-bold px-3.5 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Camera size={15} />
            <span>{fotoFile ? 'Ganti Foto Lagi' : 'Upload Foto'}</span>
          </button>

          <button
            type="submit"
            disabled={savingProfil}
            className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Save size={15} />
            <span>{savingProfil ? 'Menyimpan...' : 'Simpan Identitas'}</span>
          </button>
        </div>
      </form>

      {/* Info Ringkas Akun & Sistem */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Trophy size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#6D7588]">Aplikasi</p>
            <p className="text-sm font-extrabold text-[#212121] truncate">
              Barudak FC Academy
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Database size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#6D7588]">Status Database</p>
            <p className="text-sm font-extrabold text-[#00AA5B] truncate">
              Terhubung (Live)
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Smartphone size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#6D7588]">Mode Tampilan</p>
            <p className="text-sm font-extrabold text-[#212121] truncate">
              Mobile & Desktop
            </p>
          </div>
        </div>
      </div>

      {/* Form Keamanan / Ubah Password */}
      <form
        onSubmit={handleUbahPassword}
        className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#F0F3F7]">
          <div className="w-9 h-9 rounded-xl bg-[#212121] text-white flex items-center justify-center shrink-0">
            <Lock size={17} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#212121]">Keamanan Akun</h3>
            <p className="text-[11px] text-[#6D7588]">
              Perbarui password login kamu secara berkala agar akun tetap aman.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Password Baru
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 6 karakter"
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-3.5 pr-10 py-2.5 text-xs font-medium text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6D7588] hover:text-[#212121] cursor-pointer"
                title={showPassword ? 'Sembunyikan' : 'Tampilkan'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Konfirmasi Password Baru
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Ulangi password baru"
              value={konfirmasiPassword}
              onChange={(e) => setKonfirmasiPassword(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-medium text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
              required
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Save size={15} />
            <span>{loading ? 'Menyimpan...' : 'Simpan Password'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}