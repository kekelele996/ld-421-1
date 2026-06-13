export type AssetStatus = "Available" | "InUse" | "Maintenance" | "Retired" | "Lost";
export type BorrowStatus = "Pending" | "Approved" | "Rejected" | "Returned" | "Overdue";
export type MaintenanceType = "Preventive" | "Corrective" | "Calibration" | "Cleaning";
export type ReturnCondition = "Good" | "Damaged" | "Lost";
export type UserRole = "Admin" | "LabManager" | "Researcher" | "Student";
export type InventoryPlanStatus = "Draft" | "Pending" | "Approved" | "Rejected" | "InProgress" | "Completed";
export type InventoryDifferenceType = "None" | "Surplus" | "Deficit" | "Mismatch";
