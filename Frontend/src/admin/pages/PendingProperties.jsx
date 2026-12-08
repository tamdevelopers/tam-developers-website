import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminProperties, updatePropertyStatus } from "../../services/propertyService";
import { useDialog } from "../components/ConfirmDialog";

const imageUrl = (path) =>
  path && path.startsWith("/uploads") ? `http://localhost:5000${path}` : path;

function PendingProperties() {
  const { confirm, notify } = useDialog();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadPending = async () => {
    const data = await getAdminProperties();
    setProperties((data.properties || []).filter((p) => p.status === "pending"));
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        await loadPending();
      } catch (err) {
        setError(err.message || "Failed to load pending properties.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const changeStatus = async (property, status) => {
    try {
      setBusyId(property.id);
      await updatePropertyStatus(property.id, status, "");
      setProperties((previous) => previous.filter((p) => p.id !== property.id));
      notify(
        status === "approved"
          ? `"${property.name}" is approved and now visible on the website.`
          : `"${property.name}" has been rejected.`,
        { title: status === "approved" ? "Approved" : "Rejected" },
      );
    } catch (err) {
      notify(err.message || "Failed to update the property.", { title: "Error" });
    } finally {
      setBusyId(null);
    }
  };

  const approve = async (property) => {
    const ok = await confirm(`Approve "${property.name}" and publish it on the website?`, {
      title: "Approve property",
      okText: "Yes, approve",
    });
    if (ok) changeStatus(property, "approved");
  };

  const reject = async (property) => {
    const ok = await confirm(`Reject "${property.name}"? It will not be shown on the website.`, {
      title: "Reject property",
      okText: "Yes, reject",
      danger: true,
    });
    if (ok) changeStatus(property, "rejected");
  };

  return (
    <div className="container-fluid">
      <div className="mb-4">
        <h2 className="fw-bold">Pending Properties</h2>
        <p className="text-muted">Review new listings. Approve to publish them, or reject them.</p>
      </div>

      {loading && <p>Loading pending properties...</p>}
      {error && <div className="alert alert-danger">{error}</div>}

      {!loading && !error && properties.length === 0 && (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center text-muted py-5">No pending properties.</div>
        </div>
      )}

      {!loading && !error && properties.length > 0 && (
        <div className="row g-3">
          {properties.map((property) => (
            <div className="col-12 col-md-6 col-xl-4" key={property.id}>
              <div className="card h-100 border-0 shadow-sm">
                {property.image && (
                  <img
                    src={imageUrl(property.image)}
                    alt={property.name}
                    style={{ width: "100%", height: 170, objectFit: "cover" }}
                  />
                )}
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-1">
                    <h6 className="fw-bold mb-0">{property.name}</h6>
                    <span className="badge bg-warning text-dark">Pending</span>
                  </div>
                  <div className="small text-muted mb-2">
                    {property.propertyId} · {property.location}
                  </div>
                  <div className="small mb-3">
                    ₹{Number(property.price || 0).toLocaleString("en-IN")}
                    {property.priceUnit === "per_sqft" && <span className="text-muted"> / sq.ft</span>}
                    {" · "}
                    {property.propertyType}
                  </div>

                  <div className="d-flex gap-2 flex-wrap">
                    <button
                      className="btn btn-sm btn-success"
                      disabled={busyId === property.id}
                      onClick={() => approve(property)}
                    >
                      {busyId === property.id ? "Working..." : "Approve"}
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      disabled={busyId === property.id}
                      onClick={() => reject(property)}
                    >
                      Reject
                    </button>
                    <Link
                      to={`/admin/edit-property/${property.id}`}
                      className="btn btn-sm btn-outline-secondary ms-auto"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PendingProperties;