import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import {
  Trophy,
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Tag,
  Shield,
  CheckCircle2,
  QrCode,
  Send,
  Camera,
  X,
} from "lucide-react";

const DEFAULT_POSISI = [
  "Kiper",
  "Pemain Belakang",
  "Gelandang",
  "Penyerang",
  "Belum Ditentukan",
];
const DEFAULT_KATEGORI = ["U-10", "U-12", "U-15", "Senior"];

const sortKategori = (list) => {
  return [...list].sort((a, b) => {
    const getOrder = (nama) => {
      const match = nama.match(/^U-(\d+)$/i);
      if (match) return parseInt(match[1], 10);
      if (nama.toLowerCase() === "senior") return 999;
      return 1000;
    };
    const orderA = getOrder(a);
    const orderB = getOrder(b);
    if (orderA !== orderB) return orderA - orderB;
    return a.localeCompare(b);
  });
};

export default function DaftarPage() {
  const navigate = useNavigate();
  const [kategoriList, setKategoriList] = useState(DEFAULT_KATEGORI);
  const [posisiList, setPosisiList] = useState(DEFAULT_POSISI);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedData, setSubmittedData] = useState(null);
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState("");
  const [brand, setBrand] = useState({
    nama_akademi: "Football Academy Barudak FC",
    subtitle: "Formulir Pendaftaran Pemain Baru",
    logo_url: "",
  });

  const [form, setForm] = useState({
    nama: "",
    kategori: "U-10",
    jenis_kelamin: "L",
    tanggal_lahir: "",
    posisi: "Belum Ditentukan",
    nama_ortu: "",
    no_hp_ortu: "",
    alamat: "",
  });

  // Ambil daftar kategori, posisi & pengaturan brand dari Supabase
  useEffect(() => {
    let isMounted = true;

    async function loadMasterData() {
      const [katRes, posRes, brandRes] = await Promise.all([
        supabase.from("kategori").select("nama"),
        supabase.from("posisi").select("nama").order("id", { ascending: true }),
        supabase
          .from("pengaturan")
          .select("nama_akademi, subtitle, logo_url")
          .eq("id", 1)
          .single(),
      ]);

      if (!isMounted) return;

      if (!katRes.error && katRes.data && katRes.data.length > 0) {
        const list = sortKategori(katRes.data.map((k) => k.nama));
        setKategoriList(list);
        setForm((prev) => ({ ...prev, kategori: list[0] }));
      }

      if (!posRes.error && posRes.data && posRes.data.length > 0) {
        const list = posRes.data.map((p) => p.nama);
        setPosisiList(list);
        setForm((prev) => ({ ...prev, posisi: list[0] }));
      }

      if (!brandRes.error && brandRes.data) {
        setBrand({
          nama_akademi: brandRes.data.nama_akademi || "Football Academy Barudak FC",
          subtitle: brandRes.data.subtitle || "Formulir Pendaftaran Pemain Baru",
          logo_url: brandRes.data.logo_url || "",
        });
      }
    }

    loadMasterData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Auto-redirect ke landing page setelah card sukses tampil
  useEffect(() => {
    if (!submittedData) return;
    const timer = setTimeout(() => {
      navigate("/");
    }, 2500);
    return () => clearTimeout(timer);
  }, [submittedData, navigate]);

  const handlePilihFoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Ukuran foto maksimal 2MB.");
      return;
    }

    setErrorMsg("");
    setFotoFile(file);
    setFotoPreview(URL.createObjectURL(file));
  };

  const handleHapusFoto = () => {
    setFotoFile(null);
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoPreview("");
  };

  const generateKodeQR = () => {
    const random = Math.floor(1000 + Math.random() * 9000);
    return `BRK-${random}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama.trim()) return;

    setLoading(true);
    setErrorMsg("");

    const kodeQrBaru = generateKodeQR();
    let fotoUrl = null;

    // Upload foto ke bucket assets/siswa jika ada
    if (fotoFile) {
      const ext = fotoFile.name.split(".").pop();
      const filePath = `siswa/${kodeQrBaru}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("assets")
        .upload(filePath, fotoFile, { upsert: true });

      if (uploadError) {
        setLoading(false);
        setErrorMsg("Gagal mengupload foto: " + uploadError.message);
        return;
      }

      const { data: publicData } = supabase.storage
        .from("assets")
        .getPublicUrl(filePath);
      fotoUrl = publicData.publicUrl;
    }

    const payload = {
      nama: form.nama.trim(),
      kode_qr: kodeQrBaru,
      kategori: form.kategori,
      jenis_kelamin: form.jenis_kelamin,
      tanggal_lahir: form.tanggal_lahir || null,
      posisi: form.posisi,
      nama_ortu: form.nama_ortu.trim() || null,
      no_hp_ortu: form.no_hp_ortu.trim() || null,
      no_wa_ortu: form.no_hp_ortu.trim() || null,
      alamat: form.alamat.trim() || null,
      foto_url: fotoUrl,
      status: "Aktif",
    };

    const { error } = await supabase.from("siswa").insert([payload]);
    setLoading(false);

    if (error) {
      setErrorMsg("Gagal mengirim pendaftaran: " + error.message);
      return;
    }

    setSubmittedData(payload);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Animasi modal pop-in & progress bar */}
      <style>{`
        @keyframes modalPopIn {
          0% { opacity: 0; transform: scale(0.9) translateY(10px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes shrinkProgress {
          0% { width: 100%; }
          100% { width: 0%; }
        }
        .animate-modal-pop {
          animation: modalPopIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-shrink-progress {
          animation: shrinkProgress 2.5s linear forwards;
        }
      `}</style>

      {/* Modal Card Melayang Sukses */}
      {submittedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden animate-modal-pop">
            <div className="p-6 text-center space-y-4">
              {submittedData.foto_url ? (
                <img
                  src={submittedData.foto_url}
                  alt={submittedData.nama}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#00AA5B] mx-auto"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#E6F7EF] text-[#00AA5B] flex items-center justify-center mx-auto">
                  <CheckCircle2 size={38} strokeWidth={2.2} />
                </div>
              )}

              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#1F2937]">
                  Pendaftaran Berhasil!
                </h2>
                <p className="text-xs text-[#6D7588]">
                  Data{" "}
                  <span className="font-semibold text-[#1F2937]">
                    {submittedData.nama}
                  </span>{" "}
                  telah masuk ke sistem admin {brand.nama_akademi}.
                </p>
              </div>

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 space-y-1.5 text-left text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6D7588]">Kode ID QR</span>
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-[#008748] bg-[#E6F7EF] px-2 py-0.5 rounded-md">
                    <QrCode size={12} /> {submittedData.kode_qr}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6D7588]">Kategori</span>
                  <span className="font-semibold text-[#1F2937]">
                    {submittedData.kategori}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6D7588]">Posisi</span>
                  <span className="font-semibold text-[#1F2937]">
                    {submittedData.posisi}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[11px] text-[#6D7588]">
                  Mengalihkan ke halaman beranda...
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="w-full bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
                >
                  Kembali ke Beranda Sekarang
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 bg-slate-100 w-full">
              <div className="h-full bg-[#00AA5B] animate-shrink-progress" />
            </div>
          </div>
        </div>
      )}

      {/* Navbar Sederhana */}
      <nav className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center overflow-hidden shrink-0">
              {brand.logo_url ? (
                <img
                  src={brand.logo_url}
                  alt="Logo"
                  className="w-full h-full object-contain bg-white p-0.5"
                />
              ) : (
                <Trophy size={16} />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="font-semibold text-[#1F2937] text-sm truncate">
                {brand.nama_akademi}
              </p>
              <p className="hidden sm:block text-[10px] text-[#6D7588] truncate">
                {brand.subtitle}
              </p>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D7588] hover:text-[#1F2937] px-3 py-1.5 rounded-lg border border-slate-200 bg-white transition shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Kembali</span>
          </Link>
        </div>
      </nav>

      {/* Konten Utama */}
      <main className="max-w-3xl w-full mx-auto px-4 py-8 flex-1">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
            <h1 className="text-lg sm:text-xl font-semibold text-[#1F2937]">
              Formulir Pendaftaran Siswa Baru
            </h1>
            <p className="text-xs sm:text-sm text-[#6D7588]">
              Lengkapi data calon pemain di bawah ini. Data akan langsung
              diteruskan ke panel admin {brand.nama_akademi}.
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Identitas Pemain */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-[#00AA5B] text-white flex items-center justify-center shrink-0">
                <User size={16} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#1F2937]">
                  Identitas Pemain
                </h2>
                <p className="text-[11px] text-[#6D7588]">
                  Data utama untuk kartu anggota, formasi & absensi QR.
                </p>
              </div>
            </div>

            {/* Upload Foto Pemain */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
              <div className="relative w-20 h-20 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                {fotoPreview ? (
                  <>
                    <img
                      src={fotoPreview}
                      alt="Preview Foto"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={handleHapusFoto}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition cursor-pointer"
                      title="Hapus foto"
                    >
                      <X size={12} />
                    </button>
                  </>
                ) : (
                  <Camera size={24} className="text-slate-400" />
                )}
              </div>

              <div className="space-y-1.5 flex-1">
                <p className="text-xs font-semibold text-[#1F2937]">
                  Foto Pemain (Opsional)
                </p>
                <p className="text-[11px] text-[#6D7588]">
                  Digunakan untuk ID Card & tampilan Formasi Tim. Format
                  JPG/PNG, maks 2MB.
                </p>
                <label className="inline-flex items-center gap-1.5 bg-[#00AA5B] hover:bg-[#009450] text-white text-xs font-medium px-3.5 py-2 rounded-lg transition cursor-pointer">
                  <Camera size={14} />
                  <span>{fotoPreview ? "Ganti Foto" : "Pilih Foto"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePilihFoto}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Nama Lengkap Pemain *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rizky Pratama"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Kelompok Usia / Kategori *
                </label>
                <div className="relative">
                  <Tag
                    size={14}
                    className="text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <select
                    required
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                  >
                    {kategoriList.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={form.jenis_kelamin}
                  onChange={(e) =>
                    setForm({ ...form, jenis_kelamin: e.target.value })
                  }
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  value={form.tanggal_lahir}
                  onChange={(e) =>
                    setForm({ ...form, tanggal_lahir: e.target.value })
                  }
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Posisi Bermain
                </label>
                <div className="relative">
                  <Shield
                    size={14}
                    className="text-blue-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <select
                    value={form.posisi}
                    onChange={(e) =>
                      setForm({ ...form, posisi: e.target.value })
                    }
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                  >
                    {posisiList.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Data Orang Tua / Wali */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Phone size={16} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#1F2937]">
                  Orang Tua / Wali & Alamat
                </h2>
                <p className="text-[11px] text-[#6D7588]">
                  Untuk informasi jadwal latihan & kontak darurat.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Nama Orang Tua / Wali *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pak Ahmad"
                  value={form.nama_ortu}
                  onChange={(e) =>
                    setForm({ ...form, nama_ortu: e.target.value })
                  }
                  className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  No. HP / WhatsApp Ortu *
                </label>
                <div className="relative">
                  <Phone
                    size={14}
                    className="text-[#00AA5B] absolute left-3 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Contoh: 081234567890"
                    value={form.no_hp_ortu}
                    onChange={(e) =>
                      setForm({ ...form, no_hp_ortu: e.target.value })
                    }
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#6D7588] mb-1">
                  Alamat Lengkap
                </label>
                <div className="relative">
                  <MapPin
                    size={14}
                    className="text-amber-500 absolute left-3 top-3"
                  />
                  <textarea
                    rows={3}
                    placeholder="Tulis alamat tempat tinggal..."
                    value={form.alamat}
                    onChange={(e) =>
                      setForm({ ...form, alamat: e.target.value })
                    }
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs sm:text-sm text-[#1F2937] focus:bg-white focus:outline-none focus:border-[#00AA5B] transition"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <Link
              to="/"
              className="bg-white border border-slate-300 text-[#1F2937] text-xs sm:text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-slate-50 transition"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-[#00AA5B] hover:bg-[#009450] disabled:opacity-60 text-white text-xs sm:text-sm font-medium px-6 py-2.5 rounded-xl transition cursor-pointer"
            >
              <Send size={15} />
              <span>{loading ? "Mengirim..." : "Kirim Pendaftaran"}</span>
            </button>
          </div>
        </form>
      </main>

      <footer className="mt-auto bg-white border-t border-slate-200 py-5 text-center text-xs text-[#6D7588]">
        © 2026 {brand.nama_akademi}
      </footer>
    </div>
  );
}