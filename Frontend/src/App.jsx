import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";

import Home from "./pages/Home";
import Properties from "./pages/Properties";
import PropertyDetails from "./pages/PropertyDetails";
import About from "./pages/About";
import Contact from "./pages/Contact";

// Admin pages
import Login from "./admin/pages/Login";
import ForgotPassword from "./admin/pages/ForgotPassword";
import ResetPassword from "./admin/pages/ResetPassword";
import Dashboard from "./admin/pages/Dashboard";
import AdminLayout from "./admin/components/AdminLayout";
import AddProperty from "./admin/pages/AddProperty";
import ManageProperties from "./admin/pages/ManageProperties";
import PendingProperties from "./admin/pages/PendingProperties";
import EditProperty from "./admin/pages/EditProperty";
import AdminEnquiries from "./admin/pages/AdminEnquiries";
import AdminUsers from "./admin/pages/AdminUsers";
import AuditLog from "./admin/pages/AuditLog";
import AdminHeroSlides from "./admin/pages/AdminHeroSlides";
import SiteSettingsHub, {
  SettingsHome,
  SettingsAbout,
  SettingsContact,
} from "./admin/pages/SiteSettingsHub";
import ProtectedRoute from "./admin/components/ProtectedRoute";
import { DialogProvider } from "./admin/components/ConfirmDialog";

export default function App() {
  return (
    <DialogProvider>
      <Routes>
        {/* Public Website */}
        <Route
          path="/*"
          element={
            <Layout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/properties" element={<Properties />} />
                <Route path="/property/:id" element={<PropertyDetails />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
              </Routes>
            </Layout>
          }
        />

        {/* Public admin pages: no login needed */}
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/reset-password" element={<ResetPassword />} />

        {/* Any logged-in admin */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <Dashboard />
              </AdminLayout>
            </ProtectedRoute>
          }
        />

        {/* Property pages: needs the "properties" permission */}
        <Route
          path="/admin/add-property"
          element={
            <ProtectedRoute permission="properties_add">
              <AdminLayout>
                <AddProperty />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/properties"
          element={
            <ProtectedRoute
              permission={[
                "properties_add",
                "properties_edit",
                "properties_delete",
              ]}
            >
              <AdminLayout>
                <ManageProperties />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/edit-property/:id"
          element={
            <ProtectedRoute permission="properties_edit">
              <AdminLayout>
                <EditProperty />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/pending"
          element={
            <ProtectedRoute permission="approvals">
              <AdminLayout>
                <PendingProperties />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/enquiries"
          element={
            <ProtectedRoute
              permission={["enquiries_manage", "enquiries_delete"]}
            >
              <AdminLayout>
                <AdminEnquiries />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        {/* Super admin only: Site Settings with its four tabs */}
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute permission="settings">
              <AdminLayout>
                <SiteSettingsHub />
              </AdminLayout>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="home" replace />} />
          <Route path="home" element={<SettingsHome />} />
          <Route path="hero" element={<AdminHeroSlides />} />
          <Route path="about" element={<SettingsAbout />} />
          <Route path="contact" element={<SettingsContact />} />
        </Route>

        {/* Old addresses now point into Site Settings */}
        <Route
          path="/admin/page-content"
          element={<Navigate to="/admin/settings/home" replace />}
        />
        <Route
          path="/admin/hero-slides"
          element={<Navigate to="/admin/settings/hero" replace />}
        />

        {/* Super admin only */}
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute superAdminOnly>
              <AdminLayout>
                <AdminUsers />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/audit-log"
          element={
            <ProtectedRoute superAdminOnly>
              <AdminLayout>
                <AuditLog />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </DialogProvider>
  );
}
