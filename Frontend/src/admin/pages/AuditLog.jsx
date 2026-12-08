import { useEffect, useState } from "react";
import { getAuditLogs } from "../../services/propertyService";

const PAGE_SIZES = [10, 20, 50, 100];

const ENTITIES = [
  { value: "", label: "All activity" },
  { value: "auth", label: "Logins" },
  { value: "properties", label: "Properties" },
  { value: "enquiries", label: "Enquiries" },
  { value: "users", label: "Admin users" },
  { value: "settings", label: "Site settings" },
];

const formatAction = (action) => action.replace(/_/g, " ");

const formatTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

const summarise = (details) => {
  if (!details) return "-";
  const text = typeof details === "string" ? details : JSON.stringify(details);
  return text.length > 120 ? text.slice(0, 120) + "..." : text;
};

// One section with its own pagination, run in SQL with LIMIT and OFFSET
function AuditSection({ title, role, entity }) {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, total);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getAuditLogs({ page, limit: pageSize, entity, role });
        setLogs(data.logs || []);
        setTotal(data.total || 0);

        const lastPage = Math.max(1, Math.ceil((data.total || 0) / pageSize));
        if (page > lastPage) setPage(lastPage);
      } catch (err) {
        setError(err.message || "Failed to load the audit log.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, pageSize, entity, role]);

  return (
    <div className="card border-0 shadow-sm mb-4">
      <div className="card-body p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h5 className="fw-bold mb-0">{title}</h5>
          <div className="d-flex align-items-center gap-2">
            <label className="form-label mb-0 small">Rows per page</label>
            <select
              className="form-select form-select-sm"
              style={{ width: "90px" }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {loading && <p>Loading...</p>}

        {!loading && !error && total === 0 && <p className="text-muted mb-0">No activity recorded.</p>}

        {!loading && !error && total > 0 && (
          <>
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle small">
                <thead className="table-dark">
                  <tr>
                    <th className="text-center">S.No</th>
                    <th>Time</th>
                    <th>Admin</th>
                    <th>Action</th>
                    <th>Area</th>
                    <th>Item</th>
                    <th>Details</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, index) => (
                    <tr key={log.id}>
                      <td className="text-center">{start + index + 1}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{formatTime(log.createdAt)}</td>
                      <td>
                        <div className="fw-semibold">{log.adminName || "Deleted admin"}</div>
                        <small className="text-muted">{log.adminEmail || ""}</small>
                      </td>
                      <td className="text-capitalize">{formatAction(log.action)}</td>
                      <td>{log.entity}</td>
                      <td>{log.entityId ?? "-"}</td>
                      <td style={{ maxWidth: "320px", wordBreak: "break-word" }}>{summarise(log.details)}</td>
                      <td>{log.ip || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
              <small className="text-muted">
                Showing {start + 1}–{end} of {total}
              </small>
              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-dark"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <span className="small">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-dark"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function AuditLog() {
  const [entity, setEntity] = useState("");
  const [showSuper, setShowSuper] = useState(false);

  // Only the super admin sees the button. The backend also restricts this route.
  const currentUser = JSON.parse(localStorage.getItem("adminUser") || "null");
  const isSuper = currentUser?.role === "super_admin";

  return (
    <div className="container-fluid">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h2 className="fw-bold">Audit Log</h2>
          <p className="text-muted mb-0">Every change made by admins, newest first. Entries cannot be edited or deleted.</p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <select
            className="form-select"
            style={{ width: "200px" }}
            value={entity}
            onChange={(e) => setEntity(e.target.value)}
          >
            {ENTITIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {isSuper && (
            <button
              type="button"
              className={`btn ${showSuper ? "btn-dark" : "btn-outline-dark"}`}
              onClick={() => setShowSuper((open) => !open)}
            >
              {showSuper ? "Super Admin logs" : "Super Admin logs"}
            </button>
          )}
        </div>
      </div>

      {/* Admin logs: always visible */}
      <AuditSection key={`admin-${entity}`} title="Admin activity" role="admin" entity={entity} />

      {/* Super admin logs: only when the super admin opens them */}
      {isSuper && showSuper && (
        <AuditSection key={`super-${entity}`} title="Super Admin activity" role="super_admin" entity={entity} />
      )}
    </div>
  );
}