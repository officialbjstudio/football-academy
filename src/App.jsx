import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import CekSiswaPage from "./pages/CekSiswaPage";
import DaftarPage from "./pages/DaftarPage";
import FormasiPage from "./pages/FormasiPage";
import KartuPemainPage from "./pages/KartuPemainPage";

export default function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => setSession(session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage session={session} />} />
        <Route path="/cek" element={<CekSiswaPage />} />
        <Route path="/kartu/:kode" element={<KartuPemainPage />} />
        <Route path="/daftar" element={<DaftarPage />} />
        <Route path="/formasi" element={<FormasiPage />} />
        <Route
          path="/dashboard"
          element={
            session ? (
              <DashboardPage session={session} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}