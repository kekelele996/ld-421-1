import { create } from "zustand";
import { inventoryApi } from "../api/inventory";
import type { InventoryItem, InventoryPlan, InventoryReport } from "../types/inventory";

type State = {
  plans: InventoryPlan[];
  currentPlan: (InventoryPlan & { items: InventoryItem[] }) | null;
  currentReport: InventoryReport | null;
  locations: string[];
  loadPlans: (status?: string) => Promise<void>;
  loadPlanDetail: (id: string) => Promise<void>;
  loadReport: (planId: string) => Promise<void>;
  loadLocations: () => Promise<void>;
  createPlan: (payload: Partial<InventoryPlan>) => Promise<InventoryPlan>;
  submitPlan: (id: string) => Promise<void>;
  approvePlan: (id: string, approved?: boolean, rejectReason?: string) => Promise<void>;
  startInventory: (id: string) => Promise<void>;
  addSurplusItem: (planId: string, data: Partial<InventoryItem> & { name?: string; equipmentNo?: string; location?: string; purchasePrice?: number }) => Promise<InventoryItem>;
  deleteSurplusItem: (itemId: string) => Promise<void>;
  checkItem: (itemId: string, data: Partial<InventoryItem>) => Promise<InventoryItem>;
  completeInventory: (id: string) => Promise<void>;
};

export const useInventoryStore = create<State>((set, get) => ({
  plans: [],
  currentPlan: null,
  currentReport: null,
  locations: [],

  loadPlans: async (status = "") => {
    const plans = await inventoryApi.listPlans(status);
    set({ plans });
  },

  loadPlanDetail: async (id: string) => {
    const plan = await inventoryApi.getPlanDetail(id);
    set({ currentPlan: plan });
  },

  loadReport: async (planId: string) => {
    const report = await inventoryApi.getReport(planId);
    set({ currentReport: report });
  },

  loadLocations: async () => {
    const locations = await inventoryApi.getLocations();
    set({ locations });
  },

  createPlan: async (payload: Partial<InventoryPlan>) => {
    const plan = await inventoryApi.createPlan(payload);
    await get().loadPlans();
    return plan;
  },

  submitPlan: async (id: string) => {
    await inventoryApi.submitPlan(id);
    await get().loadPlans();
    await get().loadPlanDetail(id);
  },

  approvePlan: async (id: string, approved = true, rejectReason = "") => {
    await inventoryApi.approvePlan(id, approved, rejectReason);
    await get().loadPlans();
    await get().loadPlanDetail(id);
  },

  startInventory: async (id: string) => {
    const plan = await inventoryApi.startInventory(id);
    set({ currentPlan: plan });
    await get().loadPlans();
  },

  addSurplusItem: async (planId, data) => {
    const item = await inventoryApi.addSurplusItem(planId, data);
    const currentPlan = get().currentPlan;
    if (currentPlan && currentPlan.id === planId) {
      set({ currentPlan: { ...currentPlan, items: [...currentPlan.items, item] } });
    }
    return item;
  },

  deleteSurplusItem: async (itemId: string) => {
    await inventoryApi.deleteSurplusItem(itemId);
    const currentPlan = get().currentPlan;
    if (currentPlan) {
      const items = currentPlan.items.filter((i) => i.id !== itemId);
      set({ currentPlan: { ...currentPlan, items } });
    }
  },

  checkItem: async (itemId: string, data: Partial<InventoryItem>) => {
    const item = await inventoryApi.checkItem(itemId, data);
    const currentPlan = get().currentPlan;
    if (currentPlan) {
      const items = currentPlan.items.map((i) => (i.id === itemId ? item : i));
      set({ currentPlan: { ...currentPlan, items } });
    }
    return item;
  },

  completeInventory: async (id: string) => {
    await inventoryApi.completeInventory(id);
    await get().loadPlans();
    await get().loadPlanDetail(id);
  }
}));
