import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import {
  ArrowLeft,
  Search,
  Trophy,
  QrCode,
  Calendar,
  UserCheck,
  Award,
  MessageSquare,
  Shield,
  User,
  Phone,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  Wallet
} from 'lucide-react'

const getPosisiInFormasi = (slots = {}, namaSiswa = '') => {
  const target = String(namaSiswa || '').trim().toLowerCase()
  if (!target) return null
  for (const [slotKey, playerName] of Object.entries(slots || {})) {
    if (String(playerName || '').trim().toLowerCase() === target) {
      return slotKey.replace(/\d+$/, '').toUpperCase()
    }
  }
  return null
}

const formatRupiah = (angka) => {
  const num = Number(angka)
  if (Number.isNaN(num)) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(num)
}

export default function CekSiswaPage() {
  const [kode, setKode] = useState('')
  const [siswa, setSiswa] = useState(null)
  const [riwayat, setRiwayat] = useState([])
  const [iuranList, setIuranList] = useState([])
  const [statistikAbsen, setStatistikAbsen] = useState({ hadir: 0, izin: 0, alpa: 0, total: 0 })
  const [evaluasiInfo, setEvaluasiInfo] = useState(null)
  const [posisiFormasi, setPosisiFormasi] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [brand, setBrand] = useState({
    nama_akademi: 'Football Academy Barudak FC',
    subtitle: 'Profil, Kehadiran & Progress Pemain',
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
        subtitle: data.subtitle || 'Profil, Kehadiran & Progress Pemain',
        logo_url: data.logo_url || ''
      })
    }

    loadBrand()

    return () => {
      isMounted = false
    }
  }, [])

  async function handleCari(e) {
    e.preventDefault()
    if (!kode.trim()) return
    setLoading(true)
    setErrorMsg('')
    setSiswa(null)
    setRiwayat([])
    setIuranList([])
    setEvaluasiInfo(null)
    setPosisiFormasi(null)
    setStatistikAbsen({ hadir: 0, izin: 0, alpa: 0, total: 0 })

    const { data, error } = await supabase
      .from('siswa')
      .select('*')
      .ilike('kode_qr', kode.trim())
      .single()

    if (error || !data) {
      setErrorMsg(
        `Kode "${kode.toUpperCase()}" tidak ditemukan. Pastikan kode kartu benar (contoh: BRK-1234).`
      )
      setLoading(false)
      return
    }

    setSiswa(data)

    const [logsRes, evalRes, kritRes, allAbsenRes, formasiRes, iuranRes] = await Promise.all([
      supabase
        .from('absensi')
        .select('*')
        .eq('siswa_id', data.id)
        .order('tanggal', { ascending: false }),
      supabase
        .from('evaluasi')
        .select('*')
        .eq('siswa_id', data.id)
        .single(),
      supabase
        .from('kriteria_evaluasi')
        .select('*')
        .eq('id', 1)
        .single(),
      supabase
        .from('absensi')
        .select('siswa_id, status_hadir'),
      supabase
        .from('formasi')
        .select('tipe_formasi, slots')
        .eq('kategori', data.kategori)
        .single(),
      supabase
        .from('iuran')
        .select('*')
        .eq('siswa_id', data.id)
        .order('created_at', { ascending: false })
        .limit(6)
    ])

    // 1. Statistik & 10 riwayat terakhir
    if (logsRes.data) {
      let hadir = 0
      let izin = 0
      let alpa = 0
      logsRes.data.forEach((l) => {
        const st = String(l.status_hadir || '').toLowerCase()
        if (st === 'hadir') hadir++
        else if (st === 'izin' || st === 'sakit') izin++
        else alpa++
      })
      setStatistikAbsen({ hadir, izin, alpa, total: logsRes.data.length })
      setRiwayat(logsRes.data.slice(0, 10))
    }

    // 2. Riwayat Iuran SPP
    if (!iuranRes.error && iuranRes.data) {
      setIuranList(iuranRes.data)
    }

    // 3. Cek apakah masuk Starting XI Formasi
    if (!formasiRes.error && formasiRes.data) {
      const posLabel = getPosisiInFormasi(formasiRes.data.slots, data.nama)
      if (posLabel) {
        setPosisiFormasi({
          label: posLabel,
          tipe: formasiRes.data.tipe_formasi || '4-3-3'
        })
      }
    }

    // 4. Hitung progress & persentase kelayakan
    const krit = kritRes.data || {
      bobot_kehadiran: 40,
      bobot_keaktifan: 25,
      bobot_skill: 25,
      bobot_fisik: 10,
      batas_layak: 80,
      batas_cukup: 60
    }

    const totalBobot =
      Number(krit.bobot_kehadiran) +
      Number(krit.bobot_keaktifan) +
      Number(krit.bobot_skill) +
      Number(krit.bobot_fisik)
    const pembagi = totalBobot > 0 ? totalBobot : 100

    let jmlHadir = 0
    let maxHadir = 1
    if (allAbsenRes.data) {
      const countMap = {}
      allAbsenRes.data.forEach((a) => {
        if (String(a.status_hadir || '').toLowerCase() === 'hadir') {
          countMap[a.siswa_id] = (countMap[a.siswa_id] || 0) + 1
        }
      })
      jmlHadir = countMap[data.id] || 0
      const vals = Object.values(countMap)
      if (vals.length > 0) maxHadir = Math.max(...vals, 1)
    }

    const persenHadir = Math.min(100, Math.round((jmlHadir / maxHadir) * 100))
    const ev = evalRes.data || null

    const keaktifan = ev?.nilai_keaktifan ?? 0
    const skill = ev?.nilai_skill ?? 0
    const fisik = ev?.nilai_fisik ?? 0
    const targetKelas = ev?.target_kelas || 'Senior'
    const catatan = ev?.catatan || ''

    const skorAkhir = Math.round(
      (persenHadir * krit.bobot_kehadiran +
        keaktifan * krit.bobot_keaktifan +
        skill * krit.bobot_skill +
        fisik * krit.bobot_fisik) /
        pembagi
    )

    let status = 'Belum Layak'
    let badgeClass = 'bg-slate-100 text-slate-600'
    let barClass = 'bg-slate-400'
    if (skorAkhir >= krit.batas_layak) {
      status = 'Sangat Layak'
      badgeClass = 'bg-[#E6F7EF] text-[#008748]'
      barClass = 'bg-[#00AA5B]'
    } else if (skorAkhir >= krit.batas_cukup) {
      status = 'Cukup Layak'
      badgeClass = 'bg-amber-100 text-amber-700'
      barClass = 'bg-amber-500'
    }

    setEvaluasiInfo({
      jmlHadir,
      persenHadir,
      keaktifan,
      skill,
      fisik,
      targetKelas,
      catatan,
      skorAkhir,
      status,
      badgeClass,
      barClass,
      bobot: krit,
      sudahDinilai: Boolean(ev)
    })

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Navbar */}
      <nav className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center overflow-hidden shrink-0">
              {brand.logo_url ? (
                <img
                  src={brand.logo_url}
                  alt="Logo"
                  className="w-full h-full object-contain bg-white p-0.5"
                />
              ) : (
                <Trophy size={16} />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="font-semibold text-[#1F2937] text-sm truncate">
                {brand.nama_akademi}
              </p>
              <p className="hidden sm:block text-[10px] text-[#6D7588] truncate">
                {brand.subtitle}
              </p>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D7588] hover:text-[#1F2937] px-3 py-1.5 rounded-lg border border-slate-200 bg-white transition shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Beranda</span>
          </Link>
        </div>
      </nav>

      {/* Konten Utama */}
      <main className="max-w-xl w-full mx-auto px-4 py-8 flex-1 space-y-4">
        {/* Form Pencarian */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E6F7EF] text-[#00AA5B] flex items-center justify-center shrink-0">
              <QrCode size={18} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-[#1F2937]">
                Cek Profil & Progress Pemain
              </h1>
              <p className="text-xs text-[#6D7588]">
                Masukkan kode kartu anggota untuk melihat rapor lengkap pemain.
              </p>
            </div>
          </div>

          <form onSubmit={handleCari} className="flex gap-2">
            <input
              type="text"
              placeholder="Contoh: BRK-1234"
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              className="flex-1 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm uppercase text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <Search size={15} />
              <span>{loading ? '...' : 'Cari'}</span>
            </button>
          </form>

          {errorMsg && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2.5 rounded-xl">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Hasil Lengkap Pemain */}
        {siswa && (
          <div className="space-y-4">
            {/* 1. Kartu Biodata Lengkap + Tombol Player Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
                <div className="w-16 h-16 rounded-2xl bg-[#00AA5B] text-white flex items-center justify-center font-extrabold text-2xl uppercase overflow-hidden shrink-0 border-2 border-[#E6F7EF]">
                  {siswa.foto_url ? (
                    <img
                      src={siswa.foto_url}
                      alt={siswa.nama}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    String(siswa.nama || 'S').charAt(0)
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="font-bold text-lg text-[#1F2937] truncate">
                    {siswa.nama}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold bg-[#1F2937] text-white px-2 py-0.5 rounded-md">
                      {siswa.kode_qr}
                    </span>
                    <span className="text-[11px] font-bold bg-[#E6F7EF] text-[#008748] px-2 py-0.5 rounded-md">
                      {siswa.kategori}
                    </span>
                    {posisiFormasi && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                        <Shield size={11} /> Starting XI ({posisiFormasi.label})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="bg-[#F8FAFC] border border-slate-100 rounded-xl p-3">
                  <span className="text-[10px] text-[#6D7588] block">Posisi Bermain</span>
                  <span className="font-semibold text-[#1F2937] mt-0.5 block">
                    {siswa.posisi || 'Belum Ditentukan'}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] border border-slate-100 rounded-xl p-3">
                  <span className="text-[10px] text-[#6D7588] block">Jenis Kelamin</span>
                  <span className="font-semibold text-[#1F2937] mt-0.5 block">
                    {siswa.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki'}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] border border-slate-100 rounded-xl p-3 flex items-center gap-2">
                  <User size={14} className="text-[#00AA5B] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#6D7588] block">Orang Tua / Wali</span>
                    <span className="font-semibold text-[#1F2937] truncate block">
                      {siswa.nama_ortu || '-'}
                    </span>
                  </div>
                </div>
                <div className="bg-[#F8FAFC] border border-slate-100 rounded-xl p-3 flex items-center gap-2">
                  <Phone size={14} className="text-[#00AA5B] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#6D7588] block">Kontak</span>
                    <span className="font-semibold text-[#1F2937] truncate block">
                      {siswa.no_hp_ortu || '-'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tombol ke Halaman Kartu Pemain */}
              <Link
                to={`/kartu/${siswa.kode_qr}`}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#212121] hover:bg-black text-white text-xs font-bold py-2.5 px-4 rounded-xl transition"
              >
                <CreditCard size={15} className="text-amber-400" />
                <span>Lihat Kartu Pemain (Card)</span>
              </Link>
            </div>

            {/* 2. Rapor Evaluasi & Kelayakan Kenaikan Kelas */}
            {evaluasiInfo && (
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#E6F7EF] text-[#00AA5B] flex items-center justify-center">
                      <Award size={17} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#1F2937]">
                        Analisis Kelayakan → {evaluasiInfo.targetKelas}
                      </h3>
                      <p className="text-[11px] text-[#6D7588]">
                        Rekomendasi kenaikan kelas otomatis berdasarkan bobot pelatih.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${evaluasiInfo.badgeClass}`}
                  >
                    {evaluasiInfo.status}
                  </span>
                </div>

                <div className="space-y-1.5 bg-[#F8FAFC] border border-slate-100 rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#6D7588]">Rate / Probability Kelayakan</span>
                    <span className="text-base font-extrabold text-[#1F2937] tabular-nums">
                      {evaluasiInfo.skorAkhir}%
                    </span>
                  </div>
                  <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${evaluasiInfo.barClass}`}
                      style={{ width: `${evaluasiInfo.skorAkhir}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5">
                    <p className="text-[10px] text-[#6D7588]">
                      Kehadiran ({evaluasiInfo.bobot.bobot_kehadiran}%)
                    </p>
                    <p className="text-sm font-extrabold text-[#1F2937] tabular-nums mt-0.5">
                      {evaluasiInfo.persenHadir}%
                    </p>
                  </div>
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5">
                    <p className="text-[10px] text-[#6D7588]">
                      Keaktifan ({evaluasiInfo.bobot.bobot_keaktifan}%)
                    </p>
                    <p className="text-sm font-extrabold text-[#1F2937] tabular-nums mt-0.5">
                      {evaluasiInfo.keaktifan}
                    </p>
                  </div>
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5">
                    <p className="text-[10px] text-[#6D7588]">
                      Skill ({evaluasiInfo.bobot.bobot_skill}%)
                    </p>
                    <p className="text-sm font-extrabold text-[#1F2937] tabular-nums mt-0.5">
                      {evaluasiInfo.skill}
                    </p>
                  </div>
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-2.5">
                    <p className="text-[10px] text-[#6D7588]">
                      Fisik ({evaluasiInfo.bobot.bobot_fisik}%)
                    </p>
                    <p className="text-sm font-extrabold text-[#1F2937] tabular-nums mt-0.5">
                      {evaluasiInfo.fisik}
                    </p>
                  </div>
                </div>

                {evaluasiInfo.catatan && (
                  <div className="bg-[#E6F7EF]/60 border border-[#00AA5B]/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-[#1F2937]">
                    <MessageSquare size={15} className="text-[#00AA5B] shrink-0 mt-0.5" />
                    <p>
                      <span className="font-bold block mb-0.5">Catatan Pelatih:</span>
                      {evaluasiInfo.catatan}
                    </p>
                  </div>
                )}

                {!evaluasiInfo.sudahDinilai && (
                  <p className="text-[11px] text-[#6D7588] italic">
                    *Nilai Keaktifan, Skill, dan Fisik belum diinput oleh pelatih.
                  </p>
                )}
              </div>
            )}

            {/* 3. Statistik & Riwayat Kehadiran */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                  <Calendar size={15} className="text-[#00AA5B]" />
                  <span>Kehadiran Pemain</span>
                </h3>
                {siswa.sisa_kuota !== undefined && siswa.sisa_kuota !== null && (
                  <span className="text-[11px] font-bold bg-[#E6F7EF] text-[#008748] px-2.5 py-0.5 rounded-full">
                    Sisa Kuota: {siswa.sisa_kuota}x
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#E6F7EF] rounded-xl p-2.5">
                  <CheckCircle2 size={15} className="text-[#008748] mx-auto mb-0.5" />
                  <p className="text-base font-extrabold text-[#008748] tabular-nums">
                    {statistikAbsen.hadir}
                  </p>
                  <p className="text-[10px] font-semibold text-[#008748]">Hadir</p>
                </div>
                <div className="bg-amber-50 rounded-xl p-2.5">
                  <Clock size={15} className="text-amber-600 mx-auto mb-0.5" />
                  <p className="text-base font-extrabold text-amber-600 tabular-nums">
                    {statistikAbsen.izin}
                  </p>
                  <p className="text-[10px] font-semibold text-amber-600">Izin/Sakit</p>
                </div>
                <div className="bg-rose-50 rounded-xl p-2.5">
                  <XCircle size={15} className="text-rose-600 mx-auto mb-0.5" />
                  <p className="text-base font-extrabold text-rose-600 tabular-nums">
                    {statistikAbsen.alpa}
                  </p>
                  <p className="text-[10px] font-semibold text-rose-600">Lainnya</p>
                </div>
              </div>

              {riwayat.length === 0 ? (
                <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-center text-xs text-[#6D7588]">
                  Belum ada riwayat absensi.
                </div>
              ) : (
                <ul className="space-y-2">
                  {riwayat.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between text-xs sm:text-sm bg-[#F8FAFC] border border-slate-100 px-3.5 py-2.5 rounded-xl"
                    >
                      <span className="text-[#1F2937] font-medium flex items-center gap-2">
                        <UserCheck size={14} className="text-[#6D7588]" />
                        {item.tanggal}
                      </span>
                      <span
                        className={`font-medium text-[11px] px-2.5 py-0.5 rounded-full ${
                          item.status_hadir === 'Hadir'
                            ? 'bg-[#E6F7EF] text-[#008748]'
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

            {/* 4. Riwayat Pembayaran Iuran SPP */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                <Wallet size={15} className="text-[#00AA5B]" />
                <span>Riwayat Iuran SPP</span>
              </h3>

              {iuranList.length === 0 ? (
                <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-center text-xs text-[#6D7588]">
                  Belum ada riwayat pembayaran iuran tercatat.
                </div>
              ) : (
                <ul className="space-y-2">
                  {iuranList.map((item) => {
                    const isLunas = String(item.status || '').toLowerCase() === 'lunas'
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between text-xs sm:text-sm bg-[#F8FAFC] border border-slate-100 px-3.5 py-2.5 rounded-xl gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1F2937] truncate">
                            {item.bulan || item.periode || 'Iuran Latihan'}
                          </p>
                          <p className="text-[11px] text-[#6D7588]">
                            {item.nominal ? formatRupiah(item.nominal) : '-'}
                          </p>
                        </div>
                        <span
                          className={`font-bold text-[10px] px-2.5 py-0.5 rounded-full shrink-0 ${
                            isLunas
                              ? 'bg-[#E6F7EF] text-[#008748]'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.status || 'Belum Lunas'}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="mt-auto bg-white border-t border-slate-200 py-5 text-center text-xs text-[#6D7588]">
        © 2026 {brand.nama_akademi}
      </footer>
    </div>
  )
}