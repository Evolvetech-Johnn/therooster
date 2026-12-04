export const STAFF_ROLES = ["admin", "attendant"];

export const isStaff = (user) => STAFF_ROLES.includes(user?.role);

export const getHomePath = (user) => {
  if (user?.role === "admin") return "/admin";
  if (user?.role === "attendant") return "/admin/pedidos";
  return "/";
};
