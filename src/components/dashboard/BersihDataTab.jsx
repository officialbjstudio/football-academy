import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '../../supabaseClient'
import ConfirmModal from '../ConfirmModal'
import {
  Trash2,
  Download,
  Database,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react'

const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
]

export default function BersihDataTab({ onRefresh, onNotify }) {
  const now = new Date()
  const [selectedBulan, setSelectedBulan] = useState(now.getMonth()) // 0 - 11
  const [selectedTahun, setSelectedTahun] = useState(now.getFullYear())

  const [absensiBulan, setAbsensiBulan] = useState([])
  const [totalSemua, setTotalSemua] = useState(0)
  const [loading, setLoading] = useState(true)

  const [sudahDownload, setSudahDownload] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const notify = (type, message) => {
    if (onNotify) {
      onNotify(type, message)
    } else {
      alert(message)
    }
  }

  // Rentang tanggal ISO untuk bulan & tahun yang dipilih
  const rangeBulan = useMemo(() => {
    const start = new Date(selectedTahun, selectedBulan, 1, 0, 0, 0)
    const end = new Date(selectedTahun, selectedBulan + 1, 1, 0, 0, 0)
    return {
      startIso: start.toISOString(),
      endIso: end.toISOString(),
      label: `${NAMA_BULAN[selectedBulan]} ${selectedTahun}`
    }
  }, [selectedBulan, selectedTahun])

  const loadData = useCallback(async () => {
    setLoading(true)
    setSudahDownload(false)

    const [totalRes, bulanRes] = await Promise.all([
      supabase.from('absensi').select('id', { count: 'exact', head: true }),
      supabase
        .from('absensi')
        .select('id, created_at, status, siswa(nama, kode_qr, kategori)')
        .gte('created_at', rangeBulan.startIso)
        .lt('created_at', rangeBulan.endIso)
        .order('created_at', { ascending: true })
    ])

    setTotalSemua(totalRes.count || 0)
    setAbsensiBulan(bulanRes.data || [])
    setLoading(false)
  }, [rangeBulan.startIso, rangeBulan.endIso])

  useEffect(() => {
    const t = setTimeout(() => {
      loadData()
    }, 0)
    return () => clearTimeout(t)
  }, [loadData])

  // Daftar tahun (3 tahun ke belakang sampai tahun ini)
  const tahunOptions = useMemo(() => {
    const y = new Date().getFullYear()
    return [y, y - 1, y - 2, y - 3]
  }, [])

  // Export CSV Backup
  const handleDownloadCSV = () => {
    if (absensiBulan.length === 0) {
      notify('error', `Tidak ada data absensi di ${rangeBulan.label}.`)
      return
    }

    const headers = ['No', 'Tanggal', 'Jam', 'Kode QR', 'Nama Siswa', 'Kategori', 'Status']
    const rows = absensiBulan.map((row, idx) => {
      const dt = row.created_at ? new Date(row.created_at) : null
      const tanggal = dt ? dt.toLocaleDateString('id-ID') : '-'
      const jam = dt
        ? dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        : '-'
      const nama = row.siswa?.nama || '-'
      const kode = row.siswa?.kode_qr || '-'
      const kat = row.siswa?.kategori || '-'
      const status = row.status || 'Hadir'

      // Escape koma & tanda kutip untuk CSV aman dibuka di Excel
      const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
      return [idx + 1, tanggal, jam, kode, nama, kat, status].map(esc).join(',')
    })

    // \uFEFF = BOM UTF-8 agar Excel Indonesia otomatis baca kolom dengan rapi
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    const fileLabel = `${NAMA_BULAN[selectedBulan]}-${selectedTahun}`.toUpperCase()
    link.href = url
    link.download = `BACKUP-ABSENSI-${fileLabel}.csv`
    link.click()
    URL.revokeObjectURL(url)

    setSudahDownload(true)
    notify('success', `Backup CSV ${rangeBulan.label} (${absensiBulan.length} data) berhasil diunduh!`)
  }

  // Hapus data absensi bulan yang dipilih
  const confirmHapus = async () => {
    setDeleting(true)
    const { error } = await supabase
      .from('absensi')
      .delete()
      .gte('created_at', rangeBulan.startIso)
      .lt('created_at', rangeBulan.endIso)
    setDeleting(false)
    setShowConfirm(false)

    if (error) {
      notify('error', 'Gagal membersihkan data: ' + error.message)
      return
    }

    const jumlah = absensiBulan.length
    notify('success', `${jumlah} data absensi ${rangeBulan.label} berhasil dibersihkan!`)
    await loadData()
    if (onRefresh) onRefresh()
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <Trash2 size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
                Bersihkan Data Absensi
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-600 text-white px-2.5 py-0.5 rounded-full">
                Arsip &amp; Hapus
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              Unduh backup CSV per bulan lalu bersihkan data lama agar database Supabase tetap ringan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2.5 rounded-lg transition cursor-pointer shrink-0"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Database size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588]">Total Data di Server</p>
            <p className="text-xl font-extrabold text-[#212121] tabular-nums leading-tight mt-0.5">
              {loading ? '...' : totalSemua}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Calendar size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588]">
              Data {rangeBulan.label}
            </p>
            <p className="text-xl font-extrabold text-[#212121] tabular-nums leading-tight mt-0.5">
              {loading ? '...' : absensiBulan.length}
            </p>
          </div>
        </div>
      </div>

      {/* Panel Pilih Bulan & Aksi */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Pilih Bulan
            </label>
            <select
              value={selectedBulan}
              onChange={(e) => setSelectedBulan(Number(e.target.value))}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            >
              {NAMA_BULAN.map((nama, idx) => (
                <option key={nama} value={idx}>
                  {nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Pilih Tahun
            </label>
            <select
              value={selectedTahun}
              onChange={(e) => setSelectedTahun(Number(e.target.value))}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            >
              {tahunOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Langkah Aman */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <p className="font-extrabold">Prosedur Aman Pembersihan Data:</p>
            <p className="mt-0.5">
              Unduh dulu <b>Backup CSV</b> untuk bulan <b>{rangeBulan.label}</b>. Setelah file berhasil terunduh, tombol <b>Hapus Data Bulan Ini</b> akan aktif secara otomatis agar data tidak hilang tanpa arsip.
            </p>
          </div>
        </div>

        {/* Tombol Backup & Hapus */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleDownloadCSV}
            disabled={loading || absensiBulan.length === 0}
            className="inline-flex items-center justify-center gap-2 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-50 text-white text-xs font-bold py-3 px-4 rounded-xl transition cursor-pointer shadow-sm"
          >
            {sudahDownload ? <CheckCircle2 size={16} /> : <Download size={16} />}
            <span>
              {sudahDownload
                ? `CSV ${rangeBulan.label} Sudah Diunduh`
                : `1. Download Backup CSV (${absensiBulan.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={loading || absensiBulan.length === 0 || !sudahDownload}
            className="inline-flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-3 px-4 rounded-xl transition cursor-pointer shadow-sm"
            title={
              !sudahDownload
                ? 'Download Backup CSV terlebih dahulu'
                : 'Hapus data bulan ini'
            }
          >
            <Trash2 size={16} />
            <span>2. Hapus Data {rangeBulan.label}</span>
          </button>
        </div>

        {sudahDownload && absensiBulan.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#008748]">
            <ShieldCheck size={14} />
            <span>Backup siap! Anda sekarang bisa membersihkan data {rangeBulan.label} dengan aman.</span>
          </div>
        )}
      </div>

      {/* Preview Singkat Data Bulan Ini */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F0F3F7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={15} className="text-[#00AA5B]" />
            <h3 className="text-xs font-extrabold text-[#212121]">
              Preview Data {rangeBulan.label}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#6D7588]">
            {absensiBulan.length > 10
              ? `Menampilkan 10 dari ${absensiBulan.length} baris`
              : `${absensiBulan.length} baris`}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-[#6D7588]">
            Memuat data absensi...
          </div>
        ) : absensiBulan.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-xs font-bold text-[#212121]">Tidak ada data absensi</p>
            <p className="text-[11px] text-[#6D7588] mt-0.5">
              Bulan {rangeBulan.label} sudah bersih atau belum ada rekapan absensi.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#6D7588] font-bold border-b border-[#F0F3F7]">
                <tr>
                  <th className="px-4 py-2.5">Tanggal</th>
                  <th className="px-4 py-2.5">Nama Siswa</th>
                  <th className="px-4 py-2.5">Kategori</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3F7]">
                {absensiBulan.slice(0, 10).map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#6D7588]">
                      {row.created_at
                        ? new Date(row.created_at).toLocaleDateString('id-ID')
                        : '-'}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#212121]">
                      {row.siswa?.nama || '-'}
                    </td>
                    <td className="px-4 py-2.5 text-[#6D7588]">
                      {row.siswa?.kategori || '-'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-block bg-[#00AA5B]/10 text-[#008748] font-bold px-2 py-0.5 rounded text-[10px]">
                        {row.status || 'Hadir'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Hapus */}
      <ConfirmModal
        open={showConfirm}
        title={`Hapus Data ${rangeBulan.label}?`}
        message={`Sebanyak ${absensiBulan.length} baris absensi bulan ${rangeBulan.label} akan dihapus permanen dari Supabase. Pastikan file backup CSV sudah tersimpan dengan aman.`}
        loading={deleting}
        onConfirm={confirmHapus}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  )
}