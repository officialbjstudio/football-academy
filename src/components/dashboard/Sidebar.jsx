import { useState, useEffect } from 'react'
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
  BarChart3,
  Database,
  Settings,
  Award,
  Shield,
  Dumbbell,
  Trash2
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
      { id: 'program', label: 'Program Latihan', icon: Dumbbell },
      { id: 'formasi', label: 'Formasi Tim', icon: Shield },
      { id: 'evaluasi', label: 'Evaluasi Kelas', icon: Award },
      { id: 'iuran', label: 'Iuran SPP', icon: Wallet },
      { id: 'kartu', label: 'Cetak Kartu', icon: CreditCard },
      { id: 'master', label: 'Master Data', icon: Database }
    ]
  },
  {
    title: 'Lainnya',
    items: [
      { id: 'laporan', label: 'Laporan', icon: BarChart3 },
      { id: 'bersih', label: 'Bersihkan Data', icon: Trash2 },
      { id: 'pengaturan', label: 'Identitas & Logo', icon: Settings },
      { id: 'akun', label: 'Akun', icon: User }
    ]
  }
]

export default function Sidebar({ activeTab, onNavigate }) {
  const [brand, setBrand] = useState({
    nama_akademi: 'Football Academy Barudak FC',
    subtitle: 'Sistem Absensi Digital QR Code',
    logo_url: ''
  })

  useEffect(() => {
    let isMounted = true

    async function loadBrand() {
      const { data } = await supabase
        .from('pengaturan')
        .select('nama_akademi, subtitle, logo_url')
        .eq('id', 1)
        .single()

      if (!isMounted || !data) return
      setBrand({
        nama_akademi: data.nama_akademi || 'Football Academy Barudak FC',
        subtitle: data.subtitle || 'Sistem Absensi Digital QR Code',
        logo_url: data.logo_url || ''
      })
    }

    loadBrand()

    return () => {
      isMounted = false
    }
  }, [activeTab])

  const handleLogout = () => {
    try {
      localStorage.removeItem('barudak_active_tab')
    } catch {
      // Abaikan
    }
    supabase.auth.signOut()
  }

  return (
    <aside className="hidden md:flex md:flex-col w-64 bg-white border-r border-[#E5E7E9] sticky top-0 h-screen shrink-0">
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Brand Header */}
      <div className="px-4 h-16 border-b border-[#E5E7E9] flex items-center gap-2.5 shrink-0">
        <div className="w-9 h-9 bg-[#00AA5B] text-white rounded-lg flex items-center justify-center overflow-hidden shrink-0">
          {brand.logo_url ? (
            <img
              src={brand.logo_url}
              alt="Logo"
              className="w-full h-full object-contain bg-white p-0.5"
            />
          ) : (
            <Trophy size={18} />
          )}
        </div>
        <div className="leading-tight min-w-0">
          <span className="font-extrabold text-[#212121] text-xs tracking-tight block truncate">
            {brand.nama_akademi}
          </span>
          <span className="text-[10px] font-medium text-[#6D7588] block truncate">
            {brand.subtitle}
          </span>
        </div>
      </div>

      {/* Tombol Aksi Utama (Scan QR) */}
      <div className="p-3.5 pb-2 shrink-0">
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

      {/* Navigasi Terkelompok (Tanpa Scrollbar) */}
      <nav className="no-scrollbar px-3 py-1.5 flex-1 space-y-3 overflow-y-auto">
        {menuGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-[#9FA6B2]">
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
                    className={`relative w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm transition cursor-pointer ${
                      isActive
                        ? 'bg-[#E6F7EE] text-[#00AA5B] font-bold'
                        : 'text-[#6D7588] font-medium hover:bg-[#F5F7F9] hover:text-[#212121]'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-[#00AA5B] rounded-r-full" />
                    )}
                    <Icon size={17} strokeWidth={isActive ? 2.4 : 2} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Logout */}
      <div className="p-3 border-t border-[#E5E7E9] shrink-0">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-50 transition cursor-pointer"
        >
          <LogOut size={18} />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  )
}