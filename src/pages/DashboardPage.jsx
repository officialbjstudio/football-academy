import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { QRCodeCanvas } from 'qrcode.react'
import {
  LogOut,
  CheckCircle,
  AlertTriangle,
  XCircle,
  QrCode,
  Users,
  ClipboardList,
  Plus,
  Printer,
  X,
  Download,
  Trophy,
  Search,
  Home,
  Clock,
  UserCheck,
  User,
  ExternalLink,
  ShieldCheck
} from 'lucide-react'

export default function DashboardPage({ session }) {
  const [activeTab, setActiveTab] = useState('beranda') // 'beranda' | 'siswa' | 'scan' | 'rekap' | 'akun'
  const [scanResult, setScanResult] = useState(null)
  const [absenHariIni, setAbsenHariIni] = useState([])
  const [siswaList, setSiswaList] = useState([])
  const [rekapList, setRekapList] = useState([])
  const [searchSiswa, setSearchSiswa] = useState('')
  const [loading, setLoading] = useState(false)

  // Modal Tambah Siswa & Cetak QR
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedSiswaQR, setSelectedSiswaQR] = useState(null)
  const [formSiswa, setFormSiswa] = useState({
    kode_qr: '',
    nama: '',
    kategori: 'U-12',
    no_wa_ortu: '',
    sisa_kuota: 8
  })

  const isProcessing = useRef(false)

  useEffect(() => {
    fetchAbsenHariIni()
    fetchSiswa()
    fetchRekap()
  }, [])

  // Jalankan QR Scanner hanya saat tab 'scan' aktif
  useEffect(() => {
    if (activeTab !== 'scan' || !session) return

    const scanner = new Html5QrcodeScanner(
      'reader',
      { fps: 10, qrbox: { width: 240, height: 240 } },
      false
    )

    scanner.render(onScanSuccess, () => {})

    async function onScanSuccess(decodedText) {
      if (isProcessing.current) return
      isProcessing.current = true

      const { data: siswa, error: errSiswa } = await supabase
        .from('siswa')
        .select('*')
        .eq('kode_qr', decodedText.trim().toUpperCase())
        .single()

      if (errSiswa || !siswa) {
        tampilkanNotif('error', 'QR Tidak Dikenal', `Kode "${decodedText}" tidak terdaftar.`)
        return
      }

      const now = new Date()
      const jam = now.getHours()
      const menit = now.getMinutes()
      const statusHadir = jam > 16 || (jam === 16 && menit > 15) ? 'Terlambat' : 'Hadir'

      const { error: errAbsen } = await supabase.from('absensi').insert([
        {
          siswa_id: siswa.id,
          status_hadir: statusHadir,
          pelatih: session.user.email
        }
      ])

      if (errAbsen) {
        if (errAbsen.code === '23505') {
          tampilkanNotif('warn', 'Sudah Absen!', `${siswa.nama} (${siswa.kategori}) sudah tercatat hari ini.`)
        } else {
          tampilkanNotif('error', 'Gagal Menyimpan', errAbsen.message)
        }
        return
      }

      if (siswa.sisa_kuota > 0) {
        await supabase
          .from('siswa')
          .update({ sisa_kuota: siswa.sisa_kuota - 1 })
          .eq('id', siswa.id)
      }

      tampilkanNotif(
        'success',
        `${statusHadir} — ${siswa.nama}`,
        `Kategori: ${siswa.kategori} • Sisa kuota: ${Math.max(0, siswa.sisa_kuota - 1)}x`
      )

      fetchAbsenHariIni()
      fetchSiswa()
      fetchRekap()
    }

    function tampilkanNotif(type, title, desc) {
      setScanResult({ type, title, desc })
      setTimeout(() => {
        setScanResult(null)
        isProcessing.current = false
      }, 2800)
    }

    return () => {
      scanner.clear().catch(() => {})
    }
  }, [activeTab, session])

  async function fetchAbsenHariIni() {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('absensi')
      .select('*, siswa(nama, kode_qr, kategori)')
      .eq('tanggal', today)
      .order('created_at', { ascending: false })
    if (data) setAbsenHariIni(data)
  }

  async function fetchSiswa() {
    const { data } = await supabase
      .from('siswa')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setSiswaList(data)
  }

  async function fetchRekap() {
    const { data } = await supabase
      .from('absensi')
      .select('*, siswa(nama, kode_qr, kategori)')
      .order('created_at', { ascending: false })
      .limit(50)
    if (data) setRekapList(data)
  }

  async function handleTambahSiswa(e) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from('siswa').insert([
      {
        kode_qr: formSiswa.kode_qr.trim().toUpperCase(),
        nama: formSiswa.nama.trim(),
        kategori: formSiswa.kategori,
        no_wa_ortu: formSiswa.no_wa_ortu.trim(),
        sisa_kuota: Number(formSiswa.sisa_kuota)
      }
    ])

    if (error) {
      alert('Gagal menambah siswa: ' + error.message)
    } else {
      setShowAddModal(false)
      setFormSiswa({ kode_qr: '', nama: '', kategori: 'U-12', no_wa_ortu: '', sisa_kuota: 8 })
      fetchSiswa()
    }
    setLoading(false)
  }

  function exportCSV() {
    if (rekapList.length === 0) return
    const header = 'Tanggal,Jam,Kode QR,Nama Siswa,Kategori,Status,Pelatih\n'
    const rows = rekapList
      .map(
        (r) =>
          `${r.tanggal},${r.jam_scan || ''},${r.siswa?.kode_qr || ''},"${r.siswa?.nama || ''}",${r.siswa?.kategori || ''},${r.status_hadir},${r.pelatih || ''}`
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rekap-absensi-futsal-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredSiswa = siswaList.filter(
    (s) =>
      s.nama.toLowerCase().includes(searchSiswa.toLowerCase()) ||
      s.kode_qr.toLowerCase().includes(searchSiswa.toLowerCase())
  )

  const totalHadir = absenHariIni.filter((a) => a.status_hadir === 'Hadir').length
  const totalTerlambat = absenHariIni.filter((a) => a.status_hadir === 'Terlambat').length

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto relative pb-24 shadow-xl shadow-slate-200/60">
      {/* Header */}
      <header className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-5 py-4 flex justify-between items-center sticky top-0 z-20 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
            <Trophy size={20} />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">
              {activeTab === 'beranda' && 'Beranda Monitoring'}
              {activeTab === 'siswa' && 'Data Siswa'}
              {activeTab === 'scan' && 'Scanner QR'}
              {activeTab === 'rekap' && 'Rekap Absensi'}
              {activeTab === 'akun' && 'Akun & Pengaturan'}
            </h1>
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

      {/* Main Content */}
      <main className="p-4 flex-1 space-y-4">
        {/* --- TAB 1: BERANDA MONITORING --- */}
        {activeTab === 'beranda' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm text-center space-y-1">
                <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mx-auto">
                  <Users size={16} />
                </div>
                <p className="text-xl font-extrabold text-slate-800">{siswaList.length}</p>
                <p className="text-[10px] font-medium text-slate-500">Total Siswa</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm text-center space-y-1">
                <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto">
                  <UserCheck size={16} />
                </div>
                <p className="text-xl font-extrabold text-emerald-600">{totalHadir}</p>
                <p className="text-[10px] font-medium text-slate-500">Hadir</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm text-center space-y-1">
                <div className="w-8 h-8 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
                  <Clock size={16} />
                </div>
                <p className="text-xl font-extrabold text-amber-500">{totalTerlambat}</p>
                <p className="text-[10px] font-medium text-slate-500">Terlambat</p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('scan')}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-4 rounded-2xl shadow-md shadow-emerald-200/70 flex items-center justify-between cursor-pointer hover:opacity-95 transition"
            >
              <div className="text-left">
                <h2 className="font-bold text-sm">Mulai Scan Kartu QR</h2>
                <p className="text-[11px] opacity-90">Catat kehadiran latihan hari ini</p>
              </div>
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <QrCode size={22} />
              </div>
            </button>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm text-slate-800">Aktivitas Hari Ini</h2>
                <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                  {absenHariIni.length} Scan
                </span>
              </div>

              {absenHariIni.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada siswa yang di-scan hari ini.
                </p>
              ) : (
                <ul className="space-y-2">
                  {absenHariIni.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between bg-slate-50 px-3 py-2.5 rounded-xl text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{item.siswa?.nama}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.siswa?.kode_qr} • {item.siswa?.kategori}
                        </p>
                      </div>
                      <span
                        className={`font-semibold px-2.5 py-1 rounded-full ${
                          item.status_hadir === 'Hadir'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {item.status_hadir}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* --- TAB 2: DATA SISWA & KARTU QR --- */}
        {activeTab === 'siswa' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama / kode..."
                  value={searchSiswa}
                  onChange={(e) => setSearchSiswa(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus size={16} /> Tambah
              </button>
            </div>

            <div className="space-y-2.5">
              {filteredSiswa.map((s) => (
                <div
                  key={s.id}
                  className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between"
                >
                  <div>
                    <h3 className="font-bold text-sm text-slate-800">{s.nama}</h3>
                    <p className="text-[11px] text-slate-500">
                      {s.kode_qr} • {s.kategori} • Sisa Kuota:{' '}
                      <span className="font-bold text-emerald-600">{s.sisa_kuota}x</span>
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedSiswaQR(s)}
                    className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <QrCode size={14} /> Kartu
                  </button>
                </div>
              ))}
              {filteredSiswa.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">Data siswa tidak ditemukan.</p>
              )}
            </div>
          </div>
        )}

        {/* --- TAB 3: SCANNER QR (TENGAH) --- */}
        {activeTab === 'scan' && (
          <>
            <div className="bg-white rounded-3xl p-3 shadow-sm border border-slate-100 overflow-hidden">
              <div id="reader" className="rounded-2xl overflow-hidden"></div>
            </div>

            {scanResult && (
              <div
                className={`p-4 rounded-2xl shadow-lg flex items-start gap-3 text-white ${
                  scanResult.type === 'success'
                    ? 'bg-emerald-600'
                    : scanResult.type === 'warn'
                    ? 'bg-amber-500'
                    : 'bg-red-500'
                }`}
              >
                {scanResult.type === 'success' && <CheckCircle className="shrink-0 mt-0.5" size={20} />}
                {scanResult.type === 'warn' && <AlertTriangle className="shrink-0 mt-0.5" size={20} />}
                {scanResult.type === 'error' && <XCircle className="shrink-0 mt-0.5" size={20} />}
                <div>
                  <h2 className="font-bold text-sm">{scanResult.title}</h2>
                  <p className="text-xs opacity-95 mt-0.5">{scanResult.desc}</p>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-slate-400">
              Arahkan kamera ke QR Code pada kartu anggota siswa.
            </p>
          </>
        )}

        {/* --- TAB 4: REKAP ABSENSI --- */}
        {activeTab === 'rekap' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
              <div>
                <h2 className="font-bold text-sm text-slate-800">Rekap Kehadiran</h2>
                <p className="text-[11px] text-slate-500">50 data absensi terbaru</p>
              </div>
              <button
                onClick={exportCSV}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={14} /> CSV
              </button>
            </div>

            <div className="space-y-2">
              {rekapList.map((r) => (
                <div
                  key={r.id}
                  className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-800">{r.siswa?.nama}</p>
                    <p className="text-[11px] text-slate-500">
                      {r.tanggal} • {r.siswa?.kode_qr} ({r.siswa?.kategori})
                    </p>
                  </div>
                  <span
                    className={`font-semibold px-2.5 py-1 rounded-full ${
                      r.status_hadir === 'Hadir'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {r.status_hadir}
                  </span>
                </div>
              ))}
              {rekapList.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">Belum ada data rekap absensi.</p>
              )}
            </div>
          </div>
        )}

        {/* --- TAB 5: AKUN & PENGATURAN --- */}
        {activeTab === 'akun' && (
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

            {/* Info Aturan Jam Latihan */}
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

            {/* Pintasan */}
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
        )}
      </main>

      {/* Bottom Navigation Bar (Simetris: 2 Kiri - SCAN Tengah - 2 Kanan) */}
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

        {/* Tombol Scan Besar di Tengah */}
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

      {/* --- MODAL TAMBAH SISWA --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-800">Tambah Siswa Baru</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleTambahSiswa} className="space-y-3">
              <input
                type="text"
                placeholder="Kode QR (contoh: FTS-004)"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={formSiswa.kode_qr}
                onChange={(e) => setFormSiswa({ ...formSiswa, kode_qr: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Nama Lengkap Siswa"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={formSiswa.nama}
                onChange={(e) => setFormSiswa({ ...formSiswa, nama: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formSiswa.kategori}
                  onChange={(e) => setFormSiswa({ ...formSiswa, kategori: e.target.value })}
                >
                  <option value="U-10">U-10</option>
                  <option value="U-12">U-12</option>
                  <option value="U-15">U-15</option>
                </select>
                <input
                  type="number"
                  placeholder="Kuota"
                  className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formSiswa.sisa_kuota}
                  onChange={(e) => setFormSiswa({ ...formSiswa, sisa_kuota: e.target.value })}
                  required
                />
              </div>
              <input
                type="text"
                placeholder="No. WA Orang Tua (opsional)"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={formSiswa.no_wa_ortu}
                onChange={(e) => setFormSiswa({ ...formSiswa, no_wa_ortu: e.target.value })}
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Simpan Siswa'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL KARTU ANGGOTA QR --- */}
      {selectedSiswaQR && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-xs text-center space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Kartu Anggota
              </span>
              <button onClick={() => setSelectedSiswaQR(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="border-2 border-emerald-500 rounded-2xl p-5 bg-gradient-to-b from-emerald-50 to-white space-y-3">
              <div className="flex items-center justify-center gap-1.5 text-emerald-700 font-bold text-sm">
                <Trophy size={16} /> FutsalAcademy
              </div>
              <div className="bg-white p-3 rounded-xl inline-block shadow-sm border border-slate-100">
                <QRCodeCanvas value={selectedSiswaQR.kode_qr} size={140} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-base">{selectedSiswaQR.nama}</h3>
                <p className="text-xs font-semibold text-emerald-600">
                  {selectedSiswaQR.kode_qr} • {selectedSiswaQR.kategori}
                </p>
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer size={16} /> Cetak Kartu
            </button>
          </div>
        </div>
      )}
    </div>
  )
}