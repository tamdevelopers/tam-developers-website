import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import "./admin.css";
import AdminNavbar from "./AdminNavbar";
import AdminSidebar from "./AdminSidebar";

function AdminLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu whenever the page changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="admin-theme d-flex min-vh-100 bg-light">
      <AdminSidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />

      {menuOpen && (
        <div className="admin-backdrop" onClick={() => setMenuOpen(false)} />
      )}

      <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
        <AdminNavbar onToggleMenu={() => setMenuOpen((open) => !open)} />
        <main className="admin-main p-4">{children}</main>
      </div>
    </div>
  );
}

export default AdminLayout;