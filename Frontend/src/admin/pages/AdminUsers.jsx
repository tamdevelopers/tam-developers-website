import { useEffect, useState } from "react";
import {
  getAdminUsers,
  createAdminUser,
  updateAdminPermissions,
  setAdminActive,
  deleteAdminUser,
} from "../../services/propertyService";
import { useDialog } from "../components/ConfirmDialog";

// Permissions grouped by page, in the order the super admin sees them
const PERMISSION_GROUPS = [
  {
    page: "Manage Properties",
    options: [
      { key: "properties_add", label: "Add" },
      { key: "properties_edit", label: "Edit" },
      { key: "properties_delete", label: "Delete" },
    ],
  },
  {
    page: "Pending Properties",
    options: [{ key: "approvals", label: "Approve or reject" }],
  },
  {
    page: "Enquiries",
    options: [
      { key: "enquiries_manage", label: "Add, update and view" },
      { key: "enquiries_delete", label: "Delete" },
    ],
  },
  {
    page: "Site Settings",
    options: [{ key: "settings", label: "Edit site content" }],
  },
];

const ALL_KEYS = PERMISSION_GROUPS.flatMap((group) =>
  group.options.map((o) => o.key),
);

// Readable name for a permission, such as "Manage Properties: Add"
const labelFor = (key) => {
  for (const group of PERMISSION_GROUPS) {
    const option = group.options.find((o) => o.key === key);
    if (option) return `${group.page}: ${option.label}`;
  }
  return key;
};

const toggleIn = (list, key) =>
  list.includes(key) ? list.filter((k) => k !== key) : [...list, key];

const cleanPermissions = (list) =>
  (Array.isArray(list) ? list : []).filter((key) => ALL_KEYS.includes(key));

