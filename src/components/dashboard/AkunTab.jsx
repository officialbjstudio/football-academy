import { Link } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { User, ShieldCheck, ExternalLink, LogOut } from 'lucide-react'

export default function AkunTab({ session }) {
  return (
    <div className="space-y-3">
      {/* Kartu Profil Pelatih */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3.5">
        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
          <User size={24} />
        </div>
        <div className="overflow-hidden">
          <h2 className="font-bold text-sm text-slate-800 truncate">{session.user.email}</h2>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-0.5">
            <ShieldCheck size={13} />
            <span>Pelatih / Admin Aktif</span>
          </div>
        </div>
      </div>

      {/* Aturan Jam Latihan */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-2">
        <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wide">
          Aturan Absensi
        </h3>
        <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2.5 rounded-xl">
          <span className="text-slate-600">Batas Jam Hadir</span>
          <span className="font-bold text-emerald-600">16:15 WIB</span>
        </div>
        <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2.5 rounded-xl">
          <span className="text-slate-600">Status Lewat Jam</span>
          <span className="font-bold text-amber-500">Terlambat</span>
        </div>
      </div>

      {/* Pintasan & Logout */}
      <div className="bg-white p-2 rounded-2xl border border-slate-100 shadow-sm space-y-1">
        <Link
          to="/cek"
          className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
        >
          <span>Buka Portal Cek Siswa</span>
          <ExternalLink size={15} className="text-slate-400" />
        </Link>
        <button
          onClick={() => supabase.auth.signOut()}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-red-50 text-xs font-semibold text-red-600 transition cursor-pointer"
        >
          <span>Keluar dari Akun</span>
          <LogOut size={15} />
        </button>
      </div>
    </div>
  )
}