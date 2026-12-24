import {
  LogOut,
  QrCode,
  Users,
  ClipboardList,
  Trophy,
  Home,
  User,
  Calendar,
  Wallet,
  CreditCard,
  BarChart3
} from 'lucide-react'
import { supabase } from '../../supabaseClient'

const menuGroups = [
  {
    title: 'Utama',
    items: [
      { id: 'beranda', label: 'Beranda', icon: Home },
      { id: 'siswa', label: 'Data Siswa', icon: Users },
      { id: 'rekap', label: 'Rekap Absensi', icon: ClipboardList }
    ]
  },
  {
    title: 'Operasional',
    items: [
      { id: 'jadwal', label: 'Jadwal Latihan', icon: Calendar },
      { id: 'iuran', label: 'Iuran SPP', icon: Wallet },
      { id: 'kartu', label: 'Cetak Kartu', icon: CreditCard }
    ]
  },
  {
    title: 'Lainnya',
    items: [
      { id: 'laporan', label: 'Laporan', icon: BarChart3 },
      { id: 'akun', label: 'Pengaturan', icon: User }
    ]
  }
]

export default function Sidebar({ activeTab, onNavigate }) {
  return (
    <aside className="hidden md:flex md:flex-col w-64 bg-white border-r border-[#E5E7E9] sticky top-0 h-screen shrink-0">
      {/* Brand Header */}
      <div className="px-5 h-16 border-b border-[#E5E7E9] flex items-center gap-2.5">
        <div className="w-8 h-8 bg-[#00AA5B] text-white rounded-lg flex items-center justify-center shrink-0">
          <Trophy size={17} />
        </div>
        <div className="leading-tight">
          <span className="font-extrabold text-[#00AA5B] text-base tracking-tight block">
            futsal<span className="text-[#212121]">hub</span>
          </span>
          <span className="text-[10px] font-semibold text-[#6D7588] tracking-wide uppercase">
            Academy Panel
          </span>
        </div>
      </div>

      {/* Tombol Aksi Utama (Scan QR) */}
      <div className="p-4 pb-2">
        <button
          onClick={() => onNavigate('scan')}
          className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition cursor-pointer ${
            activeTab === 'scan'
              ? 'bg-[#008C4B] text-white ring-2 ring-[#00AA5B]/30'
              : 'bg-[#00AA5B] hover:bg-[#009450] text-white'
          }`}
        >
          <QrCode size={18} />
          <span>Scan QR Sekarang</span>
        </button>
      </div>

      {/* Navigasi Terkelompok */}
      <nav className="px-3 py-2 flex-1 space-y-4 overflow-y-auto">
        {menuGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9FA6B2]">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition cursor-pointer ${
                      isActive
                        ? 'bg-[#E6F7EE] text-[#00AA5B] font-bold'
                        : 'text-[#6D7588] font-medium hover:bg-[#F5F7F9] hover:text-[#212121]'
                    }`}
                  >
                    {/* Indikator garis hijau aktif di kiri */}
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-[#00AA5B] rounded-r-full" />
                    )}
                    <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Logout */}
      <div className="p-3 border-t border-[#E5E7E9]">
        <button
          onClick={() => supabase.auth.signOut()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-50 transition cursor-pointer"
        >
          <LogOut size={18} />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  )
}