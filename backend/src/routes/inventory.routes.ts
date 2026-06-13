import { inventoryController } from "../controllers/inventory.controller.ts";

export function inventoryRoutes(
  method: string,
  path: string,
  query: URLSearchParams,
  user: never,
  body: Record<string, unknown>
) {
  const pathParts = path.split("/").filter(Boolean);
  const isInventoryPath = path.startsWith("/api/inventory/");

  if (!isInventoryPath) return undefined;

  if (method === "GET" && path === "/api/inventory/plans") return inventoryController.listPlans(query);
  if (method === "GET" && path === "/api/inventory/locations") return inventoryController.getLocations();
  if (method === "POST" && path === "/api/inventory/plans") return inventoryController.createPlan(user, body);

  if (pathParts.length >= 5 && pathParts[3] === "plans") {
    const planId = pathParts[4];
    const subPath = pathParts.length > 5 ? pathParts.slice(5).join("/") : "";

    if (method === "PATCH" && subPath === "submit") {
      return inventoryController.submitPlan(user, planId);
    }
    if (method === "PATCH" && subPath === "approve") {
      return inventoryController.approvePlan(user, planId, body.approved !== false, String(body.rejectReason ?? ""));
    }
    if (method === "PATCH" && subPath === "start") {
      return inventoryController.startInventory(user, planId);
    }
    if (method === "PATCH" && subPath === "complete") {
      return inventoryController.completeInventory(user, planId);
    }
    if (method === "GET" && subPath === "items") {
      return inventoryController.getPlanItems(planId);
    }
    if (method === "GET" && subPath === "report") {
      return inventoryController.getReport(planId);
    }
    if (method === "POST" && subPath === "surplus") {
      return inventoryController.addSurplusItem(user, planId, body);
    }
    if (method === "GET" && subPath === "") {
      return inventoryController.getPlanDetail(planId);
    }
  }

  if (method === "PATCH" && pathParts.length >= 5 && pathParts[3] === "items") {
    const itemId = pathParts[4];
    if (itemId) return inventoryController.checkItem(user, itemId, body);
  }

  if (method === "DELETE" && pathParts.length >= 5 && pathParts[3] === "items") {
    const itemId = pathParts[4];
    if (itemId) return inventoryController.deleteSurplusItem(user, itemId);
  }

  return undefined;
}
