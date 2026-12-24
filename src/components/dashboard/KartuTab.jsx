import { useState, useMemo, useRef } from 'react'
import {
  CreditCard,
  Search,
  Printer,
  QrCode,
  Tag,
  Filter,
  RotateCcw,
  Users,
  Trophy,
  CheckSquare,
  Upload,
  Trash2,
  Download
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

const getPosisiLabel = (posisi = '') => {
  const p = String(posisi || '').toLowerCase()
  if (p === 'kiper') return 'GOALKEEPER / KIPER'
  if (p === 'anchor') return 'ANCHOR / PEMAIN BELAKANG'
  if (p === 'flank') return 'FLANK / PEMAIN SAYAP'
  if (p === 'pivot') return 'PIVOT / PENYERANG'
  return 'PEMAIN FUTSAL'
}

const splitNama = (namaLengkap = '') => {
  const parts = String(namaLengkap || '').trim().split(' ').filter(Boolean)
  if (parts.length <= 1) return { depan: 'PEMAIN', belakang: parts[0] || '-' }
  return {
    depan: parts.slice(0, -1).join(' '),
    belakang: parts[parts.length - 1]
  }
}

// Warna kartu dikunci berdasarkan KATEGORI (bebas warna ungu)
const getCardTheme = (kategori = '') => {
  const k = String(kategori || '').toLowerCase()
  if (k.includes('12')) {
    return {
      bg: 'bg-[#00AA5B]',
      border: 'border-[#00AA5B]',
      text: 'text-[#008748]',
      hex: '#00AA5B',
      darkHex: '#008748'
    }
  }
  if (k.includes('10')) {
    return {
      bg: 'bg-red-600',
      border: 'border-red-600',
      text: 'text-red-600',
      hex: '#DC2626',
      darkHex: '#B91C1C'
    }
  }
  if (k === 'senior') {
    return {
      bg: 'bg-blue-600',
      border: 'border-blue-600',
      text: 'text-blue-600',
      hex: '#2563EB',
      darkHex: '#1D4ED8'
    }
  }
  if (k.includes('7') || k.includes('8')) {
    return {
      bg: 'bg-sky-600',
      border: 'border-sky-600',
      text: 'text-sky-600',
      hex: '#0284C7',
      darkHex: '#0369A1'
    }
  }
  if (k.includes('15')) {
    return {
      bg: 'bg-cyan-600',
      border: 'border-cyan-600',
      text: 'text-cyan-600',
      hex: '#0891B2',
      darkHex: '#0E7490'
    }
  }
  if (k.includes('18')) {
    return {
      bg: 'bg-teal-600',
      border: 'border-teal-600',
      text: 'text-teal-600',
      hex: '#0D9488',
      darkHex: '#0F766E'
    }
  }
  return {
    bg: 'bg-[#00AA5B]',
    border: 'border-[#00AA5B]',
    text: 'text-[#008748]',
    hex: '#00AA5B',
    darkHex: '#008748'
  }
}

const CLUB_NAME = 'BARUDAK FOOTBALL CLUB'

// Helper gambar rounded rectangle di Canvas
const drawRoundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

// Helper gambar proporsional CONTAIN (anti-gepeng untuk logo tim)
const drawImageContain = (ctx, img, x, y, boxW, boxH) => {
  const imgRatio = img.naturalWidth / img.naturalHeight
  const boxRatio = boxW / boxH
  let drawW = boxW
  let drawH = boxH

  if (imgRatio > boxRatio) {
    drawH = boxW / imgRatio
  } else {
    drawW = boxH * imgRatio
  }

  const offsetX = x + (boxW - drawW) / 2
  const offsetY = y + (boxH - drawH) / 2
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
}

// Helper gambar proporsional COVER (anti-gepeng untuk foto siswa bulat)
const drawImageCover = (ctx, img, x, y, boxW, boxH) => {
  const imgRatio = img.naturalWidth / img.naturalHeight
  const boxRatio = boxW / boxH
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio
    sx = (img.naturalWidth - sw) / 2
  } else {
    sh = img.naturalWidth / boxRatio
    sy = (img.naturalHeight - sh) / 2
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, boxW, boxH)
}

// Helper load image dengan CORS
const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })

