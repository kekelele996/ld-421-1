import { strict as assert } from "node:assert";
import { dashboardService } from "../src/services/dashboard.service.ts";
import { equipmentRoutes } from "../src/routes/equipment.routes.ts";
import { borrowRoutes } from "../src/routes/borrow.routes.ts";
import { reservationRoutes } from "../src/routes/reservation.routes.ts";
import { maintenanceRoutes } from "../src/routes/maintenance.routes.ts";
import { categoryRoutes } from "../src/routes/category.routes.ts";
import { inventoryRoutes } from "../src/routes/inventory.routes.ts";
import { auditLogs } from "../src/database/seeds/seed.ts";

const manager = { id: "u-manager", name: "实验室经理 林", role: "LabManager" };
const query = new URLSearchParams();

const dashboard = dashboardService.summary();
assert.equal(dashboard.stats.totalEquipment >= 3, true);

const categories = categoryRoutes("GET", "/api/categories");
assert.equal(Array.isArray(categories), true);

const equipment = equipmentRoutes("GET", "/api/equipment", query, manager, {});
assert.equal(equipment.length >= 3, true);

const newEquipment = equipmentRoutes("POST", "/api/equipment", query, manager, {
  name: "烟雾测试设备",
  equipmentNo: "LAB-SMOKE-001",
  purchasePrice: 1000
});
assert.equal(newEquipment.name, "烟雾测试设备");

const borrow = borrowRoutes("POST", "/api/borrow", query, manager, {
  equipmentId: equipment[0].id,
  purpose: "smoke borrow"
});
assert.equal(borrow.status, "Pending");

const approvedBorrow = borrowRoutes("PATCH", `/api/borrow/${borrow.id}/approve`, query, manager, { approved: true });
assert.equal(approvedBorrow.status, "Approved");

const returnedBorrow = borrowRoutes("PATCH", `/api/borrow/${borrow.id}/return`, query, manager, { condition: "Good" });
assert.equal(returnedBorrow.status, "Returned");

const reservation = reservationRoutes("POST", "/api/reservations", query, manager, {
  equipmentId: equipment[0].id,
  startsAt: "2026-06-16T09:00:00+08:00",
  endsAt: "2026-06-16T11:00:00+08:00"
});
assert.equal(reservation.status, "Pending");

const maintenance = maintenanceRoutes("POST", "/api/maintenance", query, manager, {
  equipmentId: equipment[0].id,
  type: "Cleaning",
  content: "smoke maintenance"
});
assert.equal(maintenance.result, "Pass");

const locations = inventoryRoutes("GET", "/api/inventory/locations", query, manager, {});
assert.equal(Array.isArray(locations), true);
assert.equal(locations.length >= 1, true);

const inventoryPlans = inventoryRoutes("GET", "/api/inventory/plans", query, manager, {});
assert.equal(Array.isArray(inventoryPlans), true);
assert.equal(inventoryPlans.length >= 1, true);

const newPlan = inventoryRoutes("POST", "/api/inventory/plans", query, manager, {
  name: "烟雾测试盘点计划",
  description: "测试创建盘点计划",
  locationFilter: "理科楼"
});
assert.equal(newPlan.name, "烟雾测试盘点计划");
assert.equal(newPlan.status, "Draft");

const submittedPlan = inventoryRoutes("PATCH", `/api/inventory/plans/${newPlan.id}/submit`, query, manager, {});
assert.equal(submittedPlan.status, "Pending");

const approvedPlan = inventoryRoutes("PATCH", `/api/inventory/plans/${newPlan.id}/approve`, query, manager, { approved: true });
assert.equal(approvedPlan.status, "Approved");

const startedPlan = inventoryRoutes("PATCH", `/api/inventory/plans/${newPlan.id}/start`, query, manager, {});
assert.equal(startedPlan.status, "InProgress");
assert.equal(startedPlan.items.length >= 1, true);

const firstItem = startedPlan.items[0];
const checkedItem = inventoryRoutes("PATCH", `/api/inventory/items/${firstItem.id}`, query, manager, {
  actualExists: true,
  actualLocation: firstItem.expectedLocation,
  actualStatus: firstItem.expectedStatus,
  remark: "烟雾测试盘点"
});
assert.equal(checkedItem.actualExists, true);
assert.equal(checkedItem.differenceType, "None");

const surplusItem = inventoryRoutes("POST", `/api/inventory/plans/${newPlan.id}/surplus`, query, manager, {
  name: "烟雾测试盘盈设备",
  equipmentNo: "TEST-SURPLUS-001",
  location: "测试位置-储物架",
  status: "Available",
  purchasePrice: 5000,
  remark: "烟雾测试盘盈"
});
assert.equal(surplusItem.isSurplus, true);
assert.equal(surplusItem.differenceType, "Surplus");
assert.equal(surplusItem.actualName, "烟雾测试盘盈设备");

const deleted = inventoryRoutes("DELETE", `/api/inventory/items/${surplusItem.id}`, query, manager, {});
assert.equal(deleted.success, true);

const report = inventoryRoutes("GET", `/api/inventory/plans/inv-001/report`, query, manager, {});
assert.equal(report.planId, "inv-001");
assert.equal(report.totalCount >= 1, true);
assert.equal("matchedCount" in report, true);
assert.equal("deficitCount" in report, true);
assert.equal("mismatchCount" in report, true);
assert.equal("surplusCount" in report, true);
assert.equal("bookCount" in report, true);
assert.equal("totalBookValue" in report, true);
assert.equal("totalActualValue" in report, true);
assert.equal("deficitValue" in report, true);
assert.equal("surplusValue" in report, true);
assert.equal("netDifferenceValue" in report, true);
assert.equal(report.surplusCount >= 1, true);
assert.equal(report.deficitCount >= 1, true);

const itemsRes = inventoryRoutes("GET", `/api/inventory/plans/inv-001/items`, query, manager, {});
assert.equal(Array.isArray(itemsRes), true);
assert.equal(itemsRes.length >= 1, true);

assert.equal(auditLogs.length >= 10, true);

console.log("ld-421 backend route smoke passed");
