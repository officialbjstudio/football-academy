const formatJam = (createdAt) => {
  if (!createdAt) return '-'
  const date = new Date(createdAt)
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatTanggalIndo = (tgl) => {
  if (!tgl) return '-'
  const date = new Date(`${tgl}T00:00:00`)
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

const escapeHtml = (str) =>
  String(str ?? '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function downloadLaporanCSV({
  filteredRekap = [],
  filterKategori = 'Semua',
  totalSiswa = 0,
  hadirHariIni = 0,
  namaAkademi = 'Football Academy Barudak FC'
}) {
  if (filteredRekap.length === 0) {
    return { ok: false, message: 'Belum ada data absensi untuk diunduh.' }
  }

  const today = new Date().toISOString().split('T')[0]
  const waktuCetak = new Date().toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

  const rowsHtml = filteredRekap
    .map((item, idx) => {
      const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'
      return `
        <tr style="background-color:${bg};">
          <td style="border:1px solid #CBD5E1; padding:8px 10px; text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #CBD5E1; padding:8px 12px; font-weight:bold; color:#1E293B;">${escapeHtml(
            item.siswa?.nama || 'Siswa Tidak Dikenal'
          )}</td>
          <td style="border:1px solid #CBD5E1; padding:8px 12px; text-align:center; font-family:Consolas, monospace;">${escapeHtml(
            item.siswa?.kode_qr || '-'
          )}</td>
          <td style="border:1px solid #CBD5E1; padding:8px 12px; text-align:center; font-weight:bold; color:#008748;">${escapeHtml(
            item.siswa?.kategori || '-'
          )}</td>
          <td style="border:1px solid #CBD5E1; padding:8px 12px; text-align:center;">${escapeHtml(
            formatTanggalIndo(item.tanggal)
          )}</td>
          <td style="border:1px solid #CBD5E1; padding:8px 12px; text-align:center;">${escapeHtml(
            formatJam(item.created_at)
          )} WIB</td>
          <td style="border:1px solid #CBD5E1; padding:8px 12px; text-align:center; background-color:#E6F7EE; color:#008748; font-weight:bold;">Hadir</td>
        </tr>
      `
    })
    .join('')

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
          table { border-collapse: collapse; }
        </style>
      </head>
      <body>
        <table>
          <!-- Lebar kolom biar teks tidak kepotong di Excel -->
          <colgroup>
            <col style="width:55px;" />
            <col style="width:230px;" />
            <col style="width:120px;" />
            <col style="width:100px;" />
            <col style="width:170px;" />
            <col style="width:110px;" />
            <col style="width:95px;" />
          </colgroup>

          <!-- Banner Judul -->
          <tr>
            <td colspan="7" style="background-color:#00AA5B; color:#FFFFFF; font-size:16pt; font-weight:bold; text-align:center; padding:12px;">
              LAPORAN ABSENSI AKADEMI
            </td>
          </tr>
          <tr>
            <td colspan="7" style="background-color:#008748; color:#FFFFFF; font-size:11pt; text-align:center; padding:6px;">
              ${escapeHtml(namaAkademi)}
            </td>
          </tr>

          <tr><td colspan="7" style="height:10px;"></td></tr>

          <!-- Ringkasan Info -->
          <tr>
            <td colspan="2" style="background-color:#F1F5F9; border:1px solid #CBD5E1; padding:6px 10px; font-weight:bold;">Filter Kategori</td>
            <td colspan="2" style="border:1px solid #CBD5E1; padding:6px 10px;">${escapeHtml(filterKategori)}</td>
            <td colspan="2" style="background-color:#F1F5F9; border:1px solid #CBD5E1; padding:6px 10px; font-weight:bold;">Total Siswa</td>
            <td style="border:1px solid #CBD5E1; padding:6px 10px; text-align:center; font-weight:bold;">${totalSiswa}</td>
          </tr>
          <tr>
            <td colspan="2" style="background-color:#F1F5F9; border:1px solid #CBD5E1; padding:6px 10px; font-weight:bold;">Tanggal Cetak</td>
            <td colspan="2" style="border:1px solid #CBD5E1; padding:6px 10px;">${escapeHtml(waktuCetak)} WIB</td>
            <td colspan="2" style="background-color:#F1F5F9; border:1px solid #CBD5E1; padding:6px 10px; font-weight:bold;">Total Kehadiran</td>
            <td style="border:1px solid #CBD5E1; padding:6px 10px; text-align:center; font-weight:bold; color:#008748;">${filteredRekap.length}</td>
          </tr>
          <tr>
            <td colspan="2" style="background-color:#F1F5F9; border:1px solid #CBD5E1; padding:6px 10px; font-weight:bold;">Status Laporan</td>
            <td colspan="2" style="border:1px solid #CBD5E1; padding:6px 10px;">Resmi / Arsip Akademi</td>
            <td colspan="2" style="background-color:#F1F5F9; border:1px solid #CBD5E1; padding:6px 10px; font-weight:bold;">Hadir Hari Ini</td>
            <td style="border:1px solid #CBD5E1; padding:6px 10px; text-align:center; font-weight:bold; color:#D97706;">${hadirHariIni}</td>
          </tr>

          <tr><td colspan="7" style="height:12px;"></td></tr>

          <!-- Header Tabel -->
          <tr>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:center;">No</th>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:left;">Nama Siswa</th>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:center;">Kode QR</th>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:center;">Kategori</th>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:center;">Tanggal</th>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:center;">Jam Scan</th>
            <th style="background-color:#00AA5B; color:#FFFFFF; border:1px solid #008748; padding:9px; text-align:center;">Status</th>
          </tr>

          <!-- Data -->
          ${rowsHtml}
        </table>
      </body>
    </html>
  `

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;'
  })
  const url = URL.createObjectURL(blob)

  const fileKat = filterKategori.toLowerCase().replace(/\s+/g, '-')
  const link = document.createElement('a')
  link.href = url
  link.download = `laporan-absensi-${fileKat}-${today}.xls`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  return {
    ok: true,
    message: `Laporan Excel (${filteredRekap.length} data) berhasil diunduh!`
  }
}