// Central API client. Every backend call goes through here.
// Set VITE_API_URL in a .env file (e.g. VITE_API_URL=http://localhost:5000/api).
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const { body, headers, ...rest } = options;
  const isFormData = body instanceof FormData;

  // Attach the admin login token if one is saved
  const token = localStorage.getItem("adminToken");
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    body: isFormData || body === undefined ? body : JSON.stringify(body),
    headers: isFormData
      ? { ...headers, ...authHeader }
      : { "Content-Type": "application/json", ...headers, ...authHeader },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }

  return data;
}

/* ---------- Public ---------- */

export function getProperties(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/properties${query ? `?${query}` : ""}`);
}

export function getPropertyByCode(code) {
  return request(`/properties/${encodeURIComponent(code)}`);
}

export function createEnquiry(payload) {
  return request("/enquiries", { method: "POST", body: payload });
}

export function getPublicContent() {
  return request("/content").then((data) => data.content || {});
}

export function getHeroSlides() {
  return request("/hero").then((data) => data.slides || []);
}

export function getContactSettings() {
  return request("/contact").then((data) => data.settings || {});
}

export function getPublicAbout() {
  return request("/about");
}

/* ---------- Admin: properties ---------- */

export function getAdminProperties() {
  return request("/admin/properties");
}

export function getAdminPropertyById(id) {
  return request(`/admin/properties/${id}`);
}

export function createProperty(formData, token) {
  return request("/admin/properties", {
    method: "POST",
    body: formData,
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updateProperty(id, propertyData) {
  return request(`/admin/properties/${id}`, {
    method: "PUT",
    body: propertyData,
  });
}

export function deleteProperty(id, token) {
  return request(`/admin/properties/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function updatePropertyStatus(id, status, token) {
  return request(`/admin/properties/${id}/status`, {
    method: "PATCH",
    body: { status },
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function uploadAdminPropertyImages(id, files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));

  return request(`/admin/properties/${id}/images`, {
    method: "POST",
    body: formData,
  });
}

export function getAdminMedia(id) {
  return request(`/admin/properties/${id}/media`);
}

export function uploadAdminPropertyVideos(id, files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("videos", file));

  return request(`/admin/properties/${id}/videos`, {
    method: "POST",
    body: formData,
  });
}

export function addAdminVideoLink(id, url) {
  return request(`/admin/properties/${id}/video-links`, {
    method: "POST",
    body: { url },
  });
}

export function deleteAdminImage(id, imageId) {
  return request(`/admin/properties/${id}/images/${imageId}`, {
    method: "DELETE",
  });
}

export function deleteAdminVideo(id, videoId) {
  return request(`/admin/properties/${id}/videos/${videoId}`, {
    method: "DELETE",
  });
}

export function updatePropertyOrder(id, displayOrder) {
  return request(`/admin/properties/${id}/order`, {
    method: "PATCH",
    body: { displayOrder },
  });
}

export function updatePropertyFeatured(id, featured) {
  return request(`/admin/properties/${id}/featured`, {
    method: "PATCH",
    body: { featured },
  });
}

export function updateAdminTags(id, tags) {
  return request(`/admin/properties/${id}/tags`, {
    method: "PUT",
    body: { tags },
  });
}

/* ---------- Admin: login and password ---------- */

export function loginAdmin(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function forgotPassword(email) {
  return request("/auth/forgot-password", { method: "POST", body: { email } });
}

export function resetPassword(token, password) {
  return request("/auth/reset-password", { method: "POST", body: { token, password } });
}

/* ---------- Admin: enquiries ---------- */

export function getAdminEnquiries(page = 1, limit = 10) {
  return request(`/enquiries/admin?page=${page}&limit=${limit}`);
}

export function updateAdminEnquiryStatus(id, status) {
  return request(`/enquiries/admin/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function createAdminEnquiry(data) {
  return request("/enquiries/admin", { method: "POST", body: data });
}

export function deleteAdminEnquiry(id) {
  return request(`/enquiries/admin/${id}`, { method: "DELETE" });
}

export function addAdminEnquiryNote(enquiryId, note) {
  return request(`/enquiries/admin/${enquiryId}/notes`, { method: "POST", body: { note } });
}

export function editAdminEnquiryNote(noteId, note) {
  return request(`/enquiries/admin/notes/${noteId}`, { method: "PATCH", body: { note } });
}

/* ---------- Admin: users, settings and audit ---------- */

export function getAdminUsers() {
  return request("/admin/users");
}

export function createAdminUser(data) {
  return request("/admin/users", { method: "POST", body: data });
}

export function updateAdminPermissions(id, permissions) {
  return request(`/admin/users/${id}/permissions`, {
    method: "PATCH",
    body: { permissions },
  });
}

export function setAdminActive(id, active) {
  return request(`/admin/users/${id}/active`, {
    method: "PATCH",
    body: { active },
  });
}

export function deleteAdminUser(id) {
  return request(`/admin/users/${id}`, { method: "DELETE" });
}

export function getAdminSettings() {
  return request("/admin/settings");
}

export function saveAdminSettings(settings) {
  return request("/admin/settings", {
    method: "PUT",
    body: { settings },
  });
}

export function getAuditLogs({ page = 1, limit = 10, entity = "", role = "" } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (entity) params.set("entity", entity);
  if (role) params.set("role", role);
  return request(`/admin/audit-logs?${params.toString()}`);
}

/* ---------- Admin: page content, hero slides and About ---------- */

export function getAdminContent() {
  return request("/admin/site-content/content");
}

export function saveAdminContent(content) {
  return request("/admin/site-content/content", { method: "PUT", body: { content } });
}

export function getAdminHeroSlides() {
  return request("/admin/site-content/hero");
}

export function addHeroSlide(formData) {
  return request("/admin/site-content/hero", { method: "POST", body: formData });
}

export function updateHeroSlide(id, data) {
  return request(`/admin/site-content/hero/${id}`, { method: "PATCH", body: data });
}

export function saveHeroOrder(ids) {
  return request("/admin/site-content/hero-order", { method: "PUT", body: { ids } });
}

export function deleteHeroSlide(id) {
  return request(`/admin/site-content/hero/${id}`, { method: "DELETE" });
}

export function getAdminAbout() {
  return request("/admin/about");
}

export function addAboutBlockApi(data) {
  return request("/admin/about/blocks", { method: "POST", body: data });
}

export function updateAboutBlockApi(id, data) {
  return request(`/admin/about/blocks/${id}`, { method: "PATCH", body: data });
}

export function deleteAboutBlockApi(id) {
  return request(`/admin/about/blocks/${id}`, { method: "DELETE" });
}

export function uploadAboutImageApi(file, caption = "") {
  const form = new FormData();
  form.append("file", file);
  form.append("caption", caption);
  return request("/admin/about/images", { method: "POST", body: form });
}

export function updateAboutImageApi(id, data) {
  return request(`/admin/about/images/${id}`, { method: "PATCH", body: data });
}

export function deleteAboutImageApi(id) {
  return request(`/admin/about/images/${id}`, { method: "DELETE" });
}

export function saveAboutOrderApi(table, ids) {
  return request("/admin/about/order", { method: "PUT", body: { table, ids } });
}

export function setAdminUserPassword(id, password) {
  return request(`/admin/users/${id}/password`, { method: "PATCH", body: { password } });
}

export function getPropertyMap(id) {
  return request(`/property-map/${id}`);
}

export function getAdminPropertyMap(id) {
  return request(`/admin/property-map/${id}`);
}

export function saveAdminPropertyMap(id, mapUrl) {
  return request(`/admin/property-map/${id}`, { method: "PUT", body: { mapUrl } });
}

export function getPropertyInfo(id) {
  return request(`/property-info/${id}`).then((d) => d.info || []);
}

export function saveAdminPropertyInfo(id, info) {
  return request(`/admin/property-info/${id}`, { method: "PUT", body: { info } });
}