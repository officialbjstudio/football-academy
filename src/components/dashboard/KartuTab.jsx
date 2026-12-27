import { useState, useMemo, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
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
  Download,
  Shield,
  Flame,
  Compass,
  Hand,
  User,
  RotateCw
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
  if (p.includes('kiper') || p.includes('penjaga') || p.includes('gk')) return 'GOALKEEPER / KIPER'
  if (p.includes('belakang') || p.includes('bek') || p.includes('def') || p.includes('cb')) return 'DEFENDER / PEMAIN BELAKANG'
  if (p.includes('gelandang') || p.includes('tengah') || p.includes('mid') || p.includes('cm')) return 'MIDFIELDER / GELANDANG'
  if (p.includes('penyerang') || p.includes('striker') || p.includes('depan') || p.includes('cf') || p.includes('st') || p.includes('forw')) return 'FORWARD / PENYERANG'
  return 'PEMAIN SEPAK BOLA'
}

const getPosisiMeta = (posisi = '') => {
  const p = String(posisi || '').toLowerCase()
  if (p.includes('kiper') || p.includes('penjaga') || p.includes('gk')) {
    return { code: 'GK', type: 'gk' }
  }
  if (p.includes('belakang') || p.includes('bek') || p.includes('def') || p.includes('cb') || p.includes('lb') || p.includes('rb')) {
    return { code: 'CB', type: 'df' }
  }
  if (p.includes('gelandang') || p.includes('tengah') || p.includes('mid') || p.includes('cm') || p.includes('cdm') || p.includes('cam')) {
    return { code: 'CM', type: 'mf' }
  }
  if (p.includes('penyerang') || p.includes('striker') || p.includes('depan') || p.includes('cf') || p.includes('st') || p.includes('forw') || p.includes('sayap') || p.includes('lw') || p.includes('rw')) {
    return { code: 'CF', type: 'fw' }
  }
  return { code: 'FC', type: 'default' }
}

const renderPosisiIcon = (type) => {
  switch (type) {
    case 'gk':
      return <Hand size={16} className="relative z-10" />
    case 'df':
      return <Shield size={16} className="relative z-10" />
    case 'mf':
      return <Compass size={16} className="relative z-10" />
    case 'fw':
      return <Flame size={16} className="relative z-10" />
    default:
      return <User size={16} className="relative z-10" />
  }
}

const splitNama = (namaLengkap = '') => {
  const parts = String(namaLengkap || '').trim().split(' ').filter(Boolean)
  if (parts.length <= 1) return { depan: '', belakang: parts[0] || '-' }
  return {
    depan: parts.slice(0, -1).join(' '),
    belakang: parts[parts.length - 1]
  }
}

// Semua kartu seragam warna hijau
const GREEN_THEME = {
  bg: 'bg-[#00AA5B]',
  border: 'border-[#00AA5B]',
  text: 'text-[#008748]',
  hex: '#00AA5B',
  darkHex: '#008748'
}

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

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })

// Helper download aman untuk Browser & APK Android (WebView)
const saveCanvasImage = async (canvas, fileName) => {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1.0))
  if (!blob) throw new Error('Gagal membuat file gambar.')

  // Deteksi apakah dibuka di HP / Android WebView yang mendukung Web Share Files
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
  const file = new File([blob], fileName, { type: 'image/png' })

  if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: fileName
      })
      return
    } catch (err) {
      // Jika user membatalkan share dialog, jangan tampilkan error
      if (err?.name === 'AbortError') return
    }
  }

  // Fallback standar pakai Blob URL + append ke body
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()

  setTimeout(() => {
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, 1000)
}

