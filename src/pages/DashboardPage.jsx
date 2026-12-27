import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { LogOut, QrCode, Users, ClipboardList, Trophy, Home, User } from 'lucide-react'

import Toast from '../components/Toast'
import Sidebar from '../components/dashboard/Sidebar'
import BerandaTab from '../components/dashboard/BerandaTab'
import SiswaTab from '../components/dashboard/SiswaTab'
import ScannerTab from '../components/dashboard/ScannerTab'
import RekapTab from '../components/dashboard/RekapTab'
import AkunTab from '../components/dashboard/AkunTab'
import JadwalTab from '../components/dashboard/JadwalTab'
import FormasiTab from '../components/dashboard/FormasiTab'
import EvaluasiTab from '../components/dashboard/EvaluasiTab'
import IuranTab from '../components/dashboard/IuranTab'
import KartuTab from '../components/dashboard/KartuTab'
import LaporanTab from '../components/dashboard/LaporanTab'
import MasterDataTab from '../components/dashboard/MasterDataTab'
import PengaturanTab from '../components/dashboard/PengaturanTab'
import ProgramLatihanTab from '../components/dashboard/ProgramLatihanTab'
import BersihDataTab from '../components/dashboard/BersihDataTab'

export default function DashboardPage({ session }) {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return localStorage.getItem('barudak_active_tab') || 'beranda'
    } catch {
      return 'beranda'
    }
  })
  const [siswaList, setSiswaList] = useState([])
  const [rekapList, setRekapList] = useState([])
  const [brand, setBrand] = useState({
    nama_akademi: 'Football Academy Barudak FC',
    logo_url: ''
  })

  // State Toast Global
  const [toast, setToast] = useState({ type: '', message: '' })

  const showToast = useCallback((type, message) => {
    setToast({ type, message })
  }, [])

  // Data Profil Pelatih dari user_metadata
  const userMeta = session?.user?.user_metadata || {}
  const email = session?.user?.email || ''
  const namaPelatih = userMeta.nama_lengkap || (email ? email.split('@')[0] : 'Pelatih')
  const fotoPelatih = userMeta.foto_url || ''
  const jabatanPelatih = userMeta.spesialisasi || 'Pelatih'
  const inisialPelatih = namaPelatih.charAt(0).toUpperCase()

  useEffect(() => {
    try {
      localStorage.setItem('barudak_active_tab', activeTab)
    } catch {
      // Abaikan jika storage diblokir
    }
  }, [activeTab])

  useEffect(() => {
    let isMounted = true

    async function loadBrand() {
      const { data } = await supabase
        .from('pengaturan')
        .select('nama_akademi, logo_url')
        .eq('id', 1)
        .single()

      if (!isMounted || !data) return
      setBrand({
        nama_akademi: data.nama_akademi || 'Football Academy Barudak FC',
        logo_url: data.logo_url || ''
      })
    }

    loadBrand()

    return () => {
      isMounted = false
    }
  }, [activeTab])

  const fetchAllData = useCallback(async () => {
    const [{ data: siswa }, { data: rekap }] = await Promise.all([
      supabase.from('siswa').select('*').order('created_at', { ascending: false }),
      supabase
        .from('absensi')
        .select('*, siswa(nama, kode_qr, kategori)')
        .order('created_at', { ascending: false })
        .limit(50)
    ])

    if (siswa) setSiswaList(siswa)
    if (rekap) setRekapList(rekap)
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      const [{ data: siswa }, { data: rekap }] = await Promise.all([
        supabase.from('siswa').select('*').order('created_at', { ascending: false }),
        supabase
          .from('absensi')
          .select('*, siswa(nama, kode_qr, kategori)')
          .order('created_at', { ascending: false })
          .limit(50)
      ])

      if (!isMounted) return
      if (siswa) setSiswaList(siswa)
      if (rekap) setRekapList(rekap)
    }

    loadInitial()

    return () => {
      isMounted = false
    }
  }, [])

  const handleLogout = () => {
    try {
      localStorage.removeItem('barudak_active_tab')
    } catch {
      // Abaikan
    }
    supabase.auth.signOut()
  }

  const pageTitles = {
    beranda: 'Beranda',
    siswa: 'Data Siswa',
    scan: 'Scan QR',
    rekap: 'Rekap Absensi',
    akun: 'Akun',
    jadwal: 'Jadwal Latihan',
    program: 'Program Latihan',
    formasi: 'Formasi Tim',
    evaluasi: 'Evaluasi Kelas',
    iuran: 'Iuran SPP',
    kartu: 'Cetak Kartu',
    master: 'Master Data',
    laporan: 'Laporan',
    bersih: 'Bersihkan Data',
    pengaturan: 'Identitas & Logo'
  }

  return (
    <div className="min-h-screen bg-[#F0F3F7] flex text-[#212121]">
      {/* ALERT POPUP GLOBAL */}
      <Toast
        toast={toast}
        onClose={() => setToast({ type: '', message: '' })}
      />

      {/* SIDEBAR DESKTOP */}
      <Sidebar activeTab={activeTab} onNavigate={setActiveTab} />

      {/* KONTEN UTAMA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-[#00AA5B] md:bg-white text-white md:text-[#212121] border-b border-[#009450] md:border-[#E5E7E9] h-16 px-4 md:px-6 flex justify-between items-center sticky top-0 z-30">
          {/* Kiri: Brand / Judul */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden w-9 h-9 bg-white text-[#00AA5B] rounded-xl flex items-center justify-center overflow-hidden shrink-0">
              {brand.logo_url ? (
                <img
                  src={brand.logo_url}
                  alt="Logo"
                  className="w-full h-full object-contain p-0.5"
                />
              ) : (
                <Trophy size={18} />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base md:text-lg leading-tight truncate">
                  {pageTitles[activeTab]}
                </h1>
                <span className="md:hidden text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full shrink-0">
                  Live
                </span>
              </div>
              <p className="text-[11px] text-white/85 md:text-[#6D7588] truncate">
                {activeTab === 'beranda'
                  ? `Halo, ${namaPelatih}`
                  : brand.nama_akademi}
              </p>
            </div>
          </div>

          {/* Kanan: Profil Pelatih (Desktop) & Avatar + Logout (Mobile) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Desktop */}
            <button
              type="button"
              onClick={() => setActiveTab('akun')}
              className="hidden md:flex items-center gap-2.5 pl-3 pr-2 py-1.5 rounded-full border border-[#E5E7E9] bg-[#F8FAFC] hover:bg-[#F0F3F7] transition cursor-pointer"
              title="Buka Pengaturan Akun"
            >
              <div className="text-right leading-tight">
                <p className="text-xs font-bold text-[#212121] max-w-[160px] truncate">
                  {namaPelatih}
                </p>
                <p className="text-[10px] font-semibold text-[#6D7588] max-w-[160px] truncate">
                  {jabatanPelatih}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#00AA5B] text-white flex items-center justify-center text-xs font-bold uppercase overflow-hidden shrink-0 border border-[#E5E7E9]">
                {fotoPelatih ? (
                  <img
                    src={fotoPelatih}
                    alt={namaPelatih}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  inisialPelatih
                )}
              </div>
            </button>

            {/* Mobile */}
            <button
              type="button"
              onClick={() => setActiveTab('akun')}
              className="md:hidden w-8 h-8 rounded-full bg-white text-[#00AA5B] flex items-center justify-center text-xs font-extrabold uppercase overflow-hidden shrink-0 border border-white/40 cursor-pointer"
              title="Akun"
            >
              {fotoPelatih ? (
                <img
                  src={fotoPelatih}
                  alt={namaPelatih}
                  className="w-full h-full object-cover"
                />
              ) : (
                inisialPelatih
              )}
            </button>
            <button
              onClick={handleLogout}
              className="md:hidden p-2 bg-white/15 hover:bg-white/25 text-white rounded-lg transition cursor-pointer"
              title="Keluar"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <main className="p-3.5 md:p-6 flex-1 pb-28 md:pb-8 max-w-5xl w-full mx-auto">
          {activeTab === 'beranda' && (
            <BerandaTab
              siswaList={siswaList}
              rekapList={rekapList}
              onNavigate={setActiveTab}
              session={session}
            />
          )}
          {activeTab === 'siswa' && (
            <SiswaTab siswaList={siswaList} onRefresh={fetchAllData} />
          )}
          {activeTab === 'scan' && (
            <div className="max-w-md mx-auto">
              <ScannerTab
                siswaList={siswaList}
                rekapList={rekapList}
                onRefresh={fetchAllData}
              />
            </div>
          )}
          {activeTab === 'rekap' && <RekapTab rekapList={rekapList} />}
          {activeTab === 'akun' && (
            <AkunTab session={session} onNotify={showToast} />
          )}
          {activeTab === 'jadwal' && <JadwalTab />}
          {activeTab === 'program' && <ProgramLatihanTab onNotify={showToast} />}
          {activeTab === 'formasi' && <FormasiTab siswaList={siswaList} />}
          {activeTab === 'evaluasi' && (
            <EvaluasiTab siswaList={siswaList} onRefresh={fetchAllData} />
          )}
          {activeTab === 'iuran' && <IuranTab siswaList={siswaList} />}
          {activeTab === 'kartu' && <KartuTab siswaList={siswaList} />}
          {activeTab === 'master' && <MasterDataTab onNotify={showToast} />}
          {activeTab === 'pengaturan' && <PengaturanTab />}
          {activeTab === 'laporan' && (
  <LaporanTab siswaList={siswaList} rekapList={rekapList} onNotify={showToast} />
)}
          {activeTab === 'bersih' && (
            <BersihDataTab onRefresh={fetchAllData} onNotify={showToast} />
          )}
        </main>
      </div>

      {/* BOTTOM BAR MOBILE (FIXED TERKUNCI) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#E5E7E9] flex items-center justify-around px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] select-none will-change-transform"
        style={{ transform: 'translateZ(0)' }}
      >
        <button
          onClick={() => setActiveTab('beranda')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 cursor-pointer ${
            activeTab === 'beranda' ? 'text-[#00AA5B]' : 'text-[#6D7588]'
          }`}
        >
          <Home size={20} />
          <span>Beranda</span>
        </button>

        <button
          onClick={() => setActiveTab('siswa')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 cursor-pointer ${
            activeTab === 'siswa' ? 'text-[#00AA5B]' : 'text-[#6D7588]'
          }`}
        >
          <Users size={20} />
          <span>Siswa</span>
        </button>

        <button
          onClick={() => setActiveTab('scan')}
          className="-mt-6 w-13 h-13 bg-[#00AA5B] text-white rounded-full border-4 border-[#F0F3F7] flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0 shadow-sm"
          title="Scan QR"
        >
          <QrCode size={22} />
        </button>

        <button
          onClick={() => setActiveTab('rekap')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 cursor-pointer ${
            activeTab === 'rekap' ? 'text-[#00AA5B]' : 'text-[#6D7588]'
          }`}
        >
          <ClipboardList size={20} />
          <span>Rekap</span>
        </button>

        <button
          onClick={() => setActiveTab('akun')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 cursor-pointer ${
            activeTab === 'akun' ? 'text-[#00AA5B]' : 'text-[#6D7588]'
          }`}
        >
          <User size={20} />
          <span>Akun</span>
        </button>
      </nav>
    </div>
  )
}