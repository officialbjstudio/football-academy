import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import {
  QrCode,
  ShieldCheck,
  Calendar,
  Trophy,
  ArrowRight,
  Users,
  Clock,
  CheckCircle2,
  Smartphone,
  FileBarChart2,
  CreditCard,
  Award,
  MapPin,
  ChevronRight,
  UserPlus,
  Shield,
} from "lucide-react";

const FEATURES = [
  {
    icon: QrCode,
    color: "bg-[#00AA5B] text-white",
    title: "Scan Kartu Anggota",
    desc: "Pemain cukup membawa ID Card ke lapangan. Pelatih scan dari HP, kehadiran langsung tercatat rapi di database.",
  },
  {
    icon: Calendar,
    color: "bg-blue-600 text-white",
    title: "Rekap & Sisa Kuota",
    desc: "Riwayat kehadiran setiap sesi latihan terekam otomatis beserta pemantauan sisa kuota paket latihan pemain.",
  },
  {
    icon: ShieldCheck,
    color: "bg-amber-500 text-white",
    title: "Pantau Real-Time",
    desc: "Orang tua cukup memasukkan kode ID kartu untuk memastikan anak sudah benar-benar sampai dan ikut berlatih.",
  },
  {
    icon: CreditCard,
    color: "bg-rose-600 text-white",
    title: "ID Card Digital & Cetak",
    desc: "Setiap anggota memiliki kartu identitas resmi lengkap dengan kode QR unik yang bisa dicetak atau diunduh HD.",
  },
  {
    icon: FileBarChart2,
    color: "bg-teal-600 text-white",
    title: "Laporan Terstruktur",
    desc: "Admin dan pelatih dapat memantau daftar hadir harian, rekap bulanan, serta status iuran SPP dengan mudah.",
  },
  {
    icon: Smartphone,
    color: "bg-slate-800 text-white",
    title: "Tanpa Aplikasi Ribet",
    desc: "Berbasis web ringan yang cepat dibuka dari HP Android, iPhone, maupun laptop langsung di pinggir lapangan.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Pendaftaran Pemain",
    desc: "Calon pemain mendaftar melalui formulir online atau didaftarkan oleh admin sesuai kelompok usia dan posisi bermain.",
  },
  {
    num: "02",
    title: "Penerbitan Kartu QR",
    desc: "Kartu anggota resmi Football Academy Barudak FC dibuat otomatis dengan kode QR unik per pemain.",
  },
  {
    num: "03",
    title: "Scan & Pantau Kehadiran",
    desc: "Pelatih melakukan scan saat tiba di lapangan. Data langsung masuk dan dapat dicek oleh orang tua kapan saja.",
  },
];

const DEFAULT_CATEGORIES = [
  {
    nama: "U-10",
    label: "Pembinaan Dasar",
    desc: "Fokus koordinasi, penguasaan bola dasar, dan kegembiraan bermain sepak bola.",
  },
  {
    nama: "U-12",
    label: "Pengembangan Teknik",
    desc: "Melatih passing, dribbling, kontrol bola, serta kerja sama tim di lapangan.",
  },
  {
    nama: "U-15",
    label: "Taktik & Fisik",
    desc: "Penguatan stamina, pemahaman posisi, transisi permainan, dan mental tanding.",
  },
  {
    nama: "Senior",
    label: "Skuad Utama",
    desc: "Latihan intensif, strategi pertandingan, dan kesiapan kompetisi resmi.",
  },
];

const FAQS = [
  {
    q: "Apakah anak harus membawa HP saat latihan?",
    a: "Tidak perlu. Pemain cukup membawa kartu anggota fisik (ID Card) bergambar QR Code untuk di-scan oleh pelatih.",
  },
  {
    q: "Bagaimana cara orang tua mengecek kehadiran anak?",
    a: 'Klik tombol "Cek Kehadiran Siswa" di halaman ini, lalu masukkan kode ID kartu anak Anda untuk melihat status kehadiran terbaru.',
  },
  {
    q: "Bagaimana jika kartu anggota hilang atau rusak?",
    a: "Admin atau pelatih bisa mencetak ulang maupun mengunduh ulang file kartu anggota dalam hitungan detik dari menu Cetak Kartu.",
  },
];

const sortKategori = (list) => {
  return [...list].sort((a, b) => {
    const getOrder = (nama) => {
      const match = nama.match(/^U-(\d+)$/i);
      if (match) return parseInt(match[1], 10);
      if (nama.toLowerCase() === "senior") return 999;
      return 1000;
    };
    const orderA = getOrder(a.nama);
    const orderB = getOrder(b.nama);
    if (orderA !== orderB) return orderA - orderB;
    return a.nama.localeCompare(b.nama);
  });
};

