import type { AssetStatusValue, BorrowStatusValue, InventoryDifferenceTypeValue, InventoryPlanStatusValue, MaintenanceTypeValue, ReturnConditionValue, UserRole } from "./enums.ts";

export type User = {
  id: string;
  name: string;
  role: UserRole;
};

export type EquipmentCategory = {
  id: string;
  name: string;
  parentId?: string;
  description: string;
  icon: string;
};

export type Equipment = {
  id: string;
  name: string;
  equipmentNo: string;
  categoryId: string;
  brandModel: string;
  serialNumber: string;
  purchaseDate: string;
  purchasePrice: number;
  location: string;
  status: AssetStatusValue;
  ownerId: string;
  supplier: string;
  warrantyExpiresAt: string;
  imageUrl: string;
};

export type BorrowRecord = {
  id: string;
  equipmentId: string;
  borrowerId: string;
  borrowedAt: string;
  expectedReturnAt: string;
  actualReturnAt?: string;
  purpose: string;
  status: BorrowStatusValue;
  approverId?: string;
  returnCondition?: ReturnConditionValue;
};

export type MaintenanceRecord = {
  id: string;
  equipmentId: string;
  type: MaintenanceTypeValue;
  content: string;
  maintenanceDate: string;
  nextMaintenanceDate: string;
  cost: number;
  maintainerId: string;
  result: "Pass" | "Fail" | "NeedsFollowUp";
};

export type Reservation = {
  id: string;
  equipmentId: string;
  reserverId: string;
  startsAt: string;
  endsAt: string;
  purpose: string;
  status: "Pending" | "Approved" | "Rejected" | "Cancelled";
  approverId?: string;
};

export type InventoryPlan = {
  id: string;
  name: string;
  description: string;
  locationFilter: string;
  status: InventoryPlanStatusValue;
  creatorId: string;
  approverId?: string;
  approvedAt?: string;
  startedAt?: string;
  completedAt?: string;
  rejectReason?: string;
  createdAt: string;
};

export type InventoryItem = {
  id: string;
  planId: string;
  equipmentId: string | null;
  isSurplus: boolean;
  expectedName: string;
  expectedEquipmentNo: string;
  expectedLocation: string;
  expectedStatus: AssetStatusValue;
  expectedPurchasePrice: number;
  actualExists: boolean | null;
  actualLocation: string | null;
  actualStatus: AssetStatusValue | null;
  actualName: string | null;
  actualEquipmentNo: string | null;
  actualPurchasePrice: number | null;
  differenceType: InventoryDifferenceTypeValue | null;
  remark: string | null;
  checkedAt: string | null;
  checkerId: string | null;
};

export type InventoryReport = {
  planId: string;
  planName: string;
  totalCount: number;
  bookCount: number;
  surplusCount: number;
  checkedCount: number;
  matchedCount: number;
  deficitCount: number;
  mismatchCount: number;
  totalBookValue: number;
  totalActualValue: number;
  deficitValue: number;
  surplusValue: number;
  netDifferenceValue: number;
  items: InventoryItem[];
  generatedAt: string;
};

export type AuditLog = {
  id: string;
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
};
