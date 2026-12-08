import { loginAdmin } from "../../services/propertyService";

// Calls the backend, then saves the token and user
export async function login(email, password) {
  const data = await loginAdmin(email, password);

  localStorage.setItem("adminToken", data.token);
  localStorage.setItem("adminUser", JSON.stringify(data.user));

  return true;
}

// Get logged-in admin
export function getCurrentUser() {
  const user = localStorage.getItem("adminUser");
  return user ? JSON.parse(user) : null;
}

// Logout clears both the token and the user
export function logout() {
  localStorage.removeItem("adminUser");
  localStorage.removeItem("adminToken");
}