import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../../supabaseClient'
import {
  Shield,
  Save,
  RotateCcw,
  Users,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'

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
      const match = String(nama || '').match(/^U-(\d+)$/i)
      if (match) return parseInt(match[1], 10)
      if (String(nama || '').toLowerCase() === 'senior') return 999
      return 1000
    }
    const orderA = getOrder(a)
    const orderB = getOrder(b)
    if (orderA !== orderB) return orderA - orderB
    return String(a).localeCompare(String(b))
  })
}

export default function FormasiTab({ siswaList = [] }) {
  const [kategoriList, setKategoriList] = useState(['U-10', 'U-12', 'U-15', 'Senior'])
  const [activeKategori, setActiveKategori] = useState('U-10')
  const [tipeFormasi, setTipeFormasi] = useState('4-3-3')
  const [slots, setSlots] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (type, text) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 3500)
  }

  // Map foto pemain berdasarkan nama
  const fotoMap = useMemo(() => {
    const map = {}
    siswaList.forEach((s) => {
      if (s.nama && s.foto_url) {
        map[s.nama.trim().toLowerCase()] = s.foto_url
      }
    })
    return map
  }, [siswaList])

  // Daftar siswa yang berada di kategori aktif (plus opsi semua siswa jika kurang)
  const siswaKategori = useMemo(() => {
    return siswaList.filter(
      (s) => String(s.kategori || '').toLowerCase() === String(activeKategori || '').toLowerCase()
    )
  }, [siswaList, activeKategori])

  // Load daftar kategori sekali di awal
  useEffect(() => {
    let isMounted = true
    async function loadKategori() {
      const { data } = await supabase.from('kategori').select('nama')
      if (!isMounted) return
      if (data && data.length > 0) {
        const sorted = sortKategori(data.map((k) => k.nama))
        setKategoriList(sorted)
        setActiveKategori(sorted[0])
      }
    }
    loadKategori()
    return () => {
      isMounted = false
    }
  }, [])

  // Load data formasi setiap kategori berubah
  useEffect(() => {
    let isMounted = true
    async function loadFormasi() {
      const { data } = await supabase
        .from('formasi')
        .select('*')
        .eq('kategori', activeKategori)
        .single()

      if (!isMounted) return
      if (data) {
        setTipeFormasi(data.tipe_formasi || '4-3-3')
        setSlots(data.slots || {})
      } else {
        setTipeFormasi('4-3-3')
        setSlots({})
      }
      setLoading(false)
    }
    if (activeKategori) loadFormasi()
    return () => {
      isMounted = false
    }
  }, [activeKategori])

  const rows = FORMASI_PRESETS[tipeFormasi] || FORMASI_PRESETS['4-3-3']
  const allPositions = rows.flat()

  const handleChangeSlot = (posId, namaPemain) => {
    setSlots((prev) => ({
      ...prev,
      [posId]: namaPemain
    }))
  }

  const handleResetSlots = () => {
    setSlots({})
    showToast('success', 'Formasi dikosongkan. Klik Simpan untuk menerapkan.')
  }

  const handleSimpan = async () => {
    setSaving(true)
    const { error } = await supabase
      .from('formasi')
      .upsert(
        {
          kategori: activeKategori,
          tipe_formasi: tipeFormasi,
          slots,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'kategori' }
      )

    setSaving(false)
    if (error) {
      showToast('error', 'Gagal menyimpan formasi: ' + error.message)
      return
    }
    showToast('success', `Formasi ${activeKategori} (${tipeFormasi}) berhasil disimpan!`)
  }

  return (
    <div className="space-y-4">
      {/* Toast Notifikasi */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[100] flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold transition-all ${
            toast.type === 'success'
              ? 'bg-[#00AA5B] text-white border-[#009450]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Shield size={22} />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
              Atur Formasi Tim
            </h2>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Tentukan susunan Starting XI per kelompok usia (otomatis tampil di halaman publik /formasi).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetSlots}
            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-[#1F2937] text-xs font-bold px-3 py-2.5 rounded-lg transition cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Kosongkan</span>
          </button>
          <button
            type="button"
            onClick={handleSimpan}
            disabled={saving}
            className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Save size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan Formasi'}</span>
          </button>
        </div>
      </div>

      {/* Pilihan Kategori & Skema */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {kategoriList.map((kat) => (
            <button
              key={kat}
              type="button"
              onClick={() => {
                setLoading(true)
                setActiveKategori(kat)
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                activeKategori === kat
                  ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                  : 'bg-white text-[#6D7588] border-[#E5E7E9] hover:border-[#00AA5B]'
              }`}
            >
              {kat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#6D7588]">Skema:</span>
          <select
            value={tipeFormasi}
            onChange={(e) => setTipeFormasi(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-1.5 text-xs font-bold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
          >
            {Object.keys(FORMASI_PRESETS).map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid: Pratinjau Lapangan + Dropdown Slot Posisi */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Kiri: Pratinjau Lapangan */}
        <div className="lg:col-span-3 relative rounded-2xl overflow-hidden border-4 border-white shadow-md bg-[#009450] p-4 sm:p-5 min-h-[480px] flex flex-col justify-between">
          {/* Garis Lapangan */}
          <div className="absolute inset-0 pointer-events-none opacity-25">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-2 border-white" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-16 border-2 border-t-0 border-white" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-40 h-16 border-2 border-b-0 border-white" />
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center text-white text-xs font-bold relative z-10">
              Memuat formasi {activeKategori}...
            </div>
          ) : (
            <div className="relative z-10 flex-1 flex flex-col justify-between py-2 gap-4">
              {rows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex items-center justify-around gap-2">
                  {row.map((pos) => {
                    const playerName = slots[pos.id]
                    const fotoUrl = playerName ? fotoMap[playerName.trim().toLowerCase()] : null
                    return (
                      <div key={pos.id} className="flex flex-col items-center gap-1 min-w-[60px] max-w-[92px]">
                        <div className="relative">
                          <div
                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-white flex items-center justify-center font-extrabold text-[11px] shadow-md overflow-hidden ${
                              pos.id === 'gk'
                                ? 'bg-amber-400 text-[#1F2937]'
                                : playerName
                                ? 'bg-white text-[#008748]'
                                : 'bg-black/25 text-white/80'
                            }`}
                          >
                            {fotoUrl ? (
                              <img src={fotoUrl} alt={playerName} className="w-full h-full object-cover" />
                            ) : (
                              pos.label
                            )}
                          </div>
                          {fotoUrl && (
                            <span className="absolute -bottom-1 -right-1 bg-[#1F2937] text-white text-[8px] font-black px-1 py-0.5 rounded-full border border-white leading-none">
                              {pos.label}
                            </span>
                          )}
                        </div>
                        <span className="bg-black/55 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-0.5 rounded-full truncate max-w-full text-center">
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

        {/* Kanan: Pengaturan Pemain per Posisi */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#F0F3F7] pb-2.5">
            <h3 className="text-xs font-extrabold text-[#212121] flex items-center gap-1.5">
              <Users size={14} className="text-[#00AA5B]" />
              <span>Susunan Pemain ({activeKategori})</span>
            </h3>
            <span className="text-[10px] font-bold bg-[#E6F7EF] text-[#008748] px-2 py-0.5 rounded-full">
              {siswaKategori.length} Siswa
            </span>
          </div>

          <div className="space-y-2.5 max-h-[410px] overflow-y-auto pr-1">
            {allPositions.map((pos) => (
              <div key={pos.id} className="flex items-center gap-2.5">
                <span
                  className={`w-12 text-center text-[11px] font-extrabold py-1.5 rounded-lg shrink-0 ${
                    pos.id === 'gk'
                      ? 'bg-amber-400 text-[#1F2937]'
                      : 'bg-[#212121] text-white'
                  }`}
                >
                  {pos.label}
                </span>

                <select
                  value={slots[pos.id] || ''}
                  onChange={(e) => handleChangeSlot(pos.id, e.target.value)}
                  className="flex-1 bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-1.5 text-xs font-medium text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B]"
                >
                  <option value="">-- Kosong --</option>
                  {siswaKategori.length > 0 && (
                    <optgroup label={`Siswa ${activeKategori}`}>
                      {siswaKategori.map((s) => (
                        <option key={s.id} value={s.nama}>
                          {s.nama} ({s.posisi || '-'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Semua Siswa Lainnya">
                    {siswaList
                      .filter(
                        (s) =>
                          String(s.kategori || '').toLowerCase() !==
                          String(activeKategori || '').toLowerCase()
                      )
                      .map((s) => (
                        <option key={s.id} value={s.nama}>
                          {s.nama} ({s.kategori})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}