export default function LandingPage() {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [brand, setBrand] = useState({
    nama_akademi: "Football Academy Barudak FC",
    subtitle: "Sistem Absensi Digital QR Code",
    logo_url: "",
  });

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const [katRes, brandRes] = await Promise.all([
        supabase.from("kategori").select("nama"),
        supabase
          .from("pengaturan")
          .select("nama_akademi, subtitle, logo_url")
          .eq("id", 1)
          .single(),
      ]);

      if (!isMounted) return;

      if (!katRes.error && katRes.data && katRes.data.length > 0) {
        const sorted = sortKategori(katRes.data);
        setCategories(
          sorted.map((item) => {
            const preset = DEFAULT_CATEGORIES.find(
              (c) => c.nama.toLowerCase() === item.nama.toLowerCase()
            );
            return (
              preset || {
                nama: item.nama,
                label: "Kategori Pembinaan",
                desc: `Program latihan sepak bola resmi untuk kelompok ${item.nama}.`,
              }
            );
          })
        );
      }

      if (!brandRes.error && brandRes.data) {
        setBrand({
          nama_akademi: brandRes.data.nama_akademi || "Football Academy Barudak FC",
          subtitle: brandRes.data.subtitle || "Sistem Absensi Digital QR Code",
          logo_url: brandRes.data.logo_url || "",
        });
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Navbar */}
      <nav className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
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
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/daftar"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#00AA5B] hover:text-[#008748] px-3 py-1.5 transition"
            >
              <UserPlus size={14} />
              <span>Daftar</span>
            </Link>
            <Link
              to="/formasi"
              className="hidden sm:inline-flex items-center text-xs font-medium text-[#6D7588] hover:text-[#00AA5B] px-3 py-1.5 transition"
            >
              Formasi Tim
            </Link>
            <Link
              to="/cek"
              className="hidden sm:inline-flex items-center text-xs font-medium text-[#6D7588] hover:text-[#00AA5B] px-3 py-1.5 transition"
            >
              Cek Kehadiran
            </Link>
            <Link
              to="/login"
              className="bg-[#00AA5B] text-white text-xs font-medium px-3.5 py-2 rounded-lg hover:bg-[#009450] transition"
            >
              Login Pelatih
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-12 md:py-16 text-center space-y-5">
          <span className="inline-flex items-center gap-1.5 bg-[#E6F7EF] text-[#008748] text-[11px] font-medium px-3 py-1 rounded-full">
            <Award size={13} /> {brand.nama_akademi}
          </span>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold leading-snug text-[#1F2937] max-w-2xl mx-auto">
            Absen Latihan Sepak Bola <br className="hidden md:block" />
            <span className="text-[#00AA5B]">Cepat, Tertib & Transparan</span>
          </h1>

          <p className="text-[#6D7588] max-w-xl mx-auto text-sm leading-relaxed">
            Kelola kehadiran pemain, jadwal latihan, iuran SPP, dan kartu
            anggota resmi{" "}
            <span className="font-medium text-[#1F2937]">
              {brand.nama_akademi}
            </span>{" "}
            dalam satu sistem digital berbasis QR Code yang praktis digunakan di
            pinggir lapangan.
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 justify-center pt-1">
            <Link
              to="/daftar"
              className="inline-flex items-center justify-center gap-2 bg-[#00AA5B] text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-[#009450] transition"
            >
              <UserPlus size={17} />
              Daftar Siswa Baru
            </Link>
            <Link
              to="/formasi"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#1F2937] border border-slate-300 text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-slate-50 transition"
            >
              <Shield size={17} className="text-[#00AA5B]" />
              Formasi Tim
            </Link>
            <Link
              to="/cek"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#1F2937] border border-slate-300 text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-slate-50 transition"
            >
              Cek Kehadiran Siswa
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 bg-slate-800 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-slate-900 transition"
            >
              <QrCode size={17} />
              Login Pelatih
            </Link>
          </div>

          {/* Highlight Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 max-w-2xl mx-auto">
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
              <Users size={17} className="text-[#00AA5B] mx-auto mb-1" />
              <p className="text-sm font-semibold text-[#1F2937]">Semua Usia</p>
              <p className="text-[11px] text-[#6D7588]">U-10 hingga Senior</p>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
              <Clock size={17} className="text-blue-600 mx-auto mb-1" />
              <p className="text-sm font-semibold text-[#1F2937]">Real-Time</p>
              <p className="text-[11px] text-[#6D7588]">Update Otomatis</p>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
              <QrCode size={17} className="text-amber-500 mx-auto mb-1" />
              <p className="text-sm font-semibold text-[#1F2937]">1 Detik</p>
              <p className="text-[11px] text-[#6D7588]">Scan Kartu QR</p>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
              <CheckCircle2 size={17} className="text-teal-600 mx-auto mb-1" />
              <p className="text-sm font-semibold text-[#1F2937]">Transparan</p>
              <p className="text-[11px] text-[#6D7588]">Pantauan Orang Tua</p>
            </div>
          </div>
        </div>
      </section>

      {/* Fitur Utama */}
      <section className="max-w-5xl mx-auto px-4 py-12 w-full">
        <div className="text-center max-w-lg mx-auto mb-8">
          <span className="text-[11px] font-medium text-[#00AA5B] uppercase tracking-wider">
            Fitur Unggulan
          </span>
          <h2 className="text-xl md:text-2xl font-semibold text-[#1F2937] mt-1">
            Semua Kebutuhan Akademi dalam Satu Tempat
          </h2>
          <p className="text-xs sm:text-sm text-[#6D7588] mt-1.5">
            Dirancang agar pelatih fokus melatih dan orang tua tenang memantau
            perkembangan anak.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="bg-white p-5 rounded-xl border border-slate-200 hover:border-[#00AA5B] transition space-y-2.5"
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${f.color}`}
                >
                  <Icon size={18} />
                </div>
                <h3 className="font-semibold text-sm text-[#1F2937]">
                  {f.title}
                </h3>
                <p className="text-xs text-[#6D7588] leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cara Kerja */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center max-w-lg mx-auto mb-8">
            <span className="text-[11px] font-medium text-blue-600 uppercase tracking-wider">
              Alur Penggunaan
            </span>
            <h2 className="text-xl md:text-2xl font-semibold text-[#1F2937] mt-1">
              Tiga Langkah Mudah Memulai
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((st, i) => (
              <div
                key={i}
                className="relative bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-2"
              >
                <span className="inline-block text-sm font-semibold text-[#00AA5B] bg-[#E6F7EF] px-2.5 py-0.5 rounded-lg">
                  {st.num}
                </span>
                <h3 className="font-semibold text-sm sm:text-base text-[#1F2937]">
                  {st.title}
                </h3>
                <p className="text-xs text-[#6D7588] leading-relaxed">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Kelompok Usia / Kategori (Dinamis dari Supabase) */}
      <section className="max-w-5xl mx-auto px-4 py-12 w-full">
        <div className="text-center max-w-lg mx-auto mb-8">
          <span className="text-[11px] font-medium text-amber-600 uppercase tracking-wider">
            Kategori Pembinaan
          </span>
          <h2 className="text-xl md:text-2xl font-semibold text-[#1F2937] mt-1">
            Kelompok Usia {brand.nama_akademi}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {categories.map((kat, i) => (
            <Link
              key={i}
              to="/formasi"
              className="bg-white border border-slate-200 hover:border-[#00AA5B] rounded-xl p-4 flex flex-col justify-between space-y-2.5 transition"
            >
              <div>
                <span className="inline-block bg-[#00AA5B] text-white text-[11px] font-medium px-2.5 py-0.5 rounded-md">
                  {kat.nama}
                </span>
                <h3 className="font-semibold text-sm text-[#1F2937] mt-2.5">
                  {kat.label}
                </h3>
                <p className="text-xs text-[#6D7588] leading-relaxed mt-1">
                  {kat.desc}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center text-[11px] font-medium text-[#00AA5B]">
                <span>Lihat Formasi Tim</span>
                <ChevronRight size={13} className="ml-auto" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ Singkat */}
      <section className="bg-white border-t border-slate-200 py-12">
        <div className="max-w-2xl mx-auto px-4 space-y-3">
          <div className="text-center mb-6">
            <span className="text-[11px] font-medium text-[#00AA5B] uppercase tracking-wider">
              Pertanyaan Umum
            </span>
            <h2 className="text-xl md:text-2xl font-semibold text-[#1F2937] mt-1">
              Tanya Jawab Seputar Sistem
            </h2>
          </div>

          {FAQS.map((item, i) => (
            <div
              key={i}
              className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-1"
            >
              <h3 className="font-semibold text-sm text-[#1F2937]">{item.q}</h3>
              <p className="text-xs text-[#6D7588] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Penutup */}
      <section className="max-w-5xl mx-auto px-4 py-10 w-full">
        <div className="bg-[#00AA5B] text-white rounded-2xl p-7 md:p-10 text-center space-y-4">
          <h2 className="text-xl md:text-2xl font-semibold">
            Siap Bergabung atau Kelola Absensi?
          </h2>
          <p className="text-xs sm:text-sm text-white/90 max-w-lg mx-auto">
            Daftarkan pemain baru sekarang atau akses panel pelatih{" "}
            {brand.nama_akademi}.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <Link
              to="/daftar"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#00AA5B] text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-slate-100 transition"
            >
              <UserPlus size={16} />
              Daftar Siswa Baru
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 bg-[#008748] text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-[#00733d] transition"
            >
              <QrCode size={16} />
              Login Pelatih / Admin
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-6">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6D7588]">
          <div className="flex items-center gap-2 font-medium text-[#1F2937]">
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt="Logo"
                className="w-4 h-4 object-contain"
              />
            ) : (
              <Trophy size={15} className="text-[#00AA5B]" />
            )}
            <span>{brand.nama_akademi}</span>
          </div>
          <p className="flex items-center gap-1">
            <MapPin size={12} className="text-[#00AA5B]" />
            {brand.subtitle} • © 2026
          </p>
        </div>
      </footer>
    </div>
  );
}