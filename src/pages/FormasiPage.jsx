import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { ArrowLeft, Trophy, Shield, Users } from 'lucide-react'

const FORMASI_PRESETS = {
  '4-3-3': [
    [{ id: 'lw', label: 'LW' }, { id: 'st', label: 'ST' }, { id: 'rw', label: 'RW' }],
    [{ id: 'cm1', label: 'CM' }, { id: 'cdm', label: 'CDM' }, { id: 'cm2', label: 'CM' }],
    [{ id: 'lb', label: 'LB' }, { id: 'cb1', label: 'CB' }, { id: 'cb2', label: 'CB' }, { id: 'rb', label: 'RB' }],
    [{ id: 'gk', label: 'GK' }]
  ],
  '4-4-2': [
    [{ id: 'st1', label: 'ST' }, { id: 'st2', label: 'ST' }],
    [{ id: 'lm', label: 'LM' }, { id: 'cm1', label: 'CM' }, { id: 'cm2', label: 'CM' }, { id: 'rm', label: 'RM' }],
    [{ id: 'lb', label: 'LB' }, { id: 'cb1', label: 'CB' }, { id: 'cb2', label: 'CB' }, { id: 'rb', label: 'RB' }],
    [{ id: 'gk', label: 'GK' }]
  ],
  '3-2-1 (7v7)': [
    [{ id: 'st', label: 'ST' }],
    [{ id: 'cm1', label: 'CM' }, { id: 'cm2', label: 'CM' }],
    [{ id: 'lb', label: 'LB' }, { id: 'cb', label: 'CB' }, { id: 'rb', label: 'RB' }],
    [{ id: 'gk', label: 'GK' }]
  ]
}

const sortKategori = (list) => {
  return [...list].sort((a, b) => {
    const getOrder = (nama) => {
      const match = nama.match(/^U-(\d+)$/i)
      if (match) return parseInt(match[1], 10)
      if (nama.toLowerCase() === 'senior') return 999
      return 1000
    }
    const orderA = getOrder(a)
    const orderB = getOrder(b)
    if (orderA !== orderB) return orderA - orderB
    return a.localeCompare(b)
  })
}