export default function KartuTab({ siswaList = [] }) {
  const [search, setSearch] = useState('')
  const [filterKategori, setFilterKategori] = useState('Semua')
  const [downloadingId, setDownloadingId] = useState(null)
  const [flippedMap, setFlippedMap] = useState({})
  const [brand, setBrand] = useState({
    nama_akademi: 'FOOTBALL ACADEMY BARUDAK FC',
    logo_url: ''
  })

  useEffect(() => {
    let isMounted = true
    async function loadBrand() {
      const { data } = await supabase
        .from('pengaturan')
        .select('nama_akademi, logo_url')
        .eq('id', 1)
        .single()
      if (!isMounted || !data) return
      setBrand({
        nama_akademi: (data.nama_akademi || 'Football Academy Barudak FC').toUpperCase(),
        logo_url: data.logo_url || ''
      })
    }
    loadBrand()
    return () => {
      isMounted = false
    }
  }, [])

  const toggleFlip = (cardKey) => {
    setFlippedMap((prev) => ({
      ...prev,
      [cardKey]: !prev[cardKey]
    }))
  }

  const handleDownloadCard = async (siswa) => {
    const cardKey = siswa.id || siswa.kode_qr
    const isBack = Boolean(flippedMap[cardKey])
    setDownloadingId(cardKey)

    try {
      const W = 600
      const H = 890
      const SCALE = 2

      const canvas = document.createElement('canvas')
      canvas.width = W * SCALE
      canvas.height = H * SCALE
      const ctx = canvas.getContext('2d')
      ctx.scale(SCALE, SCALE)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      const theme = GREEN_THEME

      drawRoundRect(ctx, 0, 0, W, H, 48)
      ctx.save()
      ctx.clip()

      // Download SISI BELAKANG
      if (isBack) {
        ctx.fillStyle = theme.hex
        ctx.fillRect(0, 0, W, H)

        ctx.strokeStyle = 'rgba(255,255,255,0.12)'
        ctx.lineWidth = 6
        for (let i = -2; i < 16; i++) {
          ctx.beginPath()
          ctx.moveTo(-40, i * 70)
          ctx.lineTo(W + 40, i * 70 - 160)
          ctx.stroke()
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.22)'
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, 220, 0, Math.PI * 2)
        ctx.stroke()

        ctx.setLineDash([14, 14])
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, 250, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])

        ctx.fillStyle = '#FFFFFF'
        ctx.font = '900 28px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('KARTU ANGGOTA', W / 2, H / 2 - 220)

        const logoImg = await loadImage(brand.logo_url)
        drawRoundRect(ctx, W / 2 - 165, H / 2 - 165, 330, 330, 56)
        ctx.fillStyle = '#FFFFFF'
        ctx.fill()
        ctx.lineWidth = 8
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'
        ctx.stroke()

        if (logoImg) {
          drawImageContain(ctx, logoImg, W / 2 - 135, H / 2 - 135, 270, 270)
        } else {
          ctx.fillStyle = theme.hex
          ctx.font = '900 54px system-ui, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('BFC', W / 2, H / 2)
        }

        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.font = '800 22px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('FOOTBALL ACADEMY', W / 2, H / 2 + 215)

        ctx.fillStyle = '#FFFFFF'
        ctx.font = '900 44px system-ui, sans-serif'
        ctx.fillText('BARUDAK FC', W / 2, H / 2 + 260)

        ctx.restore()

        const safeName = String(siswa.nama || 'SISWA')
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '-')
        await saveCanvasImage(canvas, `KARTU-BELAKANG-${safeName}.png`)
        return
      }

      // Download SISI DEPAN
      const posMeta = getPosisiMeta(siswa.posisi)
      const { depan, belakang } = splitNama(siswa.nama)
      const qrData = String(siswa.kode_qr || siswa.id || 'BARUDAK')
      const noId = qrData.replace(/^(BRK-|FTS-)/i, '').slice(0, 4)
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=0&data=${encodeURIComponent(
        qrData
      )}`

      ctx.fillStyle = theme.hex
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#F1F5F9'
      ctx.fillRect(W * 0.22, 0, W * 0.56, H)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(W * 0.22 - 8, 0, 8, H)
      ctx.fillRect(W * 0.78, 0, 8, H)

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

      ctx.fillStyle = theme.darkHex
      ctx.font = '900 24px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('KARTU ANGGOTA', W / 2, 58)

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

      const [logoImg, qrImg, fotoImg] = await Promise.all([
        loadImage(brand.logo_url),
        loadImage(qrUrl),
        loadImage(siswa.foto_url)
      ])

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

      drawRoundRect(ctx, 110, 220, 380, 38, 19)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#E5E7E9'
      ctx.stroke()
      ctx.fillStyle = theme.darkHex
      ctx.font = '900 15px system-ui, sans-serif'
      ctx.fillText(brand.nama_akademi.slice(0, 32), W / 2, 240)

      drawRoundRect(ctx, W / 2 - 144, 276, 288, 288, 32)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.lineWidth = 8
      ctx.strokeStyle = theme.hex
      ctx.stroke()
      if (qrImg) {
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(qrImg, W / 2 - 124, 296, 248, 248)
        ctx.imageSmoothingEnabled = true
      }

      drawRoundRect(ctx, W / 2 - 84, 580, 168, 36, 18)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#E5E7E9'
      ctx.stroke()
      ctx.fillStyle = theme.darkHex
      ctx.font = '900 20px monospace'
      ctx.fillText(qrData, W / 2, 599)

      ctx.save()
      drawRoundRect(ctx, 0, 640, W, 280, 56)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.restore()

      // Lingkaran Kiri: Foto Siswa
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

      // Tengah: Nama (Ukuran Depan & Belakang SAMA BESAR) & Posisi
      ctx.fillStyle = '#1F2937'
      ctx.font = '900 24px system-ui, sans-serif'
      if (depan) {
        ctx.fillText(depan.toUpperCase().slice(0, 18), W / 2, 696)
        ctx.fillText(belakang.toUpperCase().slice(0, 18), W / 2, 726)
      } else {
        ctx.fillText(belakang.toUpperCase().slice(0, 18), W / 2, 712)
      }
      ctx.fillStyle = '#DC2626'
      ctx.font = '800 14px system-ui, sans-serif'
      ctx.fillText(getPosisiLabel(siswa.posisi), W / 2, 762)

      // Lingkaran Kanan: Kode Posisi
      ctx.save()
      ctx.beginPath()
      ctx.arc(518, 718, 44, 0, Math.PI * 2)
      ctx.closePath()
      ctx.fillStyle = theme.hex
      ctx.fill()
      ctx.clip()
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'
      ctx.fillStyle = 'rgba(255,255,255,0.12)'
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
      ctx.font = '900 28px system-ui, sans-serif'
      ctx.fillText(posMeta.code, 518, 720)
      ctx.fillStyle = '#6D7588'
      ctx.font = '800 14px system-ui, sans-serif'
      ctx.fillText('POSISI', 518, 780)

      // 3 Kotak Statistik Bawah (tanpa KELAS)
      const stats = [
        { label: 'KODE', value: noId, color: '#E11D48' },
        { label: 'GENDER', value: siswa.jenis_kelamin === 'P' ? 'P' : 'L', color: '#F59E0B' },
        { label: 'STATUS', value: 'AKTIF', color: '#00AA5B' }
      ]
      const boxW = 176
      const gap = 14
      const startX = (W - (boxW * 3 + gap * 2)) / 2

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

      const safeName = String(siswa.nama || 'SISWA')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
      await saveCanvasImage(canvas, `KARTU-${safeName}.png`)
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
        String(item.kode_qr || '').toLowerCase().includes(q)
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

  const theme = GREEN_THEME

  return (
    <div className="space-y-4">
      <style>{`
        .kartu-perspective {
          perspective: 1200px;
        }
        .kartu-flip-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
          transform-style: preserve-3d;
        }
        .kartu-flip-inner.is-flipped {
          transform: rotateY(180deg);
        }
        .kartu-face {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .kartu-face-back {
          transform: rotateY(180deg);
        }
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

      {/* Header */}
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
              Klik kartu untuk membalik dan melihat logo belakang.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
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

      {/* 3 Ringkasan Mini */}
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

      {/* Filter Cari & Kategori */}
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
            const { depan, belakang } = splitNama(siswa.nama)
            const posMeta = getPosisiMeta(siswa.posisi)
            const qrData = String(siswa.kode_qr || siswa.id || 'BARUDAK')
            const noId = qrData.replace(/^(BRK-|FTS-)/i, '').slice(0, 4)
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=0&data=${encodeURIComponent(
              qrData
            )}`
            const cardKey = siswa.id || siswa.kode_qr
            const isFlipped = Boolean(flippedMap[cardKey])

            return (
              <div key={cardKey || idx} className="flex flex-col items-center gap-2.5">
                {/* Container Flip 3D (Klik untuk balik kartu) */}
                <div
                  onClick={() => toggleFlip(cardKey)}
                  title="Klik untuk balik kartu"
                  className="kartu-perspective kartu-print-item w-full max-w-[300px] h-[445px] mx-auto cursor-pointer select-none"
                >
                  <div className={`kartu-flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* === SISI DEPAN === */}
                    <div className="kartu-face absolute inset-0 rounded-3xl overflow-hidden shadow-lg border-2 border-[#E5E7E9] flex flex-col justify-between bg-white">
                      <div className={`absolute inset-0 ${theme.bg} overflow-hidden`}>
                        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[56%] bg-[#F1F5F9] border-x-4 border-white" />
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
                          <circle cx="150" cy="205" r="96" stroke={theme.darkHex} strokeWidth="3" strokeOpacity="0.12" />
                          <circle cx="150" cy="205" r="68" stroke={theme.darkHex} strokeWidth="2" strokeDasharray="6 6" strokeOpacity="0.18" />
                          <path d="M-10 245 L68 290 L68 320 L-10 275 Z" fill="#FFFFFF" fillOpacity="0.22" />
                          <path d="M310 245 L232 290 L232 320 L310 275 Z" fill="#FFFFFF" fillOpacity="0.22" />
                        </svg>
                      </div>

                      {/* Baris Atas */}
                      <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-3.5">
                        <div className="w-11 h-7 bg-amber-500 border-2 border-white shadow-md rounded-md flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-black text-white leading-none tracking-wide">2026</span>
                        </div>
                        <p className={`flex-1 text-center text-xs font-black tracking-[0.14em] uppercase leading-tight ${theme.text}`}>
                          KARTU ANGGOTA
                        </p>
                        <div className="w-11 h-7 rounded-md overflow-hidden border-2 border-white shadow-md flex flex-col shrink-0">
                          <div className="flex-1 bg-red-600" />
                          <div className="flex-1 bg-white" />
                        </div>
                      </div>

                      {/* Area Tengah */}
                      <div className="relative z-10 flex-1 flex flex-col items-center justify-center pt-1 pb-2.5 px-3">
                        <div className="mb-1.5">
                          {brand.logo_url ? (
                            <div className="w-12 h-12 rounded-xl bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center p-1 mx-auto">
                              <img src={brand.logo_url} alt="Logo Tim" className="w-full h-full object-contain" />
                            </div>
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-amber-500 border-2 border-white shadow-md flex items-center justify-center text-white mx-auto">
                              <Trophy size={20} />
                            </div>
                          )}
                        </div>

                        <p className="mb-2 bg-white px-3 py-1 rounded-full border border-[#E5E7E9] shadow-sm text-[8.5px] font-black tracking-wider uppercase text-center leading-none max-w-[92%] truncate">
                          <span className={theme.text}>{brand.nama_akademi}</span>
                        </p>

                        <div className={`w-36 h-36 rounded-2xl bg-white border-4 ${theme.border} shadow-xl p-2 flex items-center justify-center`}>
                          <img src={qrUrl} alt={`QR ${siswa.nama}`} className="w-full h-full object-contain" loading="lazy" />
                        </div>
                        <span className={`mt-2 bg-white ${theme.text} text-[10px] font-mono font-black px-3.5 py-0.5 rounded-full border border-[#E5E7E9] shadow-sm tracking-wider`}>
                          {qrData}
                        </span>
                      </div>

                      {/* Panel Bawah */}
                      <div className="relative z-20 -mt-2 bg-white pt-4 pb-3.5 px-3 rounded-t-[28px] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
                        <div className="flex items-center justify-between gap-2">
                          {/* Kiri: Foto Siswa */}
                          <div className="w-14 flex flex-col items-center shrink-0">
                            <div className={`w-12 h-12 rounded-full border-2 ${theme.border} overflow-hidden ${theme.bg} text-white flex items-center justify-center font-black text-lg uppercase shadow-sm`}>
                              {siswa.foto_url ? (
                                <img src={siswa.foto_url} alt={siswa.nama} className="w-full h-full object-cover" />
                              ) : (
                                String(siswa.nama || 'S').charAt(0)
                              )}
                            </div>
                            <span className={`text-[7px] font-extrabold ${theme.text} mt-0.5 uppercase tracking-wide`}>FOTO</span>
                          </div>

                          {/* Tengah: Nama (Ukuran Depan & Belakang Sama Besar) & Posisi */}
                          <div className="flex-1 text-center min-w-0">
                            {depan && (
                              <p className="text-[13px] font-black text-[#1F2937] uppercase leading-tight tracking-tight truncate">
                                {depan}
                              </p>
                            )}
                            <h3 className="text-[13px] font-black text-[#1F2937] uppercase leading-tight tracking-tight truncate">
                              {belakang}
                            </h3>
                            <p className="text-[8px] font-extrabold text-red-600 uppercase tracking-wide mt-1 truncate">
                              {getPosisiLabel(siswa.posisi)}
                            </p>
                          </div>

                          {/* Kanan: Ikon & Kode Posisi */}
                          <div className="w-14 flex flex-col items-center shrink-0">
                            <div className={`relative w-12 h-12 rounded-full ${theme.bg} border-2 border-amber-400 text-white flex flex-col items-center justify-center shadow-sm overflow-hidden gap-0.5`}>
                              {renderPosisiIcon(posMeta.type)}
                              <span className="relative z-10 text-[9px] font-black leading-none tracking-wide">
                                {posMeta.code}
                              </span>
                            </div>
                            <span className="text-[7px] font-extrabold text-[#6D7588] mt-0.5 uppercase">POSISI</span>
                          </div>
                        </div>

                        {/* 3 Kotak Bawah */}
                        <div className="grid grid-cols-3 gap-1.5 mt-3 text-center">
                          <div className="flex flex-col">
                            <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">KODE</span>
                            <div className="bg-rose-600 text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5 truncate px-0.5">{noId}</div>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">GENDER</span>
                            <div className="bg-amber-500 text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5">{siswa.jenis_kelamin === 'P' ? 'P' : 'L'}</div>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[6.5px] font-extrabold text-[#6D7588] uppercase leading-tight">STATUS</span>
                            <div className="bg-[#00AA5B] text-white text-[10px] font-black py-0.5 rounded-sm mt-0.5">AKTIF</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* === SISI BELAKANG === */}
                    <div
                      className={`kartu-face kartu-face-back absolute inset-0 rounded-3xl overflow-hidden shadow-lg border-2 border-[#E5E7E9] ${theme.bg} flex flex-col items-center justify-center p-6`}
                    >
                      <svg
                        viewBox="0 0 300 445"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                        fill="none"
                      >
                        <g stroke="#FFFFFF" strokeWidth="3" strokeOpacity="0.12">
                          <line x1="-20" y1="60" x2="320" y2="-40" />
                          <line x1="-20" y1="120" x2="320" y2="20" />
                          <line x1="-20" y1="180" x2="320" y2="80" />
                          <line x1="-20" y1="240" x2="320" y2="140" />
                          <line x1="-20" y1="300" x2="320" y2="200" />
                          <line x1="-20" y1="360" x2="320" y2="260" />
                          <line x1="-20" y1="420" x2="320" y2="320" />
                          <line x1="-20" y1="480" x2="320" y2="380" />
                        </g>
                        <circle cx="150" cy="222" r="110" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.22" />
                        <circle cx="150" cy="222" r="126" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 7" strokeOpacity="0.22" />
                      </svg>

                      <p className="relative z-10 mb-5 text-white text-sm font-black tracking-[0.22em] uppercase drop-shadow-sm">
                        KARTU ANGGOTA
                      </p>

                      <div className="relative z-10 w-44 h-44 rounded-3xl bg-white shadow-2xl border-4 border-white/60 flex items-center justify-center p-4">
                        {brand.logo_url ? (
                          <img
                            src={brand.logo_url}
                            alt={brand.nama_akademi}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-[#00AA5B]">
                            <Trophy size={64} />
                            <span className="text-lg font-black tracking-wider mt-1">BFC</span>
                          </div>
                        )}
                      </div>

                      <div className="relative z-10 mt-6 text-center drop-shadow-sm">
                        <p className="text-white/90 text-[11px] font-extrabold tracking-[0.2em] uppercase leading-tight">
                          FOOTBALL ACADEMY
                        </p>
                        <p className="text-white text-2xl font-black tracking-wider uppercase leading-tight mt-0.5">
                          BARUDAK FC
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tombol Aksi */}
                <div className="print:hidden w-full max-w-[300px] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFlip(cardKey)}
                    className="inline-flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 px-3 rounded-xl transition cursor-pointer shrink-0"
                    title="Balik Kartu"
                  >
                    <RotateCw size={14} />
                    <span>{isFlipped ? 'Depan' : 'Belakang'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadCard(siswa)}
                    disabled={downloadingId === cardKey}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 ${theme.bg} hover:opacity-90 disabled:opacity-60 text-white text-xs font-bold py-2.5 px-3 rounded-xl transition cursor-pointer shadow-sm`}
                  >
                    <Download size={14} />
                    <span>
                      {downloadingId === cardKey
                        ? 'Menyiapkan...'
                        : isFlipped
                        ? 'Download Belakang'
                        : 'Download Depan'}
                    </span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}