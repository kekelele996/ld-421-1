import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Table, Modal, Form, Input, Select, Space, Tag, message, Progress, Row, Col, InputNumber } from "antd";
import { ArrowLeftOutlined, CheckCircleOutlined, CloseCircleOutlined, SaveOutlined, PlusOutlined, DeleteOutlined } from "@ant-design/icons";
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

export function InventoryExecute() {
  const { id: planId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentPlan, loadPlanDetail, checkItem, completeInventory, addSurplusItem, deleteSurplusItem } = useInventoryStore();
  const [checkModalVisible, setCheckModalVisible] = useState(false);
  const [surplusModalVisible, setSurplusModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [form] = Form.useForm();
  const [surplusForm] = Form.useForm();
  const [filter, setFilter] = useState<"all" | "unchecked" | "checked" | "surplus" | "deficit">("all");

  useEffect(() => {
    if (planId) loadPlanDetail(planId);
  }, [planId]);

  const handleCheck = (item: InventoryItem) => {
    if (item.isSurplus) return;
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

  const handleAddSurplus = () => {
    setSurplusModalVisible(true);
    surplusForm.resetFields();
  };

  const confirmAddSurplus = async (values: { name: string; equipmentNo?: string; location: string; status: string; purchasePrice?: number; remark?: string }) => {
    try {
      await addSurplusItem(planId, values);
      message.success("盘盈设备已添加");
      setSurplusModalVisible(false);
      surplusForm.resetFields();
    } catch (error) {
      message.error("添加失败");
    }
  };

  const handleDeleteSurplus = (item: InventoryItem) => {
    Modal.confirm({
      title: "删除盘盈项",
      content: `确定要删除盘盈设备"${item.actualName}"吗？`,
      onOk: async () => {
        try {
          await deleteSurplusItem(item.id);
          message.success("已删除");
        } catch (error) {
          message.error("删除失败");
        }
      }
    });
  };

  const handleComplete = () => {
    Modal.confirm({
      title: "完成盘点",
      content: "确定要完成本次盘点吗？完成后将不能再修改盘点结果。",
      onOk: async () => {
        try {
          await completeInventory(planId!);
          message.success("盘点已完成");
          navigate("/inventory");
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
  const bookItems = items.filter((item) => !item.isSurplus);
  const surplusItems = items.filter((item) => item.isSurplus);
  const checkedBookItems = bookItems.filter((item) => item.checkedAt !== null);
  const uncheckedBookItems = bookItems.filter((item) => item.checkedAt === null);
  const progress = bookItems.length > 0 ? Math.round((checkedBookItems.length / bookItems.length) * 100) : 0;

  let displayItems = items;
  if (filter === "unchecked") displayItems = uncheckedBookItems;
  else if (filter === "checked") displayItems = checkedBookItems;
  else if (filter === "surplus") displayItems = surplusItems;
  else if (filter === "deficit") displayItems = bookItems.filter((item) => item.differenceType === "Deficit");

  const columns = [
    {
      title: "设备信息",
      key: "equipment",
      render: (_: unknown, record: InventoryItem) => {
        const name = record.isSurplus ? record.actualName : record.expectedName;
        const no = record.isSurplus ? record.actualEquipmentNo : record.expectedEquipmentNo;
        return (
          <div>
            <div style={{ fontWeight: 500 }}>
              {record.isSurplus && <Tag color="geekblue" style={{ marginRight: 8 }}>盘盈</Tag>}
              {name}
            </div>
            <div style={{ color: "#888", fontSize: 12 }}>{no || "无编号"}</div>
          </div>
        );
      }
    },
    {
      title: "台账位置",
      dataIndex: "expectedLocation",
      key: "expectedLocation",
      render: (text: string, record: InventoryItem) => (record.isSurplus ? <span style={{ color: "#bbb" }}>— 账外 —</span> : text)
    },
    {
      title: "台账状态",
      key: "expectedStatus",
      render: (_: unknown, record: InventoryItem) =>
        record.isSurplus ? <span style={{ color: "#bbb" }}>—</span> : <StatusBadge value={record.expectedStatus} />
    },
    {
      title: "实际位置",
      dataIndex: "actualLocation",
      key: "actualLocation",
      render: (text: string | null, record: InventoryItem) => {
        if (record.checkedAt === null && !record.isSurplus) return <Tag color="default">未盘点</Tag>;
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
        if (record.checkedAt === null && !record.isSurplus) return "-";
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
        <Space size="small">
          {!record.isSurplus && (
            <Button
              type="link"
              size="small"
              icon={record.checkedAt ? <SaveOutlined /> : <CheckCircleOutlined />}
              onClick={() => handleCheck(record)}
            >
              {record.checkedAt ? "修改" : "盘点"}
            </Button>
          )}
          {record.isSurplus && currentPlan.status === "InProgress" && (
            <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDeleteSurplus(record)}>
              删除
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate("/inventory")} style={{ paddingLeft: 0 }}>
          返回盘点计划
        </Button>
        <h2 style={{ marginTop: 8 }}>{currentPlan.name}</h2>
        <Tag color="blue">{currentPlan.status === "InProgress" ? "盘点进行中" : "盘点详情"}</Tag>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={4}>
          <div className="card">
            <div>台账设备</div>
            <div className="stat">{bookItems.length}</div>
          </div>
        </Col>
        <Col span={4}>
          <div className="card">
            <div>已盘点</div>
            <div className="stat">{checkedBookItems.length}</div>
          </div>
        </Col>
        <Col span={4}>
          <div className="card">
            <div>待盘点</div>
            <div className="stat">{uncheckedBookItems.length}</div>
          </div>
        </Col>
        <Col span={4}>
          <div className="card">
            <div>盘盈</div>
            <div className="stat" style={{ color: "#1d39c4" }}>{surplusItems.length}</div>
          </div>
        </Col>
        <Col span={8}>
          <div className="card">
            <div>台账完成进度</div>
            <Progress percent={progress} size="small" status={progress === 100 ? "success" : "active"} />
          </div>
        </Col>
      </Row>

      <div className="toolbar">
        <Select value={filter} onChange={(value) => setFilter(value)} style={{ width: 140 }}>
          <Option value="all">全部</Option>
          <Option value="unchecked">待盘点</Option>
          <Option value="checked">已盘点</Option>
          <Option value="surplus">盘盈设备</Option>
          <Option value="deficit">盘亏设备</Option>
        </Select>
        {currentPlan.status === "InProgress" && (
          <Button icon={<PlusOutlined />} onClick={handleAddSurplus}>
            登记盘盈
          </Button>
        )}
        {currentPlan.status === "InProgress" && uncheckedBookItems.length === 0 && bookItems.length > 0 && (
          <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleComplete}>
            完成盘点
          </Button>
        )}
      </div>

      <Table dataSource={displayItems} columns={columns} rowKey="id" pagination={{ pageSize: 10 }} />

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

      <Modal
        title="登记盘盈设备"
        open={surplusModalVisible}
        onCancel={() => setSurplusModalVisible(false)}
        footer={null}
        destroyOnClose
        width={600}
      >
        <div style={{ marginBottom: 12, padding: "8px 12px", background: "#e6f7ff", borderRadius: 6, fontSize: 13, color: "#1d39c4" }}>
          <strong>提示：</strong>盘盈设备指实际存在但未登记在台账中的账外设备。
        </div>
        <Form form={surplusForm} layout="vertical" onFinish={confirmAddSurplus}>
          <Form.Item name="name" label="设备名称" rules={[{ required: true, message: "请输入设备名称" }]}>
            <Input placeholder="例如：便携式酸度计" />
          </Form.Item>
          <Form.Item name="equipmentNo" label="设备编号">
            <Input placeholder="如有编号请填写" />
          </Form.Item>
          <Form.Item name="location" label="实际位置" rules={[{ required: true, message: "请输入实际位置" }]}>
            <Input placeholder="例如：理科楼-B214-储物架" />
          </Form.Item>
          <Form.Item name="status" label="实际状态" initialValue="Available">
            <Select>
              <Option value="Available">Available - 可用</Option>
              <Option value="InUse">InUse - 使用中</Option>
              <Option value="Maintenance">Maintenance - 维护中</Option>
              <Option value="Retired">Retired - 已报废</Option>
              <Option value="Lost">Lost - 已丢失</Option>
            </Select>
          </Form.Item>
          <Form.Item name="purchasePrice" label="预估价值（元）">
            <InputNumber style={{ width: "100%" }} placeholder="预估设备价值" min={0} />
          </Form.Item>
          <Form.Item name="remark" label="备注说明">
            <TextArea rows={2} placeholder="设备来源、成色等补充说明" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setSurplusModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                确认添加
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}
