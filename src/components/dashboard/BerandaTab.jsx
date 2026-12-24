import { Users, UserCheck, Clock, QrCode } from 'lucide-react'

export default function BerandaTab({ siswaList, absenHariIni, onGoToScan }) {
  const totalHadir = absenHariIni.filter((a) => a.status_hadir === 'Hadir').length
  const totalTerlambat = absenHariIni.filter((a) => a.status_hadir === 'Terlambat').length

  return (
    <div className="space-y-4">
      {/* Kartu Statistik */}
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

      {/* Banner Aksi Cepat ke Scanner */}
      <button
        onClick={onGoToScan}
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

      {/* Monitoring Aktivitas Hari Ini */}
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
  )
}