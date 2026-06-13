import { API_PATHS } from "../constants/apiPaths";
import { request } from "../utils/request";
import type { InventoryItem, InventoryPlan, InventoryReport } from "../types/inventory";

export const inventoryApi = {
  listPlans: (status = "") =>
    request<InventoryPlan[]>(`${API_PATHS.inventory.plans}?status=${encodeURIComponent(status)}`),

  getPlanDetail: (id: string) =>
    request<InventoryPlan & { items: InventoryItem[] }>(`${API_PATHS.inventory.plans}/${id}`),

  createPlan: (payload: Partial<InventoryPlan>) =>
    request<InventoryPlan>(API_PATHS.inventory.plans, { method: "POST", body: JSON.stringify(payload) }),

  submitPlan: (id: string) =>
    request<InventoryPlan>(`${API_PATHS.inventory.plans}/${id}/submit`, { method: "PATCH" }),

  approvePlan: (id: string, approved = true, rejectReason = "") =>
    request<InventoryPlan>(`${API_PATHS.inventory.plans}/${id}/approve`, {
      method: "PATCH",
      body: JSON.stringify({ approved, rejectReason })
    }),

  startInventory: (id: string) =>
    request<InventoryPlan & { items: InventoryItem[] }>(`${API_PATHS.inventory.plans}/${id}/start`, { method: "PATCH" }),

  getPlanItems: (planId: string) =>
    request<InventoryItem[]>(`${API_PATHS.inventory.plans}/${planId}/items`),

  addSurplusItem: (planId: string, data: Partial<InventoryItem> & { name?: string; equipmentNo?: string; location?: string; purchasePrice?: number }) =>
    request<InventoryItem>(`${API_PATHS.inventory.plans}/${planId}/surplus`, {
      method: "POST",
      body: JSON.stringify(data)
    }),

  deleteSurplusItem: (itemId: string) =>
    request<{ success: boolean }>(`/inventory/items/${itemId}`, { method: "DELETE" }),

  checkItem: (itemId: string, data: Partial<InventoryItem>) =>
    request<InventoryItem>(`/inventory/items/${itemId}`, { method: "PATCH", body: JSON.stringify(data) }),

  completeInventory: (id: string) =>
    request<InventoryPlan>(`${API_PATHS.inventory.plans}/${id}/complete`, { method: "PATCH" }),

  getReport: (planId: string) =>
    request<InventoryReport>(`${API_PATHS.inventory.plans}/${planId}/report`),

  getLocations: () =>
    request<string[]>(API_PATHS.inventory.locations)
};
