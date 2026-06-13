export const API_PATHS = {
  dashboard: "/dashboard",
  equipment: "/equipment",
  categories: "/categories",
  borrow: "/borrow",
  maintenance: "/maintenance",
  reservations: "/reservations",
  auditLogs: "/audit-logs",
  inventory: {
    plans: "/inventory/plans",
    locations: "/inventory/locations"
  }
} as const;
