import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { LogOut, QrCode, Users, ClipboardList, Trophy, Home, User } from 'lucide-react'

import BerandaTab from '../components/dashboard/BerandaTab'
import SiswaTab from '../components/dashboard/SiswaTab'
import ScannerTab from '../components/dashboard/ScannerTab'
import RekapTab from '../components/dashboard/RekapTab'
import AkunTab from '../components/dashboard/AkunTab'

export default function DashboardPage({ session }) {
  const [activeTab, setActiveTab] = useState('beranda')
  const [absenHariIni, setAbsenHariIni] = useState([])
  const [siswaList, setSiswaList] = useState([])
  const [rekapList, setRekapList] = useState([])

  const fetchAllData = useCallback(async () => {
    const today = new Date().toISOString().split('T')[0]

    const [{ data: hariIni }, { data: siswa }, { data: rekap }] = await Promise.all([
      supabase
        .from('absensi')
        .select('*, siswa(nama, kode_qr, kategori)')
        .eq('tanggal', today)
        .order('created_at', { ascending: false }),
      supabase.from('siswa').select('*').order('created_at', { ascending: false }),
      supabase
        .from('absensi')
        .select('*, siswa(nama, kode_qr, kategori)')
        .order('created_at', { ascending: false })
        .limit(50)
    ])

    if (hariIni) setAbsenHariIni(hariIni)
    if (siswa) setSiswaList(siswa)
    if (rekap) setRekapList(rekap)
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      const today = new Date().toISOString().split('T')[0]

      const [{ data: hariIni }, { data: siswa }, { data: rekap }] = await Promise.all([
        supabase
          .from('absensi')
          .select('*, siswa(nama, kode_qr, kategori)')
          .eq('tanggal', today)
          .order('created_at', { ascending: false }),
        supabase.from('siswa').select('*').order('created_at', { ascending: false }),
        supabase
          .from('absensi')
          .select('*, siswa(nama, kode_qr, kategori)')
          .order('created_at', { ascending: false })
          .limit(50)
      ])

      if (!isMounted) return
      if (hariIni) setAbsenHariIni(hariIni)
      if (siswa) setSiswaList(siswa)
      if (rekap) setRekapList(rekap)
    }

    loadInitial()

    return () => {
      isMounted = false
    }
  }, [])

  const pageTitles = {
    beranda: 'Beranda Monitoring',
    siswa: 'Data Siswa',
    scan: 'Scanner QR',
    rekap: 'Rekap Absensi',
    akun: 'Akun & Pengaturan'
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto relative pb-24 shadow-xl shadow-slate-200/60">
      {/* Header */}
      <header className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-5 py-4 flex justify-between items-center sticky top-0 z-20 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
            <Trophy size={20} />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">{pageTitles[activeTab]}</h1>
            <p className="text-[11px] opacity-90 truncate max-w-[190px]">{session.user.email}</p>
          </div>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="p-2 bg-white/15 hover:bg-white/25 rounded-xl transition cursor-pointer"
          title="Keluar"
        >
          <LogOut size={18} />
        </button>
      </header>

      {/* Isi Halaman Sesuai Tab */}
      <main className="p-4 flex-1">
        {activeTab === 'beranda' && (
          <BerandaTab
            siswaList={siswaList}
            absenHariIni={absenHariIni}
            onGoToScan={() => setActiveTab('scan')}
          />
        )}
        {activeTab === 'siswa' && (
          <SiswaTab siswaList={siswaList} onRefresh={fetchAllData} />
        )}
        {activeTab === 'scan' && (
          <ScannerTab session={session} onScanComplete={fetchAllData} />
        )}
        {activeTab === 'rekap' && <RekapTab rekapList={rekapList} />}
        {activeTab === 'akun' && <AkunTab session={session} />}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 flex items-center justify-around px-1 py-2 z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <button
          onClick={() => setActiveTab('beranda')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'beranda' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Home size={20} />
          <span>Beranda</span>
        </button>

        <button
          onClick={() => setActiveTab('siswa')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'siswa' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Users size={20} />
          <span>Siswa</span>
        </button>

        <button
          onClick={() => setActiveTab('scan')}
          className="-mt-7 w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full shadow-lg shadow-emerald-300/80 border-4 border-white flex items-center justify-center hover:scale-105 transition cursor-pointer shrink-0"
          title="Scan QR"
        >
          <QrCode size={26} />
        </button>

        <button
          onClick={() => setActiveTab('rekap')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'rekap' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <ClipboardList size={20} />
          <span>Rekap</span>
        </button>

        <button
          onClick={() => setActiveTab('akun')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold w-14 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'akun' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <User size={20} />
          <span>Akun</span>
        </button>
      </nav>
    </div>
  )
}