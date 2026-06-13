import { useState, useEffect } from "react";
import { Button, Table, Modal, Form, Input, Select, Space, Tag, message, Progress, Row, Col } from "antd";
import { ArrowLeftOutlined, CheckCircleOutlined, CloseCircleOutlined, SaveOutlined } from "@ant-design/icons";
import { useInventoryStore } from "../stores/inventoryStore";
import { StatusBadge } from "../components/common/StatusBadge";
import type { InventoryItem } from "../types/inventory";

const { Option } = Select;
const { TextArea } = Input;

const diffColors: Record<string, string> = {
  None: "green",
  Surplus: "blue",
  Deficit: "red",
  Mismatch: "orange"
};

const diffLabels: Record<string, string> = {
  None: "账实相符",
  Surplus: "盘盈",
  Deficit: "盘亏",
  Mismatch: "信息不符"
};

interface InventoryExecuteProps {
  planId: string;
  onBack: () => void;
}

export function InventoryExecute({ planId, onBack }: InventoryExecuteProps) {
  const { currentPlan, loadPlanDetail, checkItem, completeInventory } = useInventoryStore();
  const [checkModalVisible, setCheckModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [form] = Form.useForm();
  const [filter, setFilter] = useState<"all" | "unchecked" | "checked">("all");

  useEffect(() => {
    loadPlanDetail(planId);
  }, [planId]);

  const handleCheck = (item: InventoryItem) => {
    setSelectedItem(item);
    setCheckModalVisible(true);
    form.setFieldsValue({
      actualExists: item.actualExists,
      actualLocation: item.actualLocation,
      actualStatus: item.actualStatus,
      remark: item.remark
    });
  };

  const handleExistsChange = (exists: boolean | null) => {
    if (exists === false) {
      form.setFieldsValue({
        actualLocation: null,
        actualStatus: null
      });
    }
  };

  const confirmCheck = async (values: Partial<InventoryItem>) => {
    if (!selectedItem) return;
    try {
      await checkItem(selectedItem.id, values);
      message.success("已保存盘点结果");
      setCheckModalVisible(false);
      setSelectedItem(null);
    } catch (error) {
      message.error("保存失败");
    }
  };

  const handleComplete = () => {
    Modal.confirm({
      title: "完成盘点",
      content: "确定要完成本次盘点吗？完成后将不能再修改盘点结果。",
      onOk: async () => {
        try {
          await completeInventory(planId);
          message.success("盘点已完成");
          onBack();
        } catch (error) {
          message.error("完成失败");
        }
      }
    });
  };

  if (!currentPlan) {
    return <div>加载中...</div>;
  }

  const items = currentPlan.items || [];
  const checkedItems = items.filter((item) => item.checkedAt !== null);
  const uncheckedItems = items.filter((item) => item.checkedAt === null);
  const progress = items.length > 0 ? Math.round((checkedItems.length / items.length) * 100) : 0;

  const displayItems =
    filter === "all" ? items : filter === "checked" ? checkedItems : uncheckedItems;

  const columns = [
    {
      title: "设备信息",
      key: "equipment",
      render: (_: unknown, record: InventoryItem) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.expectedName}</div>
          <div style={{ color: "#888", fontSize: 12 }}>{record.expectedEquipmentNo}</div>
        </div>
      )
    },
    {
      title: "台账位置",
      dataIndex: "expectedLocation",
      key: "expectedLocation"
    },
    {
      title: "台账状态",
      dataIndex: "expectedStatus",
      key: "expectedStatus",
      render: (status: string) => <StatusBadge value={status} />
    },
    {
      title: "实际位置",
      dataIndex: "actualLocation",
      key: "actualLocation",
      render: (text: string | null, record: InventoryItem) => {
        if (record.checkedAt === null) return <Tag color="default">未盘点</Tag>;
        if (record.actualExists === false) return <Tag color="red">设备不存在</Tag>;
        const same = text === record.expectedLocation;
        return <Tag color={same ? "green" : "orange"}>{text || "-"}</Tag>;
      }
    },
    {
      title: "实际状态",
      dataIndex: "actualStatus",
      key: "actualStatus",
      render: (status: string | null, record: InventoryItem) => {
        if (record.checkedAt === null) return "-";
        if (record.actualExists === false) return "-";
        return status ? <StatusBadge value={status} /> : "-";
      }
    },
    {
      title: "差异类型",
      dataIndex: "differenceType",
      key: "differenceType",
      render: (type: string | null) => {
        if (!type) return "-";
        return <Tag color={diffColors[type]}>{diffLabels[type]}</Tag>;
      }
    },
    {
      title: "操作",
      key: "action",
      render: (_: unknown, record: InventoryItem) => (
        <Button
          type="link"
          size="small"
          icon={record.checkedAt ? <SaveOutlined /> : <CheckCircleOutlined />}
          onClick={() => handleCheck(record)}
        >
          {record.checkedAt ? "修改" : "盘点"}
        </Button>
      )
    }
  ];

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <Button type="link" icon={<ArrowLeftOutlined />} onClick={onBack} style={{ paddingLeft: 0 }}>
          返回盘点计划
        </Button>
        <h2 style={{ marginTop: 8 }}>{currentPlan.name}</h2>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <div className="card">
            <div>设备总数</div>
            <div className="stat">{items.length}</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="card">
            <div>已盘点</div>
            <div className="stat">{checkedItems.length}</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="card">
            <div>待盘点</div>
            <div className="stat">{uncheckedItems.length}</div>
          </div>
        </Col>
        <Col span={6}>
          <div className="card">
            <div>完成进度</div>
            <Progress percent={progress} size="small" />
          </div>
        </Col>
      </Row>

      <div className="toolbar">
        <Select
          value={filter}
          onChange={(value) => setFilter(value)}
          style={{ width: 120 }}
        >
          <Option value="all">全部</Option>
          <Option value="unchecked">待盘点</Option>
          <Option value="checked">已盘点</Option>
        </Select>
        {currentPlan.status === "InProgress" && uncheckedItems.length === 0 && (
          <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleComplete}>
            完成盘点
          </Button>
        )}
      </div>

      <Table
        dataSource={displayItems}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title={selectedItem?.expectedName || "盘点设备"}
        open={checkModalVisible}
        onCancel={() => setCheckModalVisible(false)}
        footer={null}
        destroyOnClose
        width={600}
      >
        {selectedItem && (
          <div style={{ marginBottom: 16, padding: 12, background: "#f6f7f2", borderRadius: 6 }}>
            <p style={{ margin: "4px 0" }}>
              <strong>设备编号：</strong>{selectedItem.expectedEquipmentNo}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>台账位置：</strong>{selectedItem.expectedLocation}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>台账状态：</strong>
              <StatusBadge value={selectedItem.expectedStatus} />
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>设备价值：</strong>
              {new Intl.NumberFormat("zh-CN", {
                style: "currency",
                currency: "CNY",
                maximumFractionDigits: 0
              }).format(selectedItem.expectedPurchasePrice)}
            </p>
          </div>
        )}
        <Form form={form} layout="vertical" onFinish={confirmCheck}>
          <Form.Item
            name="actualExists"
            label="设备是否存在"
            rules={[{ required: true, message: "请选择设备状态" }]}
          >
            <Select onChange={handleExistsChange}>
              <Option value={true}>
                <Space>
                  <CheckCircleOutlined style={{ color: "#52c41a" }} />
                  设备存在
                </Space>
              </Option>
              <Option value={false}>
                <Space>
                  <CloseCircleOutlined style={{ color: "#ff4d4f" }} />
                  设备不存在（盘亏）
                </Space>
              </Option>
            </Select>
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, curr) => prev.actualExists !== curr.actualExists}>
            {({ getFieldValue }) => {
              const exists = getFieldValue("actualExists");
              if (exists !== true) return null;
              return (
                <>
                  <Form.Item name="actualLocation" label="实际位置">
                    <Input placeholder="输入设备实际位置" />
                  </Form.Item>
                  <Form.Item name="actualStatus" label="实际状态">
                    <Select>
                      <Option value="Available">Available - 可用</Option>
                      <Option value="InUse">InUse - 使用中</Option>
                      <Option value="Maintenance">Maintenance - 维护中</Option>
                      <Option value="Retired">Retired - 已报废</Option>
                      <Option value="Lost">Lost - 已丢失</Option>
                    </Select>
                  </Form.Item>
                </>
              );
            }}
          </Form.Item>
          <Form.Item name="remark" label="备注说明">
            <TextArea rows={2} placeholder="如有特殊情况请备注" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setCheckModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}
