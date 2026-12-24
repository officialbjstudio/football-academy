import { Link } from 'react-router-dom'
import { QrCode, ShieldCheck, Calendar, Trophy, ArrowRight } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-emerald-600 text-lg">
            <Trophy size={24} />
            <span>FutsalAcademy</span>
          </div>
          <Link
            to="/login"
            className="bg-emerald-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-emerald-700 transition"
          >
            Login Pelatih
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 py-12 md:py-20 text-center space-y-6">
        <span className="inline-block bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
          Sistem Absensi Digital QR Code
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold leading-tight text-slate-900">
          Absen Latihan Futsal <br className="hidden md:block" />
          <span className="text-emerald-600">Cepat, Tertib & Transparan</span>
        </h1>
        <p className="text-slate-600 max-w-xl mx-auto text-sm md:text-base">
          Cukup tunjukkan kartu anggota di pinggir lapangan. Pelatih scan, kehadiran tercatat otomatis, dan orang tua bisa pantau langsung sisa kuota latihan anak dari rumah.
        </p>

        {/* Tombol Utama */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 bg-emerald-600 text-white font-bold px-6 py-3.5 rounded-2xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition"
          >
            <QrCode size={20} />
            Masuk sebagai Pelatih / Admin
          </Link>
          <Link
            to="/cek"
            className="inline-flex items-center justify-center gap-2 bg-white text-slate-700 border border-slate-300 font-bold px-6 py-3.5 rounded-2xl hover:bg-slate-100 transition"
          >
            Cek Kehadiran Siswa
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Fitur Singkat */}
      <section className="max-w-5xl mx-auto px-4 pb-16 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
            <QrCode size={22} />
          </div>
          <h3 className="font-bold text-lg">Scan Kartu Anggota</h3>
          <p className="text-sm text-slate-600">
            Anak nggak perlu bawa HP ke lapangan. Cukup bawa ID Card, pelatih scan langsung masuk ke database.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
            <Calendar size={22} />
          </div>
          <h3 className="font-bold text-lg">Rekap & Sisa Kuota</h3>
          <p className="text-sm text-slate-600">
            Status Hadir atau Terlambat terdeteksi otomatis, dan sisa kuota paket latihan langsung terpotong.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
            <ShieldCheck size={22} />
          </div>
          <h3 className="font-bold text-lg">Pantau Real-Time</h3>
          <p className="text-sm text-slate-600">
            Orang tua cukup masukkan ID kartu untuk memastikan anak sudah benar-benar sampai dan ikut latihan.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        © 2026 FutsalAcademy • Sistem Absensi QR Code
      </footer>
    </div>
  )
}