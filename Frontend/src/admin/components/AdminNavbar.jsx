import { getCurrentUser } from "../services/authService";

function AdminNavbar({ onToggleMenu }) {
  const currentUser = getCurrentUser();
  const roleLabel = currentUser?.role === "super_admin" ? "Super Admin" : "Admin";
  const displayName = currentUser?.name || currentUser?.email || "";

  return (
    <nav className="admin-navbar navbar bg-white shadow-sm px-3 px-md-4">
      <div className="container-fluid d-flex align-items-center justify-content-between">
        <div className="d-flex align-items-center gap-2">
          {/* Hamburger: shows on tablets and phones only */}
          <button
            type="button"
            className="btn btn-outline-dark d-lg-none"
            onClick={onToggleMenu}
            aria-label="Open menu"
          >
            <i className="bi bi-list fs-5"></i>
          </button>
          {/* <h5 className="mb-0 fw-bold">Real Estate Admin Panel</h5> */}
        </div>

        <div className="text-end">
          <div className="fw-semibold">{displayName}</div>
          
        </div>
      </div>
    </nav>
  );
}

export default AdminNavbar;