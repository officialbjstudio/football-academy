import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { toPng } from 'html-to-image'
import { supabase } from '../supabaseClient'
import { ArrowLeft, Trophy, Download, Shield, RotateCw } from 'lucide-react'

const getPosisiLabel = (posisi = '') => {
  const p = String(posisi || '').toUpperCase().trim()
  if (!p) return 'PEMAIN'
  if (p.includes('KIPER') || p.includes('GOAL') || p === 'GK') return 'GK'
  if (p.includes('BEK') || p.includes('DEF') || p === 'CB') return 'CB'
  if (p.includes('GELANDANG') || p.includes('MID') || p.includes('CAM') || p.includes('CM')) return 'CAM'
  if (p.includes('PENYERANG') || p.includes('STRIKER') || p.includes('ST')) return 'ST'
  if (p.includes('SAYAP') || p.includes('WING')) return 'RW'
  return p
}

export default function KartuPemainPage() {
  const { kode } = useParams()
  const frontCardRef = useRef(null)
  const backCardRef = useRef(null)

  const [siswa, setSiswa] = useState(null)
  const [isFlipped, setIsFlipped] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [stats, setStats] = useState({
    ovr: 0,
    hadir: 0,
    keaktifan: 0,
    skill: 0,
    fisik: 0,
    jmlHadir: 0,
    targetKelas: 'Senior',
    status: 'Belum Layak'
  })
  const [brand, setBrand] = useState({
    nama_akademi: 'Football Academy Barudak FC',
    logo_url: ''
  })
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadData() {
      const [brandRes, siswaRes] = await Promise.all([
        supabase.from('pengaturan').select('nama_akademi, logo_url').eq('id', 1).single(),
        supabase.from('siswa').select('*').ilike('kode_qr', String(kode || '').trim()).single()
      ])

      if (!isMounted) return

      if (brandRes.data) {
        setBrand({
          nama_akademi: brandRes.data.nama_akademi || 'Football Academy Barudak FC',
          logo_url: brandRes.data.logo_url || ''
        })
      }

      if (siswaRes.error || !siswaRes.data) {
        setNotFound(true)
        setLoading(false)
        return
      }

      const dataSiswa = siswaRes.data
      setSiswa(dataSiswa)

      const [evalRes, kritRes, allAbsenRes] = await Promise.all([
        supabase.from('evaluasi').select('*').eq('siswa_id', dataSiswa.id).single(),
        supabase.from('kriteria_evaluasi').select('*').eq('id', 1).single(),
        supabase.from('absensi').select('siswa_id, status_hadir')
      ])

      if (!isMounted) return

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
        jmlHadir = countMap[dataSiswa.id] || 0
        const vals = Object.values(countMap)
        if (vals.length > 0) maxHadir = Math.max(...vals, 1)
      }

      const persenHadir = Math.min(100, Math.round((jmlHadir / maxHadir) * 100))
      const ev = evalRes.data || null

      const keaktifan = ev?.nilai_keaktifan ?? 0
      const skill = ev?.nilai_skill ?? 0
      const fisik = ev?.nilai_fisik ?? 0
      const targetKelas = ev?.target_kelas || 'Senior'

      const ovr = Math.round(
        (persenHadir * krit.bobot_kehadiran +
          keaktifan * krit.bobot_keaktifan +
          skill * krit.bobot_skill +
          fisik * krit.bobot_fisik) /
          pembagi
      )

      let status = 'Belum Layak'
      if (ovr >= krit.batas_layak) status = 'Sangat Layak'
      else if (ovr >= krit.batas_cukup) status = 'Cukup Layak'

      setStats({
        ovr,
        hadir: persenHadir,
        keaktifan,
        skill,
        fisik,
        jmlHadir,
        targetKelas,
        status
      })

      setLoading(false)
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [kode])

  const posisiBadge = getPosisiLabel(siswa?.posisi)

  const handleDownloadHD = async () => {
    const targetRef = isFlipped ? backCardRef.current : frontCardRef.current
    if (!targetRef || !siswa) return

    try {
      setDownloading(true)
      const dataUrl = await toPng(targetRef, {
        cacheBust: true,
        pixelRatio: 3,
        width: targetRef.offsetWidth,
        height: targetRef.offsetHeight,
        style: {
          transform: 'none',
          borderRadius: '14px'
        }
      })

      const link = document.createElement('a')
      const sisiLabel = isFlipped ? 'belakang' : 'depan'
      const safeName = String(siswa.nama || 'pemain').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      link.download = `kartu-${safeName}-${sisiLabel}-hd.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Gagal download kartu HD:', err)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5F9] text-slate-900">
      {/* Top Bar */}
      <header className="max-w-xl w-full mx-auto px-4 pt-5 pb-3 flex items-center justify-between gap-2 print:hidden">
        <Link
          to="/cek"
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl border border-slate-200 shadow-sm transition"
        >
          <ArrowLeft size={14} />
          <span>Kembali</span>
        </Link>

        {siswa && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-slate-50 text-[#0038A8] px-3.5 py-2 rounded-xl border border-slate-200 shadow-sm transition cursor-pointer"
            >
              <RotateCw size={14} />
              <span>{isFlipped ? 'Depan' : 'Belakang'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadHD}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#0038A8] hover:bg-[#002D85] disabled:opacity-60 text-white px-3.5 py-2 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Download size={14} />
              <span>{downloading ? 'Proses...' : 'Download HD'}</span>
            </button>
          </div>
        )}
      </header>

      {/* Area Kartu */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        {loading ? (
          <div className="text-sm font-semibold text-slate-500">
            Menyiapkan kartu pemain...
          </div>
        ) : notFound || !siswa ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center max-w-sm shadow-sm space-y-3">
            <Shield size={36} className="mx-auto text-[#0038A8]" />
            <p className="text-sm font-bold text-slate-800">Pemain tidak ditemukan</p>
            <p className="text-xs text-slate-500">
              Kode "{kode}" belum terdaftar di sistem.
            </p>
            <Link
              to="/cek"
              className="inline-flex items-center gap-1.5 bg-[#0038A8] text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              Cek Kode Lain
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            {/* WRAPPER 3D PERSPECTIVE */}
            <div
              onClick={() => setIsFlipped((prev) => !prev)}
              className="w-[310px] sm:w-[340px] aspect-[3/4.65] cursor-pointer"
              style={{ perspective: '1200px' }}
              title="Klik kartu untuk membalik"
            >
              <div
                className="relative w-full h-full transition-transform duration-700 ease-in-out"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                }}
              >
                {/* ================= SISI DEPAN — FAN CARD STYLE ================= */}
                <div
                  ref={frontCardRef}
                  className="absolute inset-0 rounded-[14px] bg-white overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.22)] border border-slate-200 flex flex-col"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden'
                  }}
                >
                  {/* Motif Diagonal Geometris Abu-Abu Lembut */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-35"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(-40deg, #f1f5f9 0px, #f1f5f9 18px, transparent 18px, transparent 44px)'
                    }}
                  />

                  {/* Aksen Garis Diagonal Biru di Kiri Atas & Kanan Bawah */}
                  <div className="pointer-events-none absolute -top-6 -left-10 w-36 h-2.5 bg-[#0038A8] -rotate-45 z-20" />
                  <div className="pointer-events-none absolute -bottom-4 -right-8 w-28 h-2.5 bg-[#0038A8] -rotate-45 z-20" />

                  {/* Area Utama: Foto + Elemen Kiri & Kanan */}
                  <div className="relative flex-1 overflow-hidden">
                    {siswa.foto_url ? (
                      <img
                        src={siswa.foto_url}
                        alt={siswa.nama}
                        crossOrigin="anonymous"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-100">
                        <span className="text-7xl font-black text-slate-300 uppercase">
                          {String(siswa.nama || 'P').charAt(0)}
                        </span>
                      </div>
                    )}

                    {/* Teks Vertikal Outline di Sisi Kiri */}
                    <div className="pointer-events-none absolute left-2 top-6 bottom-6 flex items-center z-10">
                      <p
                        className="text-[20px] font-black uppercase tracking-[0.14em] leading-none whitespace-nowrap"
                        style={{
                          writingMode: 'vertical-rl',
                          transform: 'rotate(180deg)',
                          color: 'rgba(255,255,255,0.2)',
                          WebkitTextStroke: '1px rgba(0,56,168,0.65)'
                        }}
                      >
                        {brand.nama_akademi}
                      </p>
                    </div>

                    {/* Garis Vertikal & Kolom Ikon Kanan Atas */}
                    <div className="absolute top-0 right-3 z-20 flex flex-col items-center">
                      <div className="w-[3px] h-5 bg-[#0038A8]" />

                      <div className="mt-1.5 flex flex-col items-center gap-2 bg-white/90 backdrop-blur-sm px-1.5 py-2 rounded-lg shadow border border-slate-200">
                        {/* Logo Akademi */}
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center overflow-hidden border border-slate-200 p-0.5">
                          {brand.logo_url ? (
                            <img
                              src={brand.logo_url}
                              alt="Logo"
                              crossOrigin="anonymous"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Trophy size={16} className="text-[#0038A8]" />
                          )}
                        </div>

                        {/* Bendera Indonesia */}
                        <div
                          className="w-6 h-4 rounded-[2px] overflow-hidden border border-slate-300 flex flex-col"
                          title="Indonesia"
                        >
                          <div className="h-1/2 bg-[#ce1126]" />
                          <div className="h-1/2 bg-white" />
                        </div>

                        {/* Badge Kategori */}
                        <span className="text-[9px] font-black bg-[#0038A8] text-white px-1.5 py-0.5 rounded leading-none">
                          {siswa.kategori}
                        </span>
                      </div>
                    </div>

                    {/* Badge Kecil di Kanan Bawah Foto (ganti "ICONIC") */}
                    <div className="absolute right-3 bottom-1 z-20 bg-[#111827] text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-t-md shadow">
                      {stats.jmlHadir} Sesi
                    </div>
                  </div>

                  {/* Bagian Bawah persis referensi: Kotak Hitam Rating + Pita Nama + Strip Hitam */}
                  <div className="relative z-20 pb-3 pt-0.5 bg-white">
                    <div className="flex items-stretch">
                      {/* Kotak Hitam Miring Rating OVR */}
                      <div
                        className="bg-[#111827] text-white pl-3.5 pr-5 py-2 flex items-center justify-center shrink-0"
                        style={{
                          clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)'
                        }}
                      >
                        <span className="text-3xl font-black italic leading-none tabular-nums">
                          {stats.ovr}
                        </span>
                      </div>

                      {/* Pita Biru Persib: Nama Pemain + Posisi */}
                      <div className="flex-1 -ml-3 bg-[#0038A8] text-white pl-5 pr-3 py-2 flex items-center justify-between gap-2 min-w-0">
                        <h1 className="text-sm sm:text-[15px] font-black uppercase tracking-tight truncate leading-none">
                          {siswa.nama}
                        </h1>
                        <span className="text-[11px] font-black italic uppercase bg-white text-[#0038A8] px-2 py-0.5 rounded shrink-0">
                          {posisiBadge}
                        </span>
                      </div>
                    </div>

                    {/* Strip Hitam Tipis di Bawah Pita Nama */}
                    <div className="flex justify-center mt-0.5">
                      <div
                        className="bg-[#111827] text-white text-[9px] font-mono font-bold uppercase tracking-widest px-6 py-0.5"
                        style={{
                          clipPath: 'polygon(6% 0, 94% 0, 100% 100%, 0 100%)'
                        }}
                      >
                        {siswa.kode_qr} • {stats.status}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ================= SISI BELAKANG — SOLID BIRU + LOGO BESAR ================= */}
                <div
                  ref={backCardRef}
                  className="absolute inset-0 rounded-[14px] bg-[#0038A8] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.22)] flex flex-col items-center justify-center p-8 text-center"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)'
                  }}
                >
                  <div className="w-36 h-36 rounded-full bg-white shadow-xl flex items-center justify-center overflow-hidden p-3.5 border-4 border-white/90 mb-6">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt="Logo Akademi"
                        crossOrigin="anonymous"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Trophy size={68} className="text-[#0038A8]" />
                    )}
                  </div>

                  <h2 className="text-base font-black uppercase tracking-wider text-white leading-tight">
                    {brand.nama_akademi}
                  </h2>
                  <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-sky-200 mt-1.5">
                    Official Player Card
                  </p>

                  <div className="mt-6 bg-white text-[#0038A8] px-4 py-1 rounded-full text-[11px] font-mono font-black tracking-widest shadow">
                    {siswa.kode_qr}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center print:hidden">
              Klik kartu untuk membalik • Target ke {stats.targetKelas}:{' '}
              <b className="text-[#0038A8]">{stats.status}</b>
            </p>
          </div>
        )}
      </main>
    </div>
  )
}