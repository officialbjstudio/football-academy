import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import {
  User,
  Mail,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Save,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Database,
  Smartphone
} from 'lucide-react'

export default function AkunTab({ session }) {
  const email = session?.user?.email || '-'
  const namaAwal = email !== '-' ? email.split('@')[0] : 'Pelatih'
  const inisial = namaAwal.charAt(0).toUpperCase()

  const [passwordBaru, setPasswordBaru] = useState('')
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState({ type: '', message: '' })

  const handleUbahPassword = async (e) => {
    e.preventDefault()
    setStatus({ type: '', message: '' })

    if (passwordBaru.length < 6) {
      setStatus({ type: 'error', message: 'Password baru minimal 6 karakter.' })
      return
    }

    if (passwordBaru !== konfirmasiPassword) {
      setStatus({ type: 'error', message: 'Konfirmasi password tidak cocok.' })
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: passwordBaru })
    setLoading(false)

    if (error) {
      setStatus({ type: 'error', message: 'Gagal mengubah password: ' + error.message })
      return
    }

    setPasswordBaru('')
    setKonfirmasiPassword('')
    setStatus({ type: 'success', message: 'Password berhasil diperbarui!' })
  }

  const handleLogout = async () => {
    if (!window.confirm('Yakin ingin keluar dari akun?')) return
    await supabase.auth.signOut()
  }

  return (
    <div className="space-y-4">
      {/* Header Profil */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#00AA5B] text-white flex items-center justify-center font-extrabold text-2xl shrink-0">
            {inisial}
          </div>
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#212121] truncate capitalize">
                {namaAwal}
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full shrink-0">
                <ShieldCheck size={11} /> Pelatih
              </span>
            </div>
            <p className="text-xs text-[#6D7588] flex items-center gap-1.5 mt-1 truncate">
              <Mail size={13} className="text-[#00AA5B] shrink-0" />
              <span className="truncate">{email}</span>
            </p>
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

      {/* Info Ringkas Akun & Sistem */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Trophy size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#6D7588]">Aplikasi</p>
            <p className="text-sm font-extrabold text-[#212121] truncate">
              FutsalHub Academy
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

        {status.message && (
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-bold text-white ${
              status.type === 'success' ? 'bg-[#00AA5B]' : 'bg-rose-600'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 size={16} className="shrink-0" />
            ) : (
              <AlertCircle size={16} className="shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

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

      {/* Catatan Akun */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
          <User size={17} />
        </div>
        <div className="text-xs text-[#6D7588] leading-relaxed">
          <p className="font-bold text-[#212121] mb-0.5">Informasi Akses</p>
          <p>
            Akun ini terhubung langsung ke sistem autentikasi Supabase. Pastikan tidak membagikan
            password kepada pihak lain agar data absensi dan siswa tetap terjaga.
          </p>
        </div>
      </div>
    </div>
  )
}