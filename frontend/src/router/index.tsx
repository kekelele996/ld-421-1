import { Dashboard } from "../pages/Dashboard";
import { EquipmentManage } from "../pages/EquipmentManage";
import { BorrowManage } from "../pages/BorrowManage";
import { ReservationManage } from "../pages/ReservationManage";
import { MaintenanceManage } from "../pages/MaintenanceManage";
import { InventoryManage } from "../pages/InventoryManage";
import { InventoryExecute } from "../pages/InventoryExecute";
import { InventoryReport } from "../pages/InventoryReport";

export const routes = [
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/equipment", element: <EquipmentManage /> },
  { path: "/borrow", element: <BorrowManage /> },
  { path: "/reservations", element: <ReservationManage /> },
  { path: "/maintenance", element: <MaintenanceManage /> },
  { path: "/inventory", element: <InventoryManage /> },
  { path: "/inventory/execute/:id", element: <InventoryExecute /> },
  { path: "/inventory/report/:id", element: <InventoryReport /> }
];
