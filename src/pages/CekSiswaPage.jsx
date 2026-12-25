import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { ArrowLeft, Search, Trophy, QrCode, Calendar, UserCheck } from 'lucide-react'

export default function CekSiswaPage() {
  const [kode, setKode] = useState('')
  const [siswa, setSiswa] = useState(null)
  const [riwayat, setRiwayat] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [brand, setBrand] = useState({
    nama_akademi: 'Football Academy Barudak FC',
    subtitle: 'Cek Kehadiran Pemain',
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
        subtitle: data.subtitle || 'Cek Kehadiran Pemain',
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

    const { data: logs } = await supabase
      .from('absensi')
      .select('*')
      .eq('siswa_id', data.id)
      .order('tanggal', { ascending: false })
      .limit(10)

    if (logs) setRiwayat(logs)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Navbar Sederhana */}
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
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E6F7EF] text-[#00AA5B] flex items-center justify-center shrink-0">
              <QrCode size={18} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-[#1F2937]">
                Cek Kehadiran Siswa
              </h1>
              <p className="text-xs text-[#6D7588]">
                Masukkan kode yang tertera di kartu anggota pemain.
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

        {siswa && (
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-semibold text-base sm:text-lg text-[#1F2937] truncate">
                  {siswa.nama}
                </h2>
                <p className="text-xs text-[#6D7588]">
                  <span className="font-mono font-medium text-[#008748]">
                    {siswa.kode_qr}
                  </span>{' '}
                  • Kategori {siswa.kategori}
                </p>
              </div>
              {siswa.sisa_kuota !== undefined && siswa.sisa_kuota !== null && (
                <div className="text-right shrink-0 bg-[#E6F7EF] px-3 py-1.5 rounded-xl">
                  <span className="text-[10px] text-[#008748] block">Sisa Kuota</span>
                  <span className="font-semibold text-[#00AA5B] text-base">
                    {siswa.sisa_kuota}x
                  </span>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#1F2937] flex items-center gap-1.5 mb-2.5">
                <Calendar size={14} className="text-[#00AA5B]" />
                <span>Riwayat Kehadiran Terakhir</span>
              </h3>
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
          </div>
        )}
      </main>

      <footer className="mt-auto bg-white border-t border-slate-200 py-5 text-center text-xs text-[#6D7588]">
        © 2026 {brand.nama_akademi}
      </footer>
    </div>
  )
}