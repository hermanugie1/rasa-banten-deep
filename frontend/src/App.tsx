import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AdminLayout } from "./components/AdminLayout";
import { Home } from "./pages/Home";
import { Catalog } from "./pages/Catalog";
import { Detail } from "./pages/Detail";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { VerifyEmail } from "./pages/VerifyEmail";
import { ResendVerification } from "./pages/ResendVerification";
import { Dashboard } from "./pages/Dashboard";
import { Overview } from "./pages/Overview";
import { Categories } from "./pages/Categories";
import { Settings } from "./pages/Settings";
import { Menus } from "./pages/Menus";
import { Pages } from "./pages/Pages";
import { Users } from "./pages/Users";             // <-- Import Halaman Users
import { DynamicPage } from "./pages/DynamicPage";
import { About } from "./pages/About";
import { NotFound } from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rute Publik (Pakai Layout Navbar Atas) */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="katalog" element={<Catalog />} />
          <Route path="kuliner/:slug" element={<Detail />} />
          
          {/* Rute Halaman Dinamis */}
          <Route path="halaman/:slug" element={<DynamicPage />} />
          
          {/* Tetap simpan About sebagai cadangan */}
          <Route path="tentang" element={<About />} />
          
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Rute Autentikasi (Tanpa Layout) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/resend-verification" element={<ResendVerification />} />

        {/* Rute Dashboard (Pakai Layout Sidebar) */}
        <Route path="/dashboard" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="culinary" element={<Dashboard />} /> 
          <Route path="categories" element={<Categories />} />
          <Route path="settings" element={<Settings />} />
          <Route path="menus" element={<Menus />} />
          <Route path="pages" element={<Pages />} />
          <Route path="users" element={<Users />} /> {/* <-- Rute Kelola Pengguna */}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;