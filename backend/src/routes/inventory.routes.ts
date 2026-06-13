import { inventoryController } from "../controllers/inventory.controller.ts";

export function inventoryRoutes(
  method: string,
  path: string,
  query: URLSearchParams,
  user: never,
  body: Record<string, unknown>
) {
  if (method === "GET" && path === "/api/inventory/plans") return inventoryController.listPlans(query);
  if (method === "GET" && path === "/api/inventory/locations") return inventoryController.getLocations();
  if (method === "POST" && path === "/api/inventory/plans") return inventoryController.createPlan(user, body);
  if (method === "GET" && path.startsWith("/api/inventory/plans/")) {
    const id = path.split("/").at(-1) ?? "";
    if (id !== "plans") return inventoryController.getPlanDetail(id);
  }
  if (method === "PATCH" && path.endsWith("/submit")) {
    return inventoryController.submitPlan(user, path.split("/").at(-2) ?? "");
  }
  if (method === "PATCH" && path.endsWith("/approve")) {
    const id = path.split("/").at(-2) ?? "";
    return inventoryController.approvePlan(user, id, body.approved !== false, String(body.rejectReason ?? ""));
  }
  if (method === "PATCH" && path.endsWith("/start")) {
    return inventoryController.startInventory(user, path.split("/").at(-2) ?? "");
  }
  if (method === "PATCH" && path.endsWith("/complete")) {
    return inventoryController.completeInventory(user, path.split("/").at(-2) ?? "");
  }
  if (method === "GET" && path.endsWith("/items")) {
    return inventoryController.getPlanItems(path.split("/").at(-2) ?? "");
  }
  if (method === "GET" && path.endsWith("/report")) {
    return inventoryController.getReport(path.split("/").at(-2) ?? "");
  }
  if (method === "PATCH" && path.startsWith("/api/inventory/items/")) {
    const id = path.split("/").at(-1) ?? "";
    if (id && id !== "items") return inventoryController.checkItem(user, id, body);
  }
  return undefined;
}
