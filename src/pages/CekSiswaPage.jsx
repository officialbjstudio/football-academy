import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { ArrowLeft, Search } from 'lucide-react'

export default function CekSiswaPage() {
  const [kode, setKode] = useState('')
  const [siswa, setSiswa] = useState(null)
  const [riwayat, setRiwayat] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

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
      .eq('kode_qr', kode.trim().toUpperCase())
      .single()

    if (error || !data) {
      setErrorMsg(`Kode "${kode.toUpperCase()}" tidak ditemukan. Pastikan kode kartu benar (contoh: FTS-001).`)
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
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-md mx-auto space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-emerald-600 font-medium"
        >
          <ArrowLeft size={16} /> Kembali ke Beranda
        </Link>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Cek Kehadiran Siswa</h1>
            <p className="text-sm text-slate-500">Masukkan kode yang tertera di kartu anggota anak.</p>
          </div>

          <form onSubmit={handleCari} className="flex gap-2">
            <input
              type="text"
              placeholder="Contoh: FTS-001"
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              className="flex-1 border border-slate-300 rounded-xl px-4 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-emerald-700 inline-flex items-center gap-1.5"
            >
              <Search size={16} /> {loading ? '...' : 'Cari'}
            </button>
          </form>

          {errorMsg && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">
              {errorMsg}
            </p>
          )}
        </div>

        {siswa && (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-bold text-lg text-slate-900">{siswa.nama}</h2>
                <p className="text-xs text-slate-500">{siswa.kode_qr} • Kategori {siswa.kategori}</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">Sisa Kuota</span>
                <span className="font-extrabold text-emerald-600 text-lg">{siswa.sisa_kuota}x</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-700 mb-2">Riwayat Kehadiran Terakhir</h3>
              {riwayat.length === 0 ? (
                <p className="text-sm text-slate-400">Belum ada riwayat absensi.</p>
              ) : (
                <ul className="space-y-2">
                  {riwayat.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between text-sm bg-slate-50 px-3 py-2 rounded-xl"
                    >
                      <span className="text-slate-700">{item.tanggal}</span>
                      <span className={`font-semibold text-xs px-2.5 py-1 rounded-full ${
                        item.status_hadir === 'Hadir'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {item.status_hadir}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}