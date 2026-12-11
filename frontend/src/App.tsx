
import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { Layout } from "./components/Layout";
import { AdminLayout } from "./components/AdminLayout";

// Public pages
const Home = lazy(() =>
  import("./pages/Home").then((module) => ({ default: module.Home }))
);

const Catalog = lazy(() =>
  import("./pages/Catalog").then((module) => ({ default: module.Catalog }))
);

const Detail = lazy(() =>
  import("./pages/Detail").then((module) => ({ default: module.Detail }))
);

const DynamicPage = lazy(() =>
  import("./pages/DynamicPage").then((module) => ({
    default: module.DynamicPage,
  }))
);

const About = lazy(() =>
  import("./pages/About").then((module) => ({ default: module.About }))
);

const NotFound = lazy(() =>
  import("./pages/NotFound").then((module) => ({
    default: module.NotFound,
  }))
);

// Authentication pages
const Login = lazy(() =>
  import("./pages/Login").then((module) => ({ default: module.Login }))
);

const Register = lazy(() =>
  import("./pages/Register").then((module) => ({ default: module.Register }))
);

const VerifyEmail = lazy(() =>
  import("./pages/VerifyEmail").then((module) => ({
    default: module.VerifyEmail,
  }))
);

const ResendVerification = lazy(() =>
  import("./pages/ResendVerification").then((module) => ({
    default: module.ResendVerification,
  }))
);

// Dashboard pages
const Dashboard = lazy(() =>
  import("./pages/Dashboard").then((module) => ({
    default: module.Dashboard,
  }))
);

const Overview = lazy(() =>
  import("./pages/Overview").then((module) => ({
    default: module.Overview,
  }))
);

const Categories = lazy(() =>
  import("./pages/Categories").then((module) => ({
    default: module.Categories,
  }))
);

const Settings = lazy(() =>
  import("./pages/Settings").then((module) => ({
    default: module.Settings,
  }))
);

const Menus = lazy(() =>
  import("./pages/Menus").then((module) => ({ default: module.Menus }))
);

const Pages = lazy(() =>
  import("./pages/Pages").then((module) => ({ default: module.Pages }))
);

const Users = lazy(() =>
  import("./pages/Users").then((module) => ({ default: module.Users }))
);

function PageLoading() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <span className="text-sm text-gray-500">
        Memuat halaman...
      </span>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="katalog" element={<Catalog />} />
            <Route path="kuliner/:slug" element={<Detail />} />
            <Route path="halaman/:slug" element={<DynamicPage />} />
            <Route path="tentang" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Authentication routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route
            path="/resend-verification"
            element={<ResendVerification />}
          />

          {/* Dashboard routes */}
          <Route path="/dashboard" element={<AdminLayout />}>
            <Route index element={<Overview />} />
            <Route path="culinary" element={<Dashboard />} />
            <Route path="categories" element={<Categories />} />
            <Route path="settings" element={<Settings />} />
            <Route path="menus" element={<Menus />} />
            <Route path="pages" element={<Pages />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;