import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { Settings, Upload, Save, Trophy, Image as ImageIcon, CheckCircle2 } from 'lucide-react'

export default function PengaturanTab() {
  const [namaAkademi, setNamaAkademi] = useState('Football Academy Barudak FC')
  const [subtitle, setSubtitle] = useState('Sistem Absensi Digital QR Code')
  const [logoUrl, setLogoUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => {
    let isMounted = true
    async function load() {
      const { data } = await supabase
        .from('pengaturan')
        .select('*')
        .eq('id', 1)
        .single()
      if (!isMounted || !data) return
      setNamaAkademi(data.nama_akademi || 'Football Academy Barudak FC')
      setSubtitle(data.subtitle || 'Sistem Absensi Digital QR Code')
      setLogoUrl(data.logo_url || '')
    }
    load()
    return () => { isMounted = false }
  }, [])

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validasi ukuran maks 2MB
    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran logo maksimal 2MB.')
      return
    }

    setUploading(true)
    const ext = file.name.split('.').pop()
    const fileName = `logo-akademi-${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('assets')
      .upload(fileName, file, { upsert: true })

    if (uploadError) {
      setUploading(false)
      alert('Gagal upload logo: ' + uploadError.message)
      return
    }

    const { data: publicData } = supabase.storage
      .from('assets')
      .getPublicUrl(fileName)

    setLogoUrl(publicData.publicUrl)
    setUploading(false)
  }

  const handleSimpan = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSavedMsg('')

    const { error } = await supabase
      .from('pengaturan')
      .upsert({
        id: 1,
        nama_akademi: namaAkademi.trim() || 'Football Academy Barudak FC',
        subtitle: subtitle.trim() || 'Sistem Absensi Digital QR Code',
        logo_url: logoUrl || null,
        updated_at: new Date().toISOString()
      })

    setSaving(false)

    if (error) {
      alert('Gagal menyimpan pengaturan: ' + error.message)
      return
    }

    setSavedMsg('Pengaturan & logo berhasil disimpan!')
    setTimeout(() => setSavedMsg(''), 3000)
  }

  return (
    <div className="space-y-4">
      {/* Header Seragam */}
      <div className="bg-white rounded-xl border border-[#E5E7E9] p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
          <Settings size={22} />
        </div>
        <div>
          <h2 className="text-base md:text-lg font-extrabold text-[#212121]">
            Pengaturan Akademi
          </h2>
          <p className="text-xs text-[#6D7588] mt-0.5">
            Upload logo dan atur identitas Football Academy Barudak FC.
          </p>
        </div>
      </div>

      <form onSubmit={handleSimpan} className="bg-white rounded-xl border border-[#E5E7E9] p-5 space-y-5">
        {savedMsg && (
          <div className="flex items-center gap-2 bg-[#E6F7EF] border border-[#00AA5B]/30 text-[#008748] text-xs font-bold px-4 py-3 rounded-xl">
            <CheckCircle2 size={16} />
            <span>{savedMsg}</span>
          </div>
        )}

        {/* Preview & Upload Logo */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-[#F0F3F7]">
          <div className="w-20 h-20 rounded-2xl border border-[#E5E7E9] bg-[#F8FAFC] flex items-center justify-center overflow-hidden shrink-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Logo Akademi"
                className="w-full h-full object-contain p-1.5"
              />
            ) : (
              <div className="w-full h-full bg-[#00AA5B] text-white flex items-center justify-center">
                <Trophy size={32} />
              </div>
            )}
          </div>

          <div className="space-y-2 flex-1">
            <div>
              <p className="text-sm font-extrabold text-[#212121]">Logo Akademi</p>
              <p className="text-[11px] text-[#6D7588]">
                Format PNG/JPG/WebP, disarankan persegi (1:1), maksimal 2MB.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 bg-[#212121] hover:bg-black text-white text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer">
                <Upload size={14} />
                <span>{uploading ? 'Mengupload...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadLogo}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl('')}
                  className="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-lg transition cursor-pointer"
                >
                  Hapus Logo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Nama & Subtitle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Nama Akademi
            </label>
            <input
              type="text"
              value={namaAkademi}
              onChange={(e) => setNamaAkademi(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6D7588] mb-1">
              Subtitle / Keterangan
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E5E7E9] rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#212121] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
            />
          </div>
        </div>

        {/* Preview Header */}
        <div className="bg-[#F8FAFC] border border-[#E5E7E9] rounded-xl p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9FA6B2] mb-2 flex items-center gap-1">
            <ImageIcon size={11} /> Pratinjau Tampilan Header
          </p>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center overflow-hidden shrink-0">
              {logoUrl ? (
                <img src={logoUrl} alt="Preview" className="w-full h-full object-contain bg-white p-0.5" />
              ) : (
                <Trophy size={18} />
              )}
            </div>
            <div className="leading-tight">
              <p className="font-bold text-[#1F2937] text-sm">{namaAkademi || 'Football Academy Barudak FC'}</p>
              <p className="text-[10px] text-[#6D7588]">{subtitle || 'Sistem Absensi Digital QR Code'}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Save size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}