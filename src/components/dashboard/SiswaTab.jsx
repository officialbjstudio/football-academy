import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { QRCodeCanvas } from 'qrcode.react'
import { Search, Plus, QrCode, X, Printer, Trophy } from 'lucide-react'

export default function SiswaTab({ siswaList, onRefresh }) {
  const [searchSiswa, setSearchSiswa] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedSiswaQR, setSelectedSiswaQR] = useState(null)
  const [loading, setLoading] = useState(false)
  const [formSiswa, setFormSiswa] = useState({
    kode_qr: '',
    nama: '',
    kategori: 'U-12',
    no_wa_ortu: '',
    sisa_kuota: 8
  })

  async function handleTambahSiswa(e) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from('siswa').insert([
      {
        kode_qr: formSiswa.kode_qr.trim().toUpperCase(),
        nama: formSiswa.nama.trim(),
        kategori: formSiswa.kategori,
        no_wa_ortu: formSiswa.no_wa_ortu.trim(),
        sisa_kuota: Number(formSiswa.sisa_kuota)
      }
    ])

    if (error) {
      alert('Gagal menambah siswa: ' + error.message)
    } else {
      setShowAddModal(false)
      setFormSiswa({ kode_qr: '', nama: '', kategori: 'U-12', no_wa_ortu: '', sisa_kuota: 8 })
      onRefresh()
    }
    setLoading(false)
  }

  const filteredSiswa = siswaList.filter(
    (s) =>
      s.nama.toLowerCase().includes(searchSiswa.toLowerCase()) ||
      s.kode_qr.toLowerCase().includes(searchSiswa.toLowerCase())
  )

  return (
    <div className="space-y-3">
      {/* Search & Tombol Tambah */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama / kode..."
            value={searchSiswa}
            onChange={(e) => setSearchSiswa(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Plus size={16} /> Tambah
        </button>
      </div>

      {/* List Siswa */}
      <div className="space-y-2.5">
        {filteredSiswa.map((s) => (
          <div
            key={s.id}
            className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between"
          >
            <div>
              <h3 className="font-bold text-sm text-slate-800">{s.nama}</h3>
              <p className="text-[11px] text-slate-500">
                {s.kode_qr} • {s.kategori} • Sisa Kuota:{' '}
                <span className="font-bold text-emerald-600">{s.sisa_kuota}x</span>
              </p>
            </div>
            <button
              onClick={() => setSelectedSiswaQR(s)}
              className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <QrCode size={14} /> Kartu
            </button>
          </div>
        ))}
        {filteredSiswa.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8">Data siswa tidak ditemukan.</p>
        )}
      </div>

      {/* Modal Tambah Siswa */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-800">Tambah Siswa Baru</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleTambahSiswa} className="space-y-3">
              <input
                type="text"
                placeholder="Kode QR (contoh: FTS-004)"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={formSiswa.kode_qr}
                onChange={(e) => setFormSiswa({ ...formSiswa, kode_qr: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Nama Lengkap Siswa"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={formSiswa.nama}
                onChange={(e) => setFormSiswa({ ...formSiswa, nama: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formSiswa.kategori}
                  onChange={(e) => setFormSiswa({ ...formSiswa, kategori: e.target.value })}
                >
                  <option value="U-10">U-10</option>
                  <option value="U-12">U-12</option>
                  <option value="U-15">U-15</option>
                </select>
                <input
                  type="number"
                  placeholder="Kuota"
                  className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={formSiswa.sisa_kuota}
                  onChange={(e) => setFormSiswa({ ...formSiswa, sisa_kuota: e.target.value })}
                  required
                />
              </div>
              <input
                type="text"
                placeholder="No. WA Orang Tua (opsional)"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={formSiswa.no_wa_ortu}
                onChange={(e) => setFormSiswa({ ...formSiswa, no_wa_ortu: e.target.value })}
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Simpan Siswa'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cetak Kartu Anggota QR */}
      {selectedSiswaQR && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-xs text-center space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Kartu Anggota
              </span>
              <button onClick={() => setSelectedSiswaQR(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="border-2 border-emerald-500 rounded-2xl p-5 bg-gradient-to-b from-emerald-50 to-white space-y-3">
              <div className="flex items-center justify-center gap-1.5 text-emerald-700 font-bold text-sm">
                <Trophy size={16} /> FutsalAcademy
              </div>
              <div className="bg-white p-3 rounded-xl inline-block shadow-sm border border-slate-100">
                <QRCodeCanvas value={selectedSiswaQR.kode_qr} size={140} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-base">{selectedSiswaQR.nama}</h3>
                <p className="text-xs font-semibold text-emerald-600">
                  {selectedSiswaQR.kode_qr} • {selectedSiswaQR.kategori}
                </p>
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer size={16} /> Cetak Kartu
            </button>
          </div>
        </div>
      )}
    </div>
  )
}