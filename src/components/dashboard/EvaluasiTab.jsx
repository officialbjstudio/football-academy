import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../../supabaseClient'
import {
  Award,
  Sliders,
  TrendingUp,
  Search,
  Filter,
  ArrowUpCircle,
  CheckCircle2,
  Pencil,
  X,
  Save,
  Users
} from 'lucide-react'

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

export default function EvaluasiTab({ siswaList = [], onRefresh }) {
  const [evaluasiMap, setEvaluasiMap] = useState({})
  const [kehadiranMap, setKehadiranMap] = useState({})
  const [kategoriList, setKategoriList] = useState(['U-10', 'U-12', 'U-15', 'Senior'])
  const [filterKategori, setFilterKategori] = useState('Semua')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  // Bobot kriteria
  const [kriteria, setKriteria] = useState({
    bobot_kehadiran: 40,
    bobot_keaktifan: 25,
    bobot_skill: 25,
    bobot_fisik: 10,
    batas_layak: 80,
    batas_cukup: 60
  })
  const [showBobot, setShowBobot] = useState(false)
  const [savingBobot, setSavingBobot] = useState(false)

  // Modal input nilai siswa
  const [selectedSiswa, setSelectedSiswa] = useState(null)
  const [formNilai, setFormNilai] = useState({
    target_kelas: 'Senior',
    nilai_keaktifan: 75,
    nilai_skill: 75,
    nilai_fisik: 75,
    catatan: ''
  })
  const [savingNilai, setSavingNilai] = useState(false)

  const totalBobot =
    Number(kriteria.bobot_kehadiran) +
    Number(kriteria.bobot_keaktifan) +
    Number(kriteria.bobot_skill) +
    Number(kriteria.bobot_fisik)

  const applyEvaluasiData = ({ kritRes, evalRes, absenRes, katRes }) => {
    if (!kritRes.error && kritRes.data) {
      setKriteria({
        bobot_kehadiran: kritRes.data.bobot_kehadiran ?? 40,
        bobot_keaktifan: kritRes.data.bobot_keaktifan ?? 25,
        bobot_skill: kritRes.data.bobot_skill ?? 25,
        bobot_fisik: kritRes.data.bobot_fisik ?? 10,
        batas_layak: kritRes.data.batas_layak ?? 80,
        batas_cukup: kritRes.data.batas_cukup ?? 60
      })
    }

    if (!evalRes.error && evalRes.data) {
      const map = {}
      evalRes.data.forEach((ev) => {
        map[ev.siswa_id] = ev
      })
      setEvaluasiMap(map)
    }

    if (!absenRes.error && absenRes.data) {
      const countHadir = {}
      absenRes.data.forEach((a) => {
        if (String(a.status_hadir || '').toLowerCase() === 'hadir') {
          countHadir[a.siswa_id] = (countHadir[a.siswa_id] || 0) + 1
        }
      })
      setKehadiranMap(countHadir)
    }

    if (!katRes.error && katRes.data && katRes.data.length > 0) {
      setKategoriList(sortKategori(katRes.data.map((k) => k.nama)))
    }
  }

  const fetchEvaluasiData = async () => {
    const [kritRes, evalRes, absenRes, katRes] = await Promise.all([
      supabase.from('kriteria_evaluasi').select('*').eq('id', 1).single(),
      supabase.from('evaluasi').select('*'),
      supabase.from('absensi').select('siswa_id, status_hadir'),
      supabase.from('kategori').select('nama')
    ])

    applyEvaluasiData({ kritRes, evalRes, absenRes, katRes })
    setLoading(false)
  }

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      const [kritRes, evalRes, absenRes, katRes] = await Promise.all([
        supabase.from('kriteria_evaluasi').select('*').eq('id', 1).single(),
        supabase.from('evaluasi').select('*'),
        supabase.from('absensi').select('siswa_id, status_hadir'),
        supabase.from('kategori').select('nama')
      ])

      if (!isMounted) return
      applyEvaluasiData({ kritRes, evalRes, absenRes, katRes })
      setLoading(false)
    }

    loadInitial()

    return () => {
      isMounted = false
    }
  }, [])

  // Hitung max kehadiran global agar jadi patokan 100% yang adil
  const maxHadirGlobal = useMemo(() => {
    const values = Object.values(kehadiranMap)
    if (values.length === 0) return 1
    return Math.max(...values, 1)
  }, [kehadiranMap])

  const hasilEvaluasi = useMemo(() => {
    const pembagi = totalBobot > 0 ? totalBobot : 100

    return siswaList
      .map((siswa) => {
        const jmlHadir = kehadiranMap[siswa.id] || 0
        const persenHadir = Math.min(100, Math.round((jmlHadir / maxHadirGlobal) * 100))

        const ev = evaluasiMap[siswa.id]
        const keaktifan = ev?.nilai_keaktifan ?? 0
        const skill = ev?.nilai_skill ?? 0
        const fisik = ev?.nilai_fisik ?? 0
        const targetKelas = ev?.target_kelas || 'Senior'
        const catatan = ev?.catatan || ''

        const skorAkhir = Math.round(
          (persenHadir * kriteria.bobot_kehadiran +
            keaktifan * kriteria.bobot_keaktifan +
            skill * kriteria.bobot_skill +
            fisik * kriteria.bobot_fisik) /
            pembagi
        )

        let status = 'Belum Layak'
        let badgeClass = 'bg-slate-100 text-slate-600'
        let barClass = 'bg-slate-400'
        if (skorAkhir >= kriteria.batas_layak) {
          status = 'Sangat Layak'
          badgeClass = 'bg-[#E6F7EF] text-[#008748]'
          barClass = 'bg-[#00AA5B]'
        } else if (skorAkhir >= kriteria.batas_cukup) {
          status = 'Cukup Layak'
          badgeClass = 'bg-amber-100 text-amber-700'
          barClass = 'bg-amber-500'
        }

        return {
          ...siswa,
          jmlHadir,
          persenHadir,
          keaktifan,
          skill,
          fisik,
          targetKelas,
          catatan,
          sudahDinilai: Boolean(ev),
          skorAkhir,
          status,
          badgeClass,
          barClass
        }
      })
      .filter((item) => {
        const cocokKat = filterKategori === 'Semua' || item.kategori === filterKategori
        const q = search.toLowerCase()
        const cocokCari =
          String(item.nama || '').toLowerCase().includes(q) ||
          String(item.kategori || '').toLowerCase().includes(q) ||
          String(item.kode_qr || '').toLowerCase().includes(q)
        return cocokKat && cocokCari
      })
      .sort((a, b) => b.skorAkhir - a.skorAkhir)
  }, [siswaList, evaluasiMap, kehadiranMap, maxHadirGlobal, kriteria, totalBobot, filterKategori, search])

  const totalSangatLayak = hasilEvaluasi.filter((s) => s.status === 'Sangat Layak').length
  const totalCukupLayak = hasilEvaluasi.filter((s) => s.status === 'Cukup Layak').length

  const handleSimpanBobot = async (e) => {
    e.preventDefault()
    if (totalBobot !== 100) {
      alert(`Total bobot harus 100%. Saat ini: ${totalBobot}%`)
      return
    }
    setSavingBobot(true)
    const { error } = await supabase.from('kriteria_evaluasi').upsert({
      id: 1,
      ...kriteria,
      updated_at: new Date().toISOString()
    })
    setSavingBobot(false)
    if (error) {
      alert('Gagal menyimpan bobot: ' + error.message)
      return
    }
    setShowBobot(false)
  }

  const openModalNilai = (item) => {
    setSelectedSiswa(item)
    setFormNilai({
      target_kelas: item.targetKelas || 'Senior',
      nilai_keaktifan: item.sudahDinilai ? item.keaktifan : 75,
      nilai_skill: item.sudahDinilai ? item.skill : 75,
      nilai_fisik: item.sudahDinilai ? item.fisik : 75,
      catatan: item.catatan || ''
    })
  }

  const handleSimpanNilai = async (e) => {
    e.preventDefault()
    if (!selectedSiswa) return
    setSavingNilai(true)

    const { error } = await supabase.from('evaluasi').upsert(
      {
        siswa_id: selectedSiswa.id,
        target_kelas: formNilai.target_kelas,
        nilai_keaktifan: Number(formNilai.nilai_keaktifan),
        nilai_skill: Number(formNilai.nilai_skill),
        nilai_fisik: Number(formNilai.nilai_fisik),
        catatan: formNilai.catatan.trim() || null,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'siswa_id' }
    )

    setSavingNilai(false)
    if (error) {
      alert('Gagal menyimpan penilaian: ' + error.message)
      return
    }
    setSelectedSiswa(null)
    fetchEvaluasiData()
  }

  const handleNaikkanKelas = async (item) => {
    if (item.kategori === item.targetKelas) {
      alert(`${item.nama} sudah berada di kelas ${item.targetKelas}.`)
      return
    }
    const ok = window.confirm(
      `Naikkan "${item.nama}" (Skor ${item.skorAkhir}%) dari ${item.kategori} ke ${item.targetKelas}?`
    )
    if (!ok) return

    const { error } = await supabase
      .from('siswa')
      .update({ kategori: item.targetKelas })
      .eq('id', item.id)

    if (error) {
      alert('Gagal menaikkan kelas: ' + error.message)
      return
    }
    alert(`${item.nama} berhasil dipindahkan ke ${item.targetKelas}!`)
    if (onRefresh) onRefresh()
    fetchEvaluasiData()
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <Award size={22} />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
              Evaluasi & Kelayakan Pemain
            </h2>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Analisis otomatis persentase kelayakan naik kelas / Senior.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowBobot(!showBobot)}
          className="inline-flex items-center justify-center gap-1.5 bg-[#212121] hover:bg-black text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <Sliders size={15} />
          <span>{showBobot ? 'Tutup Bobot' : 'Atur Bobot Kriteria'}</span>
        </button>
      </div>

      {/* Panel Pengaturan Bobot */}
      {showBobot && (
        <form
          onSubmit={handleSimpanBobot}
          className="bg-white rounded-xl border border-[#E5E7E9] p-4 space-y-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#212121]">
              Bobot Penilaian (Total Harus 100%)
            </p>
            <span
              className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                totalBobot === 100
                  ? 'bg-[#E6F7EF] text-[#008748]'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              Total: {totalBobot}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { key: 'bobot_kehadiran', label: 'Kehadiran (%)' },
              { key: 'bobot_keaktifan', label: 'Keaktifan (%)' },
              { key: 'bobot_skill', label: 'Skill Teknik (%)' },
              { key: 'bobot_fisik', label: 'Fisik & Usia (%)' }
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={kriteria[field.key]}
                  onChange={(e) =>
                    setKriteria({ ...kriteria, [field.key]: Number(e.target.value) })
                  }
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-bold text-[#212121] focus:outline-none focus:border-[#00AA5B]"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#F0F3F7]">
            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Batas Minimal Sangat Layak (%)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={kriteria.batas_layak}
                onChange={(e) =>
                  setKriteria({ ...kriteria, batas_layak: Number(e.target.value) })
                }
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-bold text-[#212121]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                Batas Minimal Cukup Layak (%)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={kriteria.batas_cukup}
                onChange={(e) =>
                  setKriteria({ ...kriteria, batas_cukup: Number(e.target.value) })
                }
                className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-bold text-[#212121]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingBobot || totalBobot !== 100}
              className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer"
            >
              <Save size={14} />
              <span>{savingBobot ? 'Menyimpan...' : 'Simpan Bobot'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 3 Ringkasan Mini */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588]">Total</p>
            <p className="text-lg font-extrabold text-[#212121] tabular-nums">
              {hasilEvaluasi.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588]">Layak</p>
            <p className="text-lg font-extrabold text-[#00AA5B] tabular-nums">
              {totalSangatLayak}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <TrendingUp size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588]">Cukup</p>
            <p className="text-lg font-extrabold text-amber-600 tabular-nums">
              {totalCukupLayak}
            </p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-3.5 space-y-3">
        <div className="relative">
          <Search size={16} className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama pemain..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-medium text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B]"
          />
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9FA6B2] mr-1">
            <Filter size={12} /> Kelas:
          </span>
          {['Semua', ...kategoriList].map((kat) => (
            <button
              key={kat}
              onClick={() => setFilterKategori(kat)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                filterKategori === kat
                  ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                  : 'bg-white text-[#6D7588] border-[#E5E7E9] hover:border-[#00AA5B]'
              }`}
            >
              {kat}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Ranking Evaluasi */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs font-semibold text-[#6D7588]">
            Menghitung analisis kelayakan pemain...
          </div>
        ) : hasilEvaluasi.length === 0 ? (
          <div className="p-10 text-center text-xs font-semibold text-[#6D7588]">
            Belum ada data pemain untuk dievaluasi.
          </div>
        ) : (
          <div className="divide-y divide-[#F0F3F7]">
            {hasilEvaluasi.map((item, idx) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-[#212121] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    #{idx + 1}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <p className="text-sm font-extrabold text-[#212121] truncate">
                        {item.nama}
                      </p>
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {item.kategori} → {item.targetKelas}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.badgeClass}`}>
                        {item.status}
                      </span>
                    </div>

                    {/* Progress Bar Probability */}
                    <div className="flex items-center gap-2.5 max-w-md">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${item.barClass}`}
                          style={{ width: `${item.skorAkhir}%` }}
                        />
                      </div>
                      <span className="text-xs font-extrabold text-[#212121] tabular-nums w-10 text-right">
                        {item.skorAkhir}%
                      </span>
                    </div>

                    <p className="text-[11px] text-[#6D7588]">
                      Hadir: <b>{item.persenHadir}%</b> ({item.jmlHadir}x) • Keaktifan: <b>{item.keaktifan}</b> • Skill: <b>{item.skill}</b> • Fisik: <b>{item.fisik}</b>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openModalNilai(item)}
                    className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition cursor-pointer"
                  >
                    <Pencil size={13} />
                    <span>{item.sudahDinilai ? 'Ubah Nilai' : 'Nilai'}</span>
                  </button>

                  {item.status === 'Sangat Layak' && item.kategori !== item.targetKelas && (
                    <button
                      onClick={() => handleNaikkanKelas(item)}
                      className="inline-flex items-center gap-1 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-bold px-3 py-2 rounded-lg transition cursor-pointer"
                      title={`Naikkan ke ${item.targetKelas}`}
                    >
                      <ArrowUpCircle size={14} />
                      <span>Naikkan</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Input Nilai Pemain */}
      {selectedSiswa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSimpanNilai}
            className="bg-white rounded-2xl border border-[#E5E7E9] w-full max-w-md p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#F0F3F7]">
              <div>
                <h3 className="text-sm font-extrabold text-[#212121]">
                  Penilaian: {selectedSiswa.nama}
                </h3>
                <p className="text-[11px] text-[#6D7588]">
                  Kehadiran otomatis: {selectedSiswa.persenHadir}% ({selectedSiswa.jmlHadir}x hadir)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSiswa(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                  Target Kelas Tujuan
                </label>
                <select
                  value={formNilai.target_kelas}
                  onChange={(e) => setFormNilai({ ...formNilai, target_kelas: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs font-bold text-[#212121]"
                >
                  {kategoriList.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              {[
                { key: 'nilai_keaktifan', label: 'Nilai Keaktifan & Disiplin (0-100)' },
                { key: 'nilai_skill', label: 'Nilai Skill & Teknik Dasar (0-100)' },
                { key: 'nilai_fisik', label: 'Nilai Fisik & Usia (0-100)' }
              ].map((item) => (
                <div key={item.key}>
                  <div className="flex justify-between text-[11px] font-bold text-[#6D7588] mb-1">
                    <span>{item.label}</span>
                    <span className="text-[#00AA5B]">{formNilai[item.key]}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={formNilai[item.key]}
                    onChange={(e) =>
                      setFormNilai({ ...formNilai, [item.key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#00AA5B]"
                  />
                </div>
              ))}

              <div>
                <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
                  Catatan Pelatih (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={formNilai.catatan}
                  onChange={(e) => setFormNilai({ ...formNilai, catatan: e.target.value })}
                  placeholder="Contoh: Stamina bagus, siap uji coba di skuad Senior..."
                  className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3 py-2 text-xs text-[#212121]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSiswa(null)}
                className="px-4 py-2 rounded-lg border border-[#E5E7E9] text-xs font-bold text-[#6D7588] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingNilai}
                className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
              >
                <Save size={14} />
                <span>{savingNilai ? 'Menyimpan...' : 'Simpan Nilai'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}