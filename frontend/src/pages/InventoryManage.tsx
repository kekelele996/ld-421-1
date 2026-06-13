import { useState, useEffect } from "react";
import { Button, Table, Modal, Form, Input, Select, Space, Tag, message } from "antd";
import { PlusOutlined, EyeOutlined, PlayCircleOutlined, CheckCircleOutlined, FileTextOutlined } from "@ant-design/icons";
import { useInventoryStore } from "../stores/inventoryStore";
import { StatusBadge } from "../components/common/StatusBadge";
import type { InventoryPlan } from "../types/inventory";

const statusColors: Record<string, string> = {
  Draft: "default",
  Pending: "gold",
  Approved: "green",
  Rejected: "red",
  InProgress: "blue",
  Completed: "purple"
};

const statusLabels: Record<string, string> = {
  Draft: "草稿",
  Pending: "待审批",
  Approved: "已审批",
  Rejected: "已驳回",
  InProgress: "盘点中",
  Completed: "已完成"
};

const { Option } = Select;
const { TextArea } = Input;

type ViewMode = "list" | "execute" | "report";

interface InventoryManageProps {
  onViewChange: (view: ViewMode, planId?: string) => void;
}

export function InventoryManage({ onViewChange }: InventoryManageProps) {
  const { plans, locations, loadPlans, loadLocations, createPlan, submitPlan, approvePlan } = useInventoryStore();
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<InventoryPlan | null>(null);
  const [form] = Form.useForm();
  const [approveForm] = Form.useForm();
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    loadPlans(statusFilter);
    loadLocations();
  }, [statusFilter]);

  const handleCreate = async (values: Partial<InventoryPlan>) => {
    try {
      await createPlan(values);
      message.success("盘点计划创建成功");
      setCreateModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error("创建失败");
    }
  };

  const handleSubmit = async (plan: InventoryPlan) => {
    try {
      await submitPlan(plan.id);
      message.success("已提交审批");
    } catch (error) {
      message.error("提交失败");
    }
  };

  const handleApprove = async (plan: InventoryPlan) => {
    setSelectedPlan(plan);
    setApproveModalVisible(true);
    approveForm.resetFields();
  };

  const confirmApprove = async (values: { approved: boolean; rejectReason?: string }) => {
    if (!selectedPlan) return;
    try {
      await approvePlan(selectedPlan.id, values.approved, values.rejectReason || "");
      message.success(values.approved ? "已通过审批" : "已驳回");
      setApproveModalVisible(false);
      setSelectedPlan(null);
    } catch (error) {
      message.error("操作失败");
    }
  };

  const handleStart = async (plan: InventoryPlan) => {
    Modal.confirm({
      title: "开始盘点",
      content: `确定要开始盘点计划"${plan.name}"吗？开始后将根据位置筛选条件生成盘点项。`,
      onOk: async () => {
        try {
          await useInventoryStore.getState().startInventory(plan.id);
          message.success("盘点已开始");
          onViewChange("execute", plan.id);
        } catch (error) {
          message.error("开始失败");
        }
      }
    });
  };

  const handleViewReport = (plan: InventoryPlan) => {
    onViewChange("report", plan.id);
  };

  const columns = [
    {
      title: "盘点计划",
      dataIndex: "name",
      key: "name",
      render: (text: string, record: InventoryPlan) => (
        <div>
          <div style={{ fontWeight: 500 }}>{text}</div>
          <div style={{ color: "#888", fontSize: 12 }}>{record.description || "无描述"}</div>
        </div>
      )
    },
    {
      title: "位置筛选",
      dataIndex: "locationFilter",
      key: "locationFilter",
      render: (text: string) => text || "全部位置"
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      render: (status: string) => <Tag color={statusColors[status]}>{statusLabels[status]}</Tag>
    },
    {
      title: "创建时间",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => new Date(date).toLocaleDateString("zh-CN")
    },
    {
      title: "操作",
      key: "action",
      render: (_: unknown, record: InventoryPlan) => (
        <Space size="small">
          {record.status === "Draft" && (
            <Button type="link" size="small" onClick={() => handleSubmit(record)}>
              提交审批
            </Button>
          )}
          {record.status === "Pending" && (
            <Button type="link" size="small" onClick={() => handleApprove(record)}>
              审批
            </Button>
          )}
          {record.status === "Approved" && (
            <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleStart(record)}>
              开始盘点
            </Button>
          )}
          {record.status === "InProgress" && (
            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onViewChange("execute", record.id)}>
              继续盘点
            </Button>
          )}
          {record.status === "Completed" && (
            <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => handleViewReport(record)}>
              查看报告
            </Button>
          )}
          <StatusBadge value={record.status} />
        </Space>
      )
    }
  ];

  return (
    <section>
      <h2 style={{ marginBottom: 16 }}>设备盘点管理</h2>

      <div className="toolbar">
        <Select
          placeholder="状态筛选"
          style={{ width: 150 }}
          allowClear
          value={statusFilter || undefined}
          onChange={(value) => setStatusFilter(value || "")}
        >
          {Object.entries(statusLabels).map(([value, label]) => (
            <Option key={value} value={value}>
              {label}
            </Option>
          ))}
        </Select>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
          创建盘点计划
        </Button>
      </div>

      <Table
        dataSource={plans}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="创建盘点计划"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            name="name"
            label="计划名称"
            rules={[{ required: true, message: "请输入计划名称" }]}
          >
            <Input placeholder="例如：2026年第二季度盘点" />
          </Form.Item>
          <Form.Item name="description" label="描述说明">
            <TextArea rows={3} placeholder="描述盘点范围和目的" />
          </Form.Item>
          <Form.Item name="locationFilter" label="位置筛选">
            <Select placeholder="选择位置（不选则包含全部）" allowClear>
              {locations.map((loc) => (
                <Option key={loc} value={loc}>
                  {loc}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setCreateModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="审批盘点计划"
        open={approveModalVisible}
        onCancel={() => setApproveModalVisible(false)}
        footer={null}
        destroyOnClose
      >
        {selectedPlan && (
          <div style={{ marginBottom: 16 }}>
            <p><strong>计划名称：</strong>{selectedPlan.name}</p>
            <p><strong>描述：</strong>{selectedPlan.description || "无"}</p>
            <p><strong>位置筛选：</strong>{selectedPlan.locationFilter || "全部位置"}</p>
          </div>
        )}
        <Form form={approveForm} layout="vertical" onFinish={confirmApprove}>
          <Form.Item
            name="approved"
            label="审批结果"
            rules={[{ required: true, message: "请选择审批结果" }]}
          >
            <Select>
              <Option value={true}>通过</Option>
              <Option value={false}>驳回</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="rejectReason"
            label="驳回原因"
            dependencies={["approved"]}
            rules={[
              ({ getFieldValue }) => ({
                validator: (_, value) => {
                  if (getFieldValue("approved") === false && !value) {
                    return Promise.reject(new Error("请输入驳回原因"));
                  }
                  return Promise.resolve();
                }
              })
            ]}
          >
            <TextArea rows={3} placeholder="驳回时请填写原因" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setApproveModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" icon={<CheckCircleOutlined />}>
                确认
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}
