import type { AssetStatus, InventoryDifferenceType, InventoryPlanStatus } from "./enums";

export type InventoryPlan = {
  id: string;
  name: string;
  description: string;
  locationFilter: string;
  status: InventoryPlanStatus;
  creatorId: string;
  approverId?: string;
  approvedAt?: string;
  startedAt?: string;
  completedAt?: string;
  rejectReason?: string;
  createdAt: string;
  items?: InventoryItem[];
};

export type InventoryItem = {
  id: string;
  planId: string;
  equipmentId: string | null;
  isSurplus: boolean;
  expectedName: string;
  expectedEquipmentNo: string;
  expectedLocation: string;
  expectedStatus: AssetStatus;
  expectedPurchasePrice: number;
  actualExists: boolean | null;
  actualLocation: string | null;
  actualStatus: AssetStatus | null;
  actualName: string | null;
  actualEquipmentNo: string | null;
  actualPurchasePrice: number | null;
  differenceType: InventoryDifferenceType | null;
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
