import type { User } from "../types/interfaces.ts";
import { inventoryService } from "../services/inventory.service.ts";
import { auditLogMiddleware } from "../middlewares/auditLog.middleware.ts";
import { rbacMiddleware } from "../middlewares/rbac.middleware.ts";

export const inventoryController = {
  listPlans(query: URLSearchParams) {
    return inventoryService.listPlans(query.get("status") ?? "");
  },

  getPlanDetail(id: string) {
    return inventoryService.getPlanDetail(id);
  },

  createPlan(user: User, body: Record<string, unknown>) {
    rbacMiddleware(user, ["Admin", "LabManager"]);
    const plan = inventoryService.createPlan(user, body);
    auditLogMiddleware(user, "CREATE_INVENTORY_PLAN", "InventoryPlan", plan.id);
    return plan;
  },

  submitPlan(user: User, id: string) {
    rbacMiddleware(user, ["Admin", "LabManager"]);
    const plan = inventoryService.submitPlan(user, id);
    auditLogMiddleware(user, "SUBMIT_INVENTORY_PLAN", "InventoryPlan", plan.id);
    return plan;
  },

  approvePlan(user: User, id: string, approved: boolean, rejectReason = "") {
    rbacMiddleware(user, ["Admin", "LabManager"]);
    const plan = inventoryService.approvePlan(user, id, approved, rejectReason);
    auditLogMiddleware(
      user,
      approved ? "APPROVE_INVENTORY_PLAN" : "REJECT_INVENTORY_PLAN",
      "InventoryPlan",
      plan.id
    );
    return plan;
  },

  startInventory(user: User, id: string) {
    rbacMiddleware(user, ["Admin", "LabManager", "Researcher"]);
    const result = inventoryService.startInventory(user, id);
    auditLogMiddleware(user, "START_INVENTORY", "InventoryPlan", id);
    return result;
  },

  getPlanItems(planId: string) {
    return inventoryService.getPlanItems(planId);
  },

  addSurplusItem(user: User, planId: string, body: Record<string, unknown>) {
    rbacMiddleware(user, ["Admin", "LabManager", "Researcher"]);
    const item = inventoryService.addSurplusItem(user, planId, body);
    auditLogMiddleware(user, "ADD_SURPLUS_ITEM", "InventoryItem", item.id);
    return item;
  },

  deleteSurplusItem(user: User, itemId: string) {
    rbacMiddleware(user, ["Admin", "LabManager"]);
    const result = inventoryService.deleteSurplusItem(user, itemId);
    auditLogMiddleware(user, "DELETE_SURPLUS_ITEM", "InventoryItem", itemId);
    return result;
  },

  checkItem(user: User, itemId: string, body: Record<string, unknown>) {
    rbacMiddleware(user, ["Admin", "LabManager", "Researcher"]);
    const item = inventoryService.checkItem(user, itemId, body);
    auditLogMiddleware(user, "CHECK_INVENTORY_ITEM", "InventoryItem", itemId);
    return item;
  },

  completeInventory(user: User, id: string) {
    rbacMiddleware(user, ["Admin", "LabManager"]);
    const plan = inventoryService.completeInventory(user, id);
    auditLogMiddleware(user, "COMPLETE_INVENTORY", "InventoryPlan", plan.id);
    return plan;
  },

  getReport(planId: string) {
    return inventoryService.getReport(planId);
  },

  getLocations() {
    return inventoryService.getLocations();
  }
};