export default function FormasiPage() {
  const [kategoriList, setKategoriList] = useState(['U-10', 'U-12', 'U-15', 'Senior'])
  const [activeKategori, setActiveKategori] = useState('U-10')
  const [formasiData, setFormasiData] = useState(null)
  const [siswaMap, setSiswaMap] = useState({})
  const [loading, setLoading] = useState(false)
  const [brand, setBrand] = useState({
    nama_akademi: 'Football Academy Barudak FC',
    subtitle: 'Formasi & Susunan Tim',
    logo_url: ''
  })

  useEffect(() => {
    let isMounted = true
    async function loadInit() {
      const [katRes, brandRes, siswaRes] = await Promise.all([
        supabase.from('kategori').select('nama'),
        supabase.from('pengaturan').select('nama_akademi, subtitle, logo_url').eq('id', 1).single(),
        supabase.from('siswa').select('nama, foto_url')
      ])
      if (!isMounted) return

      if (!katRes.error && katRes.data && katRes.data.length > 0) {
        const sorted = sortKategori(katRes.data.map((k) => k.nama))
        setKategoriList(sorted)
        setActiveKategori(sorted[0])
      }
      if (!brandRes.error && brandRes.data) {
        setBrand({
          nama_akademi: brandRes.data.nama_akademi || 'Football Academy Barudak FC',
          subtitle: brandRes.data.subtitle || 'Formasi & Susunan Tim',
          logo_url: brandRes.data.logo_url || ''
        })
      }
      if (!siswaRes.error && siswaRes.data) {
        const map = {}
        siswaRes.data.forEach((s) => {
          if (s.nama && s.foto_url) {
            map[s.nama.trim().toLowerCase()] = s.foto_url
          }
        })
        setSiswaMap(map)
      }
    }
    loadInit()
    return () => { isMounted = false }
  }, [])

  useEffect(() => {
    let isMounted = true
    async function loadFormasi() {
      setLoading(true)
      const { data } = await supabase
        .from('formasi')
        .select('*')
        .eq('kategori', activeKategori)
        .single()
      if (!isMounted) return
      setFormasiData(data || null)
      setLoading(false)
    }
    if (activeKategori) loadFormasi()
    return () => { isMounted = false }
  }, [activeKategori])

  const tipeFormasi = formasiData?.tipe_formasi || '4-3-3'
  const rows = FORMASI_PRESETS[tipeFormasi] || FORMASI_PRESETS['4-3-3']
  const slots = formasiData?.slots || {}

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Navbar */}
      <nav className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center overflow-hidden shrink-0">
              {brand.logo_url ? (
                <img src={brand.logo_url} alt="Logo" className="w-full h-full object-contain bg-white p-0.5" />
              ) : (
                <Trophy size={16} />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="font-semibold text-[#1F2937] text-sm truncate">{brand.nama_akademi}</p>
              <p className="hidden sm:block text-[10px] text-[#6D7588] truncate">Formasi Tim & Starting XI</p>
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
      <main className="max-w-3xl w-full mx-auto px-4 py-6 flex-1 space-y-5">
        <div className="text-center space-y-1">
          <span className="inline-flex items-center gap-1.5 bg-[#E6F7EF] text-[#008748] text-[11px] font-medium px-3 py-1 rounded-full">
            <Shield size={13} /> Line-up Resmi Pelatih
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
            Formasi Tim {activeKategori}
          </h1>
          <p className="text-xs text-[#6D7588]">
            Skema: <span className="font-bold text-[#00AA5B]">{tipeFormasi}</span>
          </p>
        </div>

        {/* Tab Pilihan Kategori Umur */}
        <div className="flex flex-wrap justify-center gap-2">
          {kategoriList.map((kat) => (
            <button
              key={kat}
              onClick={() => setActiveKategori(kat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeKategori === kat
                  ? 'bg-[#00AA5B] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-[#6D7588] hover:border-[#00AA5B] hover:text-[#00AA5B]'
              }`}
            >
              {kat}
            </button>
          ))}
        </div>

        {/* Lapangan Sepak Bola */}
        <div className="relative rounded-2xl overflow-hidden border-4 border-white shadow-xl bg-[#009450] p-4 sm:p-6 min-h-[520px] flex flex-col justify-between">
          {/* Garis Lapangan */}
          <div className="absolute inset-0 pointer-events-none opacity-25">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-white" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-20 border-2 border-t-0 border-white" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-20 border-2 border-b-0 border-white" />
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center text-white text-sm font-semibold relative z-10">
              Memuat formasi...
            </div>
          ) : (
            <div className="relative z-10 flex-1 flex flex-col justify-between py-2 gap-6">
              {rows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex items-center justify-around gap-2">
                  {row.map((pos) => {
                    const playerName = slots[pos.id]
                    const fotoUrl = playerName ? siswaMap[playerName.trim().toLowerCase()] : null
                    return (
                      <div key={pos.id} className="flex flex-col items-center gap-1 min-w-[68px] max-w-[100px]">
                        <div className="relative">
                          <div
                            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-white flex items-center justify-center font-extrabold text-xs shadow-md overflow-hidden ${
                              pos.id === 'gk'
                                ? 'bg-amber-400 text-[#1F2937]'
                                : playerName
                                ? 'bg-white text-[#008748]'
                                : 'bg-black/25 text-white/80'
                            }`}
                          >
                            {fotoUrl ? (
                              <img
                                src={fotoUrl}
                                alt={playerName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              pos.label
                            )}
                          </div>
                          {fotoUrl && (
                            <span className="absolute -bottom-1 -right-1 bg-[#1F2937] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border border-white leading-none">
                              {pos.label}
                            </span>
                          )}
                        </div>
                        <span className="bg-black/55 backdrop-blur-sm text-white text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full truncate max-w-full text-center mt-0.5">
                          {playerName || 'Kosong'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center gap-2.5 text-xs text-[#6D7588]">
          <Users size={16} className="text-[#00AA5B] shrink-0" />
          <span>Susunan formasi dapat diubah sewaktu-waktu oleh pelatih melalui panel admin.</span>
        </div>
      </main>

      <footer className="mt-auto bg-white border-t border-slate-200 py-5 text-center text-xs text-[#6D7588]">
        © 2026 {brand.nama_akademi}
      </footer>
    </div>
  )
}