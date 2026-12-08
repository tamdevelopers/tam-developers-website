import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminProperties } from "../../services/propertyService";

function Dashboard() {
  const [counts, setCounts] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const data = await getAdminProperties();
        const list = data.properties || [];

        setCounts({
          total: list.length,
          approved: list.filter((p) => p.status === "approved").length,
          pending: list.filter((p) => p.status === "pending").length,
          rejected: list.filter((p) => p.status === "rejected").length,
        });
      } catch (err) {
        setError(err.message || "Failed to load dashboard counts.");
      }
    };

    fetchCounts();
  }, []);

  const stats = [
    { title: "Total Properties", count: counts.total, icon: "bi-houses", color: "primary" },
    { title: "Approved Properties", count: counts.approved, icon: "bi-check-circle", color: "success" },
    { title: "Pending Properties", count: counts.pending, icon: "bi-clock-history", color: "warning" },
    { title: "Rejected Properties", count: counts.rejected, icon: "bi-x-circle", color: "danger" },
  ];

  return (
    <div className="container-fluid">

      <div className="mb-4">
        <h2 className="fw-bold">Dashboard</h2>
        <p className="text-muted">
          Welcome to your Real Estate Admin Panel.
          Manage your property listings here.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Statistics */}
      <div className="row g-4 mb-4">
        {stats.map((item, index) => (
          <div className="col-md-6 col-xl-3" key={index}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center justify-content-between">

                <div>
                  <p className="text-muted mb-2">{item.title}</p>
                  <h3 className="fw-bold mb-0">{item.count}</h3>
                </div>

                <div className={`bg-${item.color}-subtle text-${item.color} rounded p-3`}>
                  <i className={`bi ${item.icon} fs-3`}></i>
                </div>

              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <h4 className="fw-bold mb-3">Quick Actions</h4>

      <div className="row g-4">

        <div className="col-md-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <i className="bi bi-plus-circle text-primary fs-1"></i>
              <h5 className="mt-3">Add Property</h5>
              <p className="text-muted">
                Add a new property with images, videos and details.
              </p>
              <Link to="/admin/add-property" className="btn btn-primary">
                Add Property
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <i className="bi bi-houses text-success fs-1"></i>
              <h5 className="mt-3">Manage Properties</h5>
              <p className="text-muted">
                View, edit and delete existing properties.
              </p>
              <Link to="/admin/properties" className="btn btn-success">
                Manage Properties
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <i className="bi bi-clock-history text-warning fs-1"></i>
              <h5 className="mt-3">Pending Properties</h5>
              <p className="text-muted">
                Review submitted properties and approve or reject them.
              </p>
              <Link to="/admin/pending" className="btn btn-warning">
                View Pending
              </Link>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

export default Dashboard;<s></s>