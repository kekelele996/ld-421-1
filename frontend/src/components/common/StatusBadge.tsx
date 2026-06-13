import { Tag } from "antd";

const colorMap: Record<string, string> = {
  Available: "green",
  Approved: "green",
  Returned: "green",
  Pass: "green",
  None: "green",
  Pending: "gold",
  InUse: "blue",
  Maintenance: "orange",
  NeedsFollowUp: "orange",
  Mismatch: "orange",
  InProgress: "blue",
  Draft: "default",
  Completed: "purple",
  Rejected: "red",
  Lost: "red",
  Fail: "red",
  Deficit: "red",
  Surplus: "geekblue"
};

const labelMap: Record<string, string> = {
  Draft: "草稿",
  Pending: "待审批",
  Approved: "已通过",
  Rejected: "已驳回",
  InProgress: "进行中",
  Completed: "已完成",
  None: "账实相符",
  Surplus: "盘盈",
  Deficit: "盘亏",
  Mismatch: "信息不符",
  Pass: "通过",
  Fail: "未通过",
  NeedsFollowUp: "需跟进",
  Available: "可用",
  InUse: "使用中",
  Maintenance: "维护中",
  Retired: "已报废",
  Lost: "已丢失",
  Returned: "已归还",
  Overdue: "已逾期"
};

export function StatusBadge({ value }: { value: string }) {
  return <Tag color={colorMap[value] ?? "default"}>{labelMap[value] ?? value}</Tag>;
}
