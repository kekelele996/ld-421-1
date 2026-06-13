import { equipment, inventoryItems, inventoryPlans } from "../database/seeds/seed.ts";
import { AssetStatus, InventoryDifferenceType, InventoryPlanStatus } from "../types/enums.ts";
import type { InventoryItem, InventoryPlan, InventoryReport, User } from "../types/interfaces.ts";
import { ApiError } from "../utils/response.ts";

export const inventoryService = {
  listPlans(status = "") {
    return inventoryPlans
      .filter((plan) => !status || plan.status === status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getPlanDetail(id: string) {
    const plan = inventoryPlans.find((p) => p.id === id);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");
    const items = inventoryItems.filter((item) => item.planId === id);
    return { ...plan, items };
  },

  createPlan(user: User, input: Partial<InventoryPlan>) {
    const plan: InventoryPlan = {
      id: `inv-${Date.now()}`,
      name: input.name ?? "新盘点计划",
      description: input.description ?? "",
      locationFilter: input.locationFilter ?? "",
      status: InventoryPlanStatus.Draft,
      creatorId: user.id,
      createdAt: new Date().toISOString()
    };
    inventoryPlans.unshift(plan);
    return plan;
  },

  submitPlan(user: User, id: string) {
    const plan = inventoryPlans.find((p) => p.id === id);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");
    if (plan.status !== InventoryPlanStatus.Draft) {
      throw new ApiError(400, "INVALID_STATUS", "只能提交草稿状态的计划");
    }
    plan.status = InventoryPlanStatus.Pending;
    return plan;
  },

  approvePlan(user: User, id: string, approved: boolean, rejectReason = "") {
    const plan = inventoryPlans.find((p) => p.id === id);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");
    if (plan.status !== InventoryPlanStatus.Pending) {
      throw new ApiError(400, "INVALID_STATUS", "只能审批待审核状态的计划");
    }
    plan.approverId = user.id;
    plan.approvedAt = new Date().toISOString();
    if (approved) {
      plan.status = InventoryPlanStatus.Approved;
    } else {
      plan.status = InventoryPlanStatus.Rejected;
      plan.rejectReason = rejectReason;
    }
    return plan;
  },

  startInventory(user: User, id: string) {
    const plan = inventoryPlans.find((p) => p.id === id);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");
    if (plan.status !== InventoryPlanStatus.Approved) {
      throw new ApiError(400, "INVALID_STATUS", "只能开始已审批的计划");
    }

    const existingItems = inventoryItems.filter((item) => item.planId === id);
    if (existingItems.length === 0) {
      const filteredEquipment = equipment.filter(
        (eq) => !plan.locationFilter || eq.location.includes(plan.locationFilter)
      );
      if (filteredEquipment.length === 0) {
        throw new ApiError(400, "NO_EQUIPMENT", "筛选条件下无设备可盘点");
      }
      filteredEquipment.forEach((eq, index) => {
        const item: InventoryItem = {
          id: `item-${Date.now()}-${index}`,
          planId: id,
          equipmentId: eq.id,
          expectedName: eq.name,
          expectedEquipmentNo: eq.equipmentNo,
          expectedLocation: eq.location,
          expectedStatus: eq.status,
          expectedPurchasePrice: eq.purchasePrice,
          actualExists: null,
          actualLocation: null,
          actualStatus: null,
          differenceType: null,
          remark: null,
          checkedAt: null,
          checkerId: null
        };
        inventoryItems.push(item);
      });
    }

    plan.status = InventoryPlanStatus.InProgress;
    plan.startedAt = new Date().toISOString();
    return { ...plan, items: inventoryItems.filter((item) => item.planId === id) };
  },

  getPlanItems(planId: string) {
    const plan = inventoryPlans.find((p) => p.id === planId);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");
    return inventoryItems.filter((item) => item.planId === planId);
  },

  checkItem(user: User, itemId: string, data: Partial<InventoryItem>) {
    const item = inventoryItems.find((i) => i.id === itemId);
    if (!item) throw new ApiError(404, "INVENTORY_ITEM_NOT_FOUND", "盘点项不存在");
    const plan = inventoryPlans.find((p) => p.id === item.planId);
    if (!plan || plan.status !== InventoryPlanStatus.InProgress) {
      throw new ApiError(400, "INVALID_PLAN_STATUS", "盘点计划未在进行中");
    }

    if (data.actualExists === false) {
      item.actualExists = false;
      item.actualLocation = null;
      item.actualStatus = null;
      item.differenceType = InventoryDifferenceType.Deficit;
    } else if (data.actualExists === true) {
      item.actualExists = true;
      item.actualLocation = data.actualLocation ?? item.expectedLocation;
      item.actualStatus = (data.actualStatus as typeof AssetStatus[keyof typeof AssetStatus]) ?? item.expectedStatus;

      const locationMismatch = item.actualLocation !== item.expectedLocation;
      const statusMismatch = item.actualStatus !== item.expectedStatus;

      if (locationMismatch || statusMismatch) {
        item.differenceType = InventoryDifferenceType.Mismatch;
      } else {
        item.differenceType = InventoryDifferenceType.None;
      }
    }

    item.remark = data.remark ?? item.remark;
    item.checkedAt = new Date().toISOString();
    item.checkerId = user.id;

    return item;
  },

  completeInventory(user: User, id: string) {
    const plan = inventoryPlans.find((p) => p.id === id);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");
    if (plan.status !== InventoryPlanStatus.InProgress) {
      throw new ApiError(400, "INVALID_STATUS", "只能完成进行中的盘点");
    }

    const items = inventoryItems.filter((item) => item.planId === id);
    const unchecked = items.filter((item) => item.checkedAt === null);
    if (unchecked.length > 0) {
      throw new ApiError(400, "UNCHECKED_ITEMS", `还有 ${unchecked.length} 项未盘点，请完成所有项后再提交`);
    }

    plan.status = InventoryPlanStatus.Completed;
    plan.completedAt = new Date().toISOString();
    return plan;
  },

  getReport(planId: string): InventoryReport {
    const plan = inventoryPlans.find((p) => p.id === planId);
    if (!plan) throw new ApiError(404, "INVENTORY_PLAN_NOT_FOUND", "盘点计划不存在");

    const items = inventoryItems.filter((item) => item.planId === planId);
    const checkedItems = items.filter((item) => item.checkedAt !== null);

    const matchedCount = items.filter((item) => item.differenceType === InventoryDifferenceType.None).length;
    const surplusCount = items.filter((item) => item.differenceType === InventoryDifferenceType.Surplus).length;
    const deficitCount = items.filter((item) => item.differenceType === InventoryDifferenceType.Deficit).length;
    const mismatchCount = items.filter((item) => item.differenceType === InventoryDifferenceType.Mismatch).length;

    const totalValue = items.reduce((sum, item) => sum + item.expectedPurchasePrice, 0);
    const differenceValue = items
      .filter((item) => item.differenceType === InventoryDifferenceType.Deficit)
      .reduce((sum, item) => sum + item.expectedPurchasePrice, 0);

    return {
      planId: plan.id,
      planName: plan.name,
      totalCount: items.length,
      checkedCount: checkedItems.length,
      matchedCount,
      surplusCount,
      deficitCount,
      mismatchCount,
      totalValue,
      differenceValue,
      items,
      generatedAt: new Date().toISOString()
    };
  },

  getLocations() {
    const locationSet = new Set(equipment.map((eq) => eq.location.split("-")[0]).filter(Boolean));
    return Array.from(locationSet);
  }
};