export default function KartuTab({ siswaList = [] }) {
  const [search, setSearch] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')
  const [downloadingId, setDownloadingId] = useState(null)
  const [clubLogo, setClubLogo] = useState(() => {
    try {
      return localStorage.getItem('futsal_club_logo') || ''
    } catch {
      return ''
    }
  })
  const fileInputRef = useRef(null)

  const handleUploadLogo = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Pilih file gambar (PNG / JPG / WEBP).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      setClubLogo(result)
      try {
        localStorage.setItem('futsal_club_logo', result)
      } catch {
        alert('Ukuran logo terlalu besar untuk disimpan otomatis, gunakan file lebih kecil.')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleHapusLogo = () => {
    setClubLogo('')
    try {
      localStorage.removeItem('futsal_club_logo')
    } catch {
      // Abaikan
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // Fungsi Download 1 ID Card HD (1200x1780 px, anti-pecah & anti-gepeng)
  const handleDownloadCard = async (siswa) => {
    const cardKey = siswa.id || siswa.kode_qr
    setDownloadingId(cardKey)

    try {
      const W = 600
      const H = 890
      const SCALE = 2 // Resolusi output HD: 1200 x 1780 px

      const canvas = document.createElement('canvas')
      canvas.width = W * SCALE
      canvas.height = H * SCALE
      const ctx = canvas.getContext('2d')
      ctx.scale(SCALE, SCALE)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      const theme = getCardTheme(siswa.kategori)
      const { depan, belakang } = splitNama(siswa.nama)
      const qrData = String(siswa.kode_qr || siswa.id || 'FUTSAL')
      const noId = qrData.replace('FTS-', '').slice(0, 4)
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=0&data=${encodeURIComponent(
        qrData
      )}`

      // Clip kartu rounded
      drawRoundRect(ctx, 0, 0, W, H, 48)
      ctx.save()
      ctx.clip()

      // Background warna solid
      ctx.fillStyle = theme.hex
      ctx.fillRect(0, 0, W, H)

      // Pita putih tengah penuh sampai bawah
      ctx.fillStyle = '#F1F5F9'
      ctx.fillRect(W * 0.22, 0, W * 0.56, H)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(W * 0.22 - 8, 0, 8, H)
      ctx.fillRect(W * 0.78, 0, 8, H)

      // Garis diagonal dekoratif
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'
      ctx.lineWidth = 5
      for (let i = 0; i < 8; i++) {
        ctx.beginPath()
        ctx.moveTo(-20, 60 + i * 60)
        ctx.lineTo(140, -40 + i * 60)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(450, 40 + i * 60)
        ctx.lineTo(620, 140 + i * 60)
        ctx.stroke()
      }

      // Lingkaran lapangan di belakang QR
      ctx.strokeStyle = `${theme.darkHex}20`
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(W / 2, 410, 192, 0, Math.PI * 2)
      ctx.stroke()

      ctx.setLineDash([12, 12])
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(W / 2, 410, 136, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Chevron bawah kiri & kanan
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.beginPath()
      ctx.moveTo(0, 490)
      ctx.lineTo(132, 580)
      ctx.lineTo(132, 640)
      ctx.lineTo(0, 550)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(600, 490)
      ctx.lineTo(468, 580)
      ctx.lineTo(468, 640)
      ctx.lineTo(600, 550)
      ctx.closePath()
      ctx.fill()

      // Badge 2026 kiri atas
      drawRoundRect(ctx, 24, 28, 88, 56, 12)
      ctx.fillStyle = '#F59E0B'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = '#FFFFFF'
      ctx.stroke()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 21px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('2026', 68, 57)

      // Teks KARTU ANGGOTA tengah atas
      ctx.fillStyle = theme.darkHex
      ctx.font = '900 24px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('KARTU ANGGOTA', W / 2, 58)

      // Bendera Merah Putih kanan atas
      ctx.save()
      drawRoundRect(ctx, 488, 28, 88, 56, 12)
      ctx.clip()
      ctx.fillStyle = '#DC2626'
      ctx.fillRect(488, 28, 88, 28)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(488, 56, 88, 28)
      ctx.restore()
      drawRoundRect(ctx, 488, 28, 88, 56, 12)
      ctx.lineWidth = 4
      ctx.strokeStyle = '#FFFFFF'
      ctx.stroke()

      // Load Logo, QR HD & Foto secara paralel
      const [logoImg, qrImg, fotoImg] = await Promise.all([
        loadImage(clubLogo),
        loadImage(qrUrl),
        loadImage(siswa.foto_url)
      ])

      // Kotak Logo Tim tengah (proporsional anti-gepeng)
      drawRoundRect(ctx, W / 2 - 48, 108, 96, 96, 22)
      ctx.fillStyle = logoImg ? '#FFFFFF' : '#F59E0B'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = '#FFFFFF'
      ctx.stroke()
      if (logoImg) {
        drawImageContain(ctx, logoImg, W / 2 - 40, 116, 80, 80)
      } else {
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '900 20px system-ui, sans-serif'
        ctx.fillText('LOGO', W / 2, 158)
      }

      // Pill nama klub
      drawRoundRect(ctx, 130, 220, 340, 38, 19)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#E5E7E9'
      ctx.stroke()
      ctx.fillStyle = theme.darkHex
      ctx.font = '900 18px system-ui, sans-serif'
      ctx.fillText(CLUB_NAME, W / 2, 240)

      // Kotak QR Code Besar
      drawRoundRect(ctx, W / 2 - 144, 276, 288, 288, 32)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.lineWidth = 8
      ctx.strokeStyle = theme.hex
      ctx.stroke()
      if (qrImg) {
        ctx.imageSmoothingEnabled = false // Agar QR tetap super tajam pixel-perfect
        ctx.drawImage(qrImg, W / 2 - 124, 296, 248, 248)
        ctx.imageSmoothingEnabled = true
      }

      // Pill kode QR
      drawRoundRect(ctx, W / 2 - 84, 580, 168, 36, 18)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#E5E7E9'
      ctx.stroke()
      ctx.fillStyle = theme.darkHex
      ctx.font = '900 20px monospace'
      ctx.fillText(qrData, W / 2, 599)

      // Panel bawah putih melengkung (tanpa garis border atas biar menyatu mulus)
      ctx.save()
      drawRoundRect(ctx, 0, 640, W, 280, 56)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.restore()

      // Avatar kiri bawah (proporsional cover anti-gepeng)
      ctx.save()
      ctx.beginPath()
      ctx.arc(82, 718, 46, 0, Math.PI * 2)
      ctx.closePath()
      ctx.fillStyle = theme.hex
      ctx.fill()
      ctx.clip()
      if (fotoImg) {
        drawImageCover(ctx, fotoImg, 36, 672, 92, 92)
      } else {
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '900 40px system-ui, sans-serif'
        ctx.fillText(String(siswa.nama || 'S').charAt(0).toUpperCase(), 82, 720)
      }
      ctx.restore()
      ctx.beginPath()
      ctx.arc(82, 718, 46, 0, Math.PI * 2)
      ctx.lineWidth = 4
      ctx.strokeStyle = theme.hex
      ctx.stroke()
      ctx.fillStyle = theme.darkHex
      ctx.font = '800 14px system-ui, sans-serif'
      ctx.fillText('FOTO', 82, 780)

      // Nama & posisi tengah bawah
      ctx.fillStyle = '#6D7588'
      ctx.font = '700 18px system-ui, sans-serif'
      ctx.fillText(depan.toUpperCase(), W / 2, 692)
      ctx.fillStyle = '#1F2937'
      ctx.font = '900 38px system-ui, sans-serif'
      ctx.fillText(belakang.toUpperCase().slice(0, 14), W / 2, 730)
      ctx.fillStyle = '#DC2626'
      ctx.font = '800 15px system-ui, sans-serif'
      ctx.fillText(getPosisiLabel(siswa.posisi), W / 2, 762)

      // Badge kategori kanan bawah dengan motif bola futsal
      ctx.save()
      ctx.beginPath()
      ctx.arc(518, 718, 44, 0, Math.PI * 2)
      ctx.closePath()
      ctx.fillStyle = theme.hex
      ctx.fill()
      ctx.clip()
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.lineWidth = 3
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
        const px = 518 + 20 * Math.cos(a)
        const py = 718 + 20 * Math.sin(a)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
      ctx.beginPath()
      ctx.arc(518, 718, 44, 0, Math.PI * 2)
      ctx.lineWidth = 4
      ctx.strokeStyle = '#FBBF24'
      ctx.stroke()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '900 22px system-ui, sans-serif'
      ctx.fillText(String(siswa.kategori || '-'), 518, 719)
      ctx.fillStyle = '#6D7588'
      ctx.font = '800 14px system-ui, sans-serif'
      ctx.fillText('KELAS', 518, 780)

      // 4 Kotak statistik bawah (bebas ungu, STATUS hijau)
      const stats = [
        { label: 'KODE', value: noId, color: '#E11D48' },
        { label: 'KELAS', value: String(siswa.kategori || '-'), color: '#2563EB' },
        { label: 'GENDER', value: siswa.jenis_kelamin === 'P' ? 'P' : 'L', color: '#F59E0B' },
        { label: 'STATUS', value: 'AKTIF', color: '#00AA5B' }
      ]
      const boxW = 132
      const gap = 10
      const startX = (W - (boxW * 4 + gap * 3)) / 2

      stats.forEach((st, i) => {
        const x = startX + i * (boxW + gap)
        ctx.fillStyle = '#6D7588'
        ctx.font = '800 13px system-ui, sans-serif'
        ctx.fillText(st.label, x + boxW / 2, 814)

        drawRoundRect(ctx, x, 826, boxW, 38, 6)
        ctx.fillStyle = st.color
        ctx.fill()
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '900 19px system-ui, sans-serif'
        ctx.fillText(st.value, x + boxW / 2, 846)
      })

      ctx.restore()

      // Download file PNG HD
      const link = document.createElement('a')
      const safeName = String(siswa.nama || 'SISWA')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
      link.download = `KARTU-${safeName}.png`
      link.href = canvas.toDataURL('image/png', 1.0)
      link.click()
    } catch (err) {
      console.error('Gagal download kartu:', err)
      alert('Gagal membuat gambar kartu. Coba lagi.')
    } finally {
      setDownloadingId(null)
    }
  }

  const kategoriList = useMemo(() => {
    const unik = Array.from(new Set(siswaList.map((s) => s.kategori).filter(Boolean)))
    return sortKategori(unik)
  }, [siswaList])

  const filteredSiswa = useMemo(() => {
    return siswaList.filter((item) => {
      const q = search.toLowerCase()
      const cocokCari =
        String(item.nama || '').toLowerCase().includes(q) ||
        String(item.kode_qr || '').toLowerCase().includes(q) ||
        String(item.kategori || '').toLowerCase().includes(q)
      const cocokKategori = filterKategori === 'Semua' || item.kategori === filterKategori
      return cocokCari && cocokKategori
    })
  }, [siswaList, search, filterKategori])

  const isFiltering = Boolean(search || filterKategori !== 'Semua')

  const handleReset = () => {
    setSearch('')
    setFilterKategori('Semua')
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-4">
      {/* CSS Khusus Cetak agar warna, background & corak SVG 100% SAMA dengan layar */}
      <style>{`
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          body {
            background: #FFFFFF !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          .kartu-print-grid {
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 16px !important;
          }
          .kartu-print-item {
            box-shadow: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Header (Disembunyikan saat print) */}
      <div className="print:hidden bg-white rounded-xl border border-[#E5E7E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <CreditCard size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base md:text-lg font-extrabold text-[#1F2937]">
                Cetak Kartu QR
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#00AA5B] text-white px-2.5 py-0.5 rounded-full">
                <QrCode size={10} /> Photocard
              </span>
            </div>
            <p className="text-xs text-[#6D7588] mt-0.5">
              {CLUB_NAME} • Bisa cetak semua atau download PNG HD per kartu.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadLogo}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3.5 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Upload size={14} />
            <span>{clubLogo ? 'Ganti Logo' : 'Upload Logo'}</span>
          </button>

          {clubLogo && (
            <button
              type="button"
              onClick={handleHapusLogo}
              className="inline-flex items-center justify-center bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold p-2.5 rounded-lg transition cursor-pointer"
              title="Hapus logo tim"
            >
              <Trash2 size={14} />
            </button>
          )}

          {isFiltering && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold px-3 py-2.5 rounded-lg transition cursor-pointer"
              title="Reset filter"
            >
              <RotateCcw size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={handlePrint}
            disabled={filteredSiswa.length === 0}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Printer size={15} />
            <span>Cetak ({filteredSiswa.length})</span>
          </button>
        </div>
      </div>

      {/* 3 Ringkasan Mini (Disembunyikan saat print) */}
      <div className="print:hidden grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Total Kartu
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#1F2937] leading-tight tabular-nums mt-0.5">
              {siswaList.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <Tag size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Kategori
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#1F2937] leading-tight tabular-nums mt-0.5">
              {kategoriList.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7E9] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
            <CheckSquare size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6D7588] leading-tight">
              Siap Cetak
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#00AA5B] leading-tight tabular-nums mt-0.5">
              {filteredSiswa.length}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Cari & Kategori (Disembunyikan saat print) */}
      <div className="print:hidden bg-white rounded-xl border border-[#E5E7E9] p-3.5 space-y-3">
        <div className="relative">
          <Search
            size={16}
            className="text-[#9FA6B2] absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            placeholder="Cari nama siswa atau kode QR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg pl-10 pr-4 py-2.5 text-xs font-medium text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
          />
        </div>

        {kategoriList.length > 0 && (
          <div className="flex items-center flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9FA6B2] mr-1">
              <Filter size={12} /> Filter:
            </span>
            {['Semua', ...kategoriList].map((kat) => {
              const aktif = filterKategori === kat
              return (
                <button
                  type="button"
                  key={kat}
                  onClick={() => setFilterKategori(kat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition cursor-pointer ${
                    aktif
                      ? 'bg-[#00AA5B] text-white border-[#00AA5B]'
                      : 'bg-white text-[#6D7588] border-[#E5E7E9] hover:border-[#00AA5B] hover:text-[#00AA5B]'
                  }`}
                >
                  {kat}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Grid Photocard Pemain */}
      {filteredSiswa.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E5E7E9] p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F0F3F7] text-[#9FA6B2] flex items-center justify-center mx-auto mb-2.5">
            <CreditCard size={24} />
          </div>
          <p className="text-sm font-bold text-[#1F2937]">Belum ada kartu siswa</p>
          <p className="text-xs text-[#6D7588] mt-0.5">
            Tambahkan siswa di menu Data Siswa atau ubah filter pencarian.
          </p>
        </div>
      ) : (
        <div className="kartu-print-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSiswa.map((siswa, idx) => {
            const theme = getCardTheme(siswa.kategori)
            const { depan, belakang } = splitNama(siswa.nama)
            const qrData = String(siswa.kode_qr || siswa.id || 'FUTSAL')
            const noId = qrData.replace('FTS-', '').slice(0, 4)
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=0&data=${encodeURIComponent(
              qrData
            )}`
            const cardKey = siswa.id || siswa.kode_qr

            return (
              <div key={cardKey || idx} className="flex flex-col items-center gap-2.5">
                {/* Kartu */}
                <div className="kartu-print-item relative w-full max-w-[300px] min-h-[445px] mx-auto rounded-3xl overflow-hidden shadow-lg border-2 border-[#E5E7E9] flex flex-col justify-between bg-white">
                  {/* Background Pita Vertikal + Corak SVG */}
                  <div className={`absolute inset-0 ${theme.bg} overflow-hidden`}>
                    {/* Pita tengah putih bersih — menempel penuh dari atas sampai bawah */}
                    <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[56%] bg-[#F1F5F9] border-x-4 border-white" />

                    {/* Corak SVG Garis Diagonal, Chevron, & Lingkaran Lapangan */}
                    <svg
                      viewBox="0 0 300 445"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      fill="none"
                    >
                      <g stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.22">
                        <line x1="-10" y1="30" x2="70" y2="-20" />
                        <line x1="-10" y1="60" x2="75" y2="10" />
                        <line x1="-10" y1="90" x2="75" y2="40" />
                        <line x1="-10" y1="120" x2="75" y2="70" />
                        <line x1="-10" y1="150" x2="75" y2="100" />
                        <line x1="-10" y1="180" x2="75" y2="130" />
                        <line x1="-10" y1="210" x2="75" y2="160" />
                        <line x1="-10" y1="240" x2="75" y2="190" />
                      </g>

                      <g stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.22">
                        <line x1="225" y1="20" x2="310" y2="70" />
                        <line x1="225" y1="50" x2="310" y2="100" />
                        <line x1="225" y1="80" x2="310" y2="130" />
                        <line x1="225" y1="110" x2="310" y2="160" />
                        <line x1="225" y1="140" x2="310" y2="190" />
                        <line x1="225" y1="170" x2="310" y2="220" />
                        <line x1="225" y1="200" x2="310" y2="250" />
                        <line x1="225" y1="230" x2="310" y2="280" />
                      </g>

                      <circle
                        cx="150"
                        cy="205"
                        r="96"
                        stroke={theme.darkHex}
                        strokeWidth="3"
                        strokeOpacity="0.12"
                      />
                      <circle
                        cx="150"
                        cy="205"
                        r="68"
                        stroke={theme.darkHex}
                        strokeWidth="2"
                        strokeDasharray="6 6"
                        strokeOpacity="0.18"
                      />

                      <path
                        d="M-10 245 L68 290 L68 320 L-10 275 Z"
                        fill="#FFFFFF"
                        fillOpacity="0.22"
                      />
                      <path
                        d="M310 245 L232 290 L232 320 L310 275 Z"
                        fill="#FFFFFF"
                        fillOpacity="0.22"
                      />

                      <g fill="#FFFFFF" fillOpacity="0.3">
                        <circle cx="20" cy="230" r="2.5" />
                        <circle cx="32" cy="230" r="2.5" />
                        <circle cx="44" cy="230" r="2.5" />
                        <circle cx="256" cy="230" r="2.5" />
                        <circle cx="268" cy="230" r="2.5" />
                        <circle cx="280" cy="230" r="2.5" />
                      </g>
                    </svg>
                  </div>

                  {/* Baris Atas: Tahun Musim 2026 (Kiri), KARTU ANGGOTA (Tengah Besar), & Bendera (Kanan) */}
                  <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-3.5">
                    <div className="w-11 h-7 bg-amber-500 border-2 border-white shadow-md rounded-md flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-black text-white leading-none tracking-wide">
                        2026
                      </span>
                    </div>

                    <p
                      className={`flex-1 text-center text-xs font-black tracking-[0.14em] uppercase leading-tight ${theme.text}`}
                    >
                      KARTU ANGGOTA
                    </p>

                    <div className="w-11 h-7 rounded-md overflow-hidden border-2 border-white shadow-md flex flex-col shrink-0">
                      <div className="flex-1 bg-red-600" />
                      <div className="flex-1 bg-white" />
                    </div>
                  </div>

                  {/* Area Tengah: Logo Tim + Nama Klub + QR Code Besar */}
                  <div className="relative z-10 flex-1 flex flex-col items-center justify-center pt-1 pb-2.5 px-3">
                    <div className="mb-1.5">
                      {clubLogo ? (
                        <div className="w-12 h-12 rounded-xl bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center p-1 mx-auto">
                          <img
                            src={clubLogo}
                            alt="Logo Tim"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-amber-500 border-2 border-white shadow-md flex items-center justify-center text-white mx-auto">
                          <Trophy size={20} />
                        </div>
                      )}
                    </div>

                    <p className="mb-2 bg-white px-3 py-1 rounded-full border border-[#E5E7E9] shadow-sm text-[9px] font-black tracking-wider uppercase text-center leading-none">
                      <span className={theme.text}>{CLUB_NAME}</span>
                    </p>

                    <div
                      className={`w-36 h-36 rounded-2xl bg-white border-4 ${theme.border} shadow-xl p-2 flex items-center justify-center`}
                    >
                      <img
                        src={qrUrl}
                        alt={`QR ${siswa.nama}`}
                        className="w-full h-full object-contain"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                    <span
                      className={`mt-2 bg-white ${theme.text} text-[10px] font-mono font-black px-3.5 py-0.5 rounded-full border border-[#E5E7E9] shadow-sm tracking-wider`}
                    >
                      {qrData}
                    </span>
                  </div>

                  {/* Panel Bawah Putih Melengkung (Menyatu mulus dengan pita putih tengah) */}
                  <div className="relative z-20 -mt-2 bg-white pt-4 pb-3.5 px-3 rounded-t-[28px] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
                    <div className="flex items-center justify-between gap-2">
                      {/* Kiri: Foto Pemain / Avatar */}
                      <div className="w-14 flex flex-col items-center shrink-0">
                        <div
                          className={`w-12 h-12 rounded-full border-2 ${theme.border} overflow-hidden ${theme.bg} text-white flex items-center justify-center font-black text-lg uppercase shadow-sm`}
                        >
                          {siswa.foto_url ? (
                            <img
                              src={siswa.foto_url}
                              alt={siswa.nama}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            String(siswa.nama || 'S').charAt(0)
                          )}
                        </div>
                        <span
                          className={`text-[7px] font-extrabold ${theme.text} mt-0.5 uppercase tracking-wide`}
                        >
                          FOTO
                        </span>
                      </div>

                      {/* Tengah: Nama & Posisi */}
                      <div className="flex-1 text-center min-w-0">
                        <p className="text-[9px] font-bold text-[#6D7588] uppercase tracking-widest truncate">
                          {depan}
                        </p>
                        <h3 className="text-xl font-black text-[#1F2937] uppercase leading-none tracking-tight truncate">
                          {belakang}
                        </h3>
                        <p className="text-[8px] font-extrabold text-red-600 uppercase tracking-wide mt-1 truncate">
                          {getPosisiLabel(siswa.posisi)}
                        </p>
                      </div>

                      {/* Kanan: Badge Kategori dengan Motif Bola Futsal di Dalam Bulatan */}
                      <div className="w-14 flex flex-col items-center shrink-0">
                        <div
                          className={`relative w-11 h-11 rounded-full ${theme.bg} border-2 border-amber-400 text-white flex items-center justify-center shadow-sm overflow-hidden`}
                        >
                          <svg
                            viewBox="0 0 44 44"
                            className="absolute inset-0 w-full h-full pointer-events-none"
                            fill="none"
                          >
                            <polygon
                              points="22,12 31.5,18.9 27.9,30 16.1,30 12.5,18.9"
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                              strokeOpacity="0.35"
                              fill="#FFFFFF"
                              fillOpacity="0.14"
                            />
                            <line x1="22" y1="0" x2="22" y2="12" stroke="#FFFFFF" strokeWidth="1.4" strokeOpacity="0.35" />
                            <line x1="44" y1="14" x2="31.5" y2="18.9" stroke="#FFFFFF" strokeWidth="1.4" strokeOpacity="0.35" />
                            <line x1="36" y1="42" x2="27.9" y2="30" stroke="#FFFFFF" strokeWidth="1.4" strokeOpacity="0.35" />
                            <line x1="8" y1="42" x2="16.1" y2="30" stroke="#FFFFFF" strokeWidth="1.4" strokeOpacity="0.35" />
                            <line x1="0" y1="14" x2="12.5" y2="18.9" stroke="#FFFFFF" strokeWidth="1.4" strokeOpacity="0.35" />
                          </svg>
                          <span className="relative z-10 text-[11px] font-black drop-shadow-sm">
                            {siswa.kategori || '-'}
                          </span>
                        </div>
                        <span className="text-[7px] font-extrabold text-[#6D7588] mt-0.5 uppercase">
                          KELAS
                        </span>
                      </div>
                    </div>

                    {/* Baris 4 Kotak Statistik Warna Solid (Tanpa Ungu, STATUS Hijau) */}
                    <div className="grid grid-cols-4 gap-1 mt-3 text-center">
                      <div className="flex flex-col">
                        <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">
                          KODE
                        </span>
                        <div className="bg-rose-600 text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5 truncate px-0.5">
                          {noId}
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">
                          KELAS
                        </span>
                        <div className="bg-blue-600 text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5 truncate px-0.5">
                          {siswa.kategori || '-'}
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">
                          GENDER
                        </span>
                        <div className="bg-amber-500 text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5">
                          {siswa.jenis_kelamin === 'P' ? 'P' : 'L'}
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">
                          STATUS
                        </span>
                        <div className="bg-[#00AA5B] text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5">
                          AKTIF
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tombol Download PNG HD per Kartu (disembunyikan saat print) */}
                <button
                  type="button"
                  onClick={() => handleDownloadCard(siswa)}
                  disabled={downloadingId === cardKey}
                  className={`print:hidden w-full max-w-[300px] inline-flex items-center justify-center gap-1.5 ${theme.bg} hover:opacity-90 disabled:opacity-60 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition cursor-pointer shadow-sm`}
                >
                  <Download size={14} />
                  <span>
                    {downloadingId === cardKey ? 'Menyiapkan HD...' : 'Download Kartu (HD)'}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}