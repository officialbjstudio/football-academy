import { Download } from 'lucide-react'

export default function RekapTab({ rekapList }) {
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

  return (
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
  )
}