// The grouped tick boxes, used when creating and when editing an admin
function PermissionBoxes({ value, onToggle, idPrefix }) {
  return (
    <div>
      {PERMISSION_GROUPS.map((group) => (
        <div className="mb-2" key={group.page}>
          <div className="fw-semibold small">{group.page}</div>
          {group.options.map((option) => {
            const id = `${idPrefix}-${option.key}`;
            return (
              <div className="form-check ms-3" key={option.key}>
                <input
                  className="form-check-input"
                  type="checkbox"
                  id={id}
                  checked={value.includes(option.key)}
                  onChange={() => onToggle(option.key)}
                />
                <label className="form-check-label small" htmlFor={id}>
                  {option.label}
                </label>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const emptyForm = { name: "", email: "", password: "", permissions: [] };

function AdminUsers() {
  const { confirm, notify } = useDialog();

  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editPerms, setEditPerms] = useState([]);

  const load = async () => {
    const data = await getAdminUsers();
    setAdmins(Array.isArray(data) ? data : data.admins || []);
  };

  useEffect(() => {
    load()
      .catch((err) => setError(err.message || "Failed to load admins."))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await createAdminUser({
        ...form,
        permissions: cleanPermissions(form.permissions),
      });
      setForm(emptyForm);
      await load();
      notify("Admin created. Share the temporary password privately.", {
        title: "Saved",
      });
    } catch (err) {
      notify(err.message || "Failed to create admin.", { title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (admin) => {
    setEditingId(admin.id);
    setEditPerms(admin.permissions || []);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditPerms([]);
  };

  const saveEdit = async (admin) => {
    try {
      await updateAdminPermissions(admin.id, cleanPermissions(editPerms));
      cancelEdit();
      await load();
      notify(
        `Permissions saved for ${admin.name}. They must log in again to apply them.`,
        { title: "Saved" },
      );
    } catch (err) {
      notify(err.message || "Failed to save permissions.", { title: "Error" });
    }
  };

  const toggleActive = async (admin) => {
    try {
      await setAdminActive(admin.id, !admin.is_active);
      await load();
    } catch (err) {
      notify(err.message || "Failed to change status.", { title: "Error" });
    }
  };

  const removeAdmin = async (admin) => {
    const ok = await confirm(
      `Delete ${admin.name} (${admin.email})? This cannot be undone.`,
      {
        title: "Delete admin",
        okText: "Yes, delete",
        danger: true,
      },
    );
    if (!ok) return;

    try {
      await deleteAdminUser(admin.id);
      await load();
      notify("Admin deleted.", { title: "Deleted" });
    } catch (err) {
      notify(err.message || "Failed to delete admin.", { title: "Error" });
    }
  };

  // Short list of what an admin can do, for the table and cards
  const summary = (admin) =>
    admin.permissions?.length ? (
      <ul className="list-unstyled small mb-0">
        {admin.permissions.map((key) => (
          <li key={key}>• {labelFor(key)}</li>
        ))}
      </ul>
    ) : (
      <span className="small text-muted">No access</span>
    );

  return (
    <div className="container-fluid">
      <div className="mb-4">
        <h2 className="fw-bold">Admin Users</h2>
        <p className="text-muted">
          Create admins and choose what each one can do on each page. Set a
          temporary password and share it privately.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Create an admin */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">Create a new admin</h5>
          <form onSubmit={handleCreate}>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label">Name</label>
                <input
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Email (login and reset)</label>
                <input
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Temporary password (min 8)</label>
                <div className="input-group">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="form-control"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    <i
                      className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                    ></i>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label className="form-label fw-semibold">Permissions</label>
              <PermissionBoxes
                value={form.permissions}
                idPrefix="new"
                onToggle={(key) =>
                  setForm({
                    ...form,
                    permissions: toggleIn(form.permissions, key),
                  })
                }
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary mt-3"
              disabled={saving}
            >
              {saving ? "Saving..." : "Create admin"}
            </button>
          </form>
        </div>
      </div>

      {/* The list */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">Existing admins</h5>

          {loading ? (
            <p>Loading admins...</p>
          ) : (
            <>
              {/* DESKTOP: table */}
              <div className="d-none d-md-block table-responsive">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Permissions</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.map((admin) => {
                      const isEditing = editingId === admin.id;
                      const isSuper = admin.role === "super_admin";
                      return (
                        <tr key={admin.id}>
                          <td>{admin.name}</td>
                          <td>{admin.email}</td>
                          <td>{isSuper ? "Super Admin" : "Admin"}</td>
                          <td>
                            {isSuper ? (
                              <span className="small text-muted">
                                All access
                              </span>
                            ) : isEditing ? (
                              <PermissionBoxes
                                value={editPerms}
                                idPrefix={`edit-${admin.id}`}
                                onToggle={(key) =>
                                  setEditPerms(toggleIn(editPerms, key))
                                }
                              />
                            ) : (
                              summary(admin)
                            )}
                          </td>
                          <td>
                            <span
                              className={`badge ${admin.is_active ? "bg-success" : "bg-secondary"}`}
                            >
                              {admin.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            {!isSuper && (
                              <div className="d-flex flex-column gap-2">
                                {isEditing ? (
                                  <>
                                    <button
                                      className="btn btn-sm btn-success"
                                      onClick={() => saveEdit(admin)}
                                    >
                                      Save
                                    </button>
                                    <button
                                      className="btn btn-sm btn-outline-secondary"
                                      onClick={cancelEdit}
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() => startEdit(admin)}
                                  >
                                    Edit access
                                  </button>
                                )}
                                <button
                                  className="btn btn-sm btn-outline-warning"
                                  onClick={() => toggleActive(admin)}
                                >
                                  {admin.is_active ? "Deactivate" : "Activate"}
                                </button>
                                <button
                                  className="btn btn-sm btn-danger"
                                  onClick={() => removeAdmin(admin)}
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE: one card per admin */}
              <div className="d-md-none">
                {admins.map((admin) => {
                  const isEditing = editingId === admin.id;
                  const isSuper = admin.role === "super_admin";
                  return (
                    <div className="border rounded-3 p-3 mb-3" key={admin.id}>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <div className="fw-semibold">{admin.name}</div>
                          <div className="small text-muted">{admin.email}</div>
                        </div>
                        <span
                          className={`badge ${admin.is_active ? "bg-success" : "bg-secondary"}`}
                        >
                          {admin.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div className="small mb-2">
                        <span className="text-muted">Role:</span>{" "}
                        {isSuper ? "Super Admin" : "Admin"}
                      </div>

                      <div className="mb-3">
                        {isSuper ? (
                          <span className="small">All access</span>
                        ) : isEditing ? (
                          <PermissionBoxes
                            value={editPerms}
                            idPrefix={`m-edit-${admin.id}`}
                            onToggle={(key) =>
                              setEditPerms(toggleIn(editPerms, key))
                            }
                          />
                        ) : (
                          summary(admin)
                        )}
                      </div>

                      {!isSuper && (
                        <div className="d-flex flex-wrap gap-2">
                          {isEditing ? (
                            <>
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() => saveEdit(admin)}
                              >
                                Save
                              </button>
                              <button
                                className="btn btn-sm btn-outline-secondary"
                                onClick={cancelEdit}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => startEdit(admin)}
                            >
                              Edit access
                            </button>
                          )}
                          <button
                            className="btn btn-sm btn-outline-warning"
                            onClick={() => toggleActive(admin)}
                          >
                            {admin.is_active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => removeAdmin(admin)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminUsers;
