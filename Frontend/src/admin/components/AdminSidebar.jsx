import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../../assets/LOGO.png";
import { logout } from "../services/authService";

const menuItems = [
  { name: "Dashboard", path: "/admin/dashboard", icon: "bi-speedometer2" },
  {
    name: "Manage Properties",
    path: "/admin/properties",
    icon: "bi-houses",
    permission: ["properties_add", "properties_edit", "properties_delete"],
  },
  {
    name: "Pending Properties",
    path: "/admin/pending",
    icon: "bi-clock-history",
    permission: "approvals",
  },
  {
    name: "Enquiries",
    path: "/admin/enquiries",
    icon: "bi-envelope",
    permission: ["enquiries_manage", "enquiries_delete"],
  },
  {
    name: "Admin Users",
    path: "/admin/users",
    icon: "bi-people",
    superAdminOnly: true,
  },
  {
    name: "Site Settings",
    path: "/admin/settings",
    icon: "bi-gear",
    permission: "settings",
  },
  {
    name: "Audit Log",
    path: "/admin/audit-log",
    icon: "bi-journal-text",
    superAdminOnly: true,
  },
];

// The last menu page the admin visited. Pages opened from a menu page (such as Add Property
// or Review) are not in the menu, so this keeps the parent item highlighted.
let lastMenuPath = null;

// True if the current address is this menu page or a page inside it
const isOnPage = (pathname, item) =>
  pathname === item.path || pathname.startsWith(`${item.path}/`);

function AdminSidebar({ open = false, onNavigate }) {
  const navigate = useNavigate();
  const location = useLocation();

  const currentUser = JSON.parse(localStorage.getItem("adminUser") || "null");
  const isSuper = currentUser?.role === "super_admin";

  // Shows a menu item only if this admin may use it
  const canSee = (item) => {
    if (item.superAdminOnly) return isSuper;
    if (!item.permission) return true;
    const needed = Array.isArray(item.permission)
      ? item.permission
      : [item.permission];
    return (
      isSuper ||
      needed.some((p) => (currentUser?.permissions || []).includes(p))
    );
  };

  const visibleItems = menuItems.filter(canSee);

  // The menu item for this page, or the last one visited if this page isn't in the menu
  const currentItem = visibleItems.find((item) =>
    isOnPage(location.pathname, item),
  );
  if (currentItem) lastMenuPath = currentItem.path;
  const activePath = currentItem ? currentItem.path : lastMenuPath;

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <aside
      className={`admin-sidebar p-3 d-flex flex-column${open ? " is-open" : ""}`}
    >
      <div className="text-center mb-4">
        <img
          src={logo}
          alt="TAM Developers"
          style={{
            width: "80px",
            background: "#ffc300",
            borderRadius: "8px",
            padding: "6px",
            margin: "auto",
          }}
        />
        <div className="admin-brand me-2">TAM DEVELOPERS</div>
      </div>

      <ul className="nav flex-column gap-2">
        {visibleItems.map((item) => {
          const active = item.path === activePath;
          return (
            <li className="nav-item" key={item.path}>
              <Link
                to={item.path}
                className={`nav-link${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
              >
                <i className={`bi ${item.icon}`}></i>
                <span>{item.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-4">
        <button
          className="btn btn-warning w-100 fw-semibold"
          onClick={handleLogout}
        >
          <i className="bi bi-box-arrow-right me-2"></i>Logout
        </button>
      </div>
    </aside>
  );
}

export default AdminSidebar;
