import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Table, Tag, Row, Col, Card, Descriptions, Select, Space } from "antd";
import { ArrowLeftOutlined, FileTextOutlined, RiseOutlined, FallOutlined } from "@ant-design/icons";
import { useInventoryStore } from "../stores/inventoryStore";
import { StatusBadge } from "../components/common/StatusBadge";
import type { InventoryItem } from "../types/inventory";

const { Option } = Select;

const diffColors: Record<string, string> = {
  None: "green",
  Surplus: "geekblue",
  Deficit: "red",
  Mismatch: "orange"
};

const diffLabels: Record<string, string> = {
  None: "账实相符",
  Surplus: "盘盈",
  Deficit: "盘亏",
  Mismatch: "信息不符"
};

export function InventoryReport() {
  const { id: planId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentReport, loadReport, currentPlan, loadPlanDetail } = useInventoryStore();
  const [diffFilter, setDiffFilter] = useState<string>("all");

  useEffect(() => {
    if (planId) {
      loadReport(planId);
      loadPlanDetail(planId);
    }
  }, [planId]);

  if (!currentReport || !currentPlan) {
    return <div>加载中...</div>;
  }

  const displayItems =
    diffFilter === "all"
      ? currentReport.items
      : currentReport.items.filter((item) => item.differenceType === diffFilter);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: "CNY",
      maximumFractionDigits: 0
    }).format(value);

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
        if (record.actualExists === false) return <Tag color="red">设备不存在</Tag>;
        return text || "-";
      }
    },
    {
      title: "实际状态",
      dataIndex: "actualStatus",
      key: "actualStatus",
      render: (status: string | null, record: InventoryItem) => {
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
      title: "设备价值",
      key: "value",
      render: (_: unknown, record: InventoryItem) => {
        const value = record.isSurplus ? record.actualPurchasePrice ?? 0 : record.expectedPurchasePrice;
        return formatCurrency(value);
      }
    },
    {
      title: "备注",
      dataIndex: "remark",
      key: "remark",
      render: (text: string | null) => text || "-"
    }
  ];

  const statCards = [
    { title: "台账设备数", value: currentReport.bookCount, color: "#1f7a5c", icon: null },
    { title: "盘盈设备数", value: currentReport.surplusCount, color: "#1d39c4", icon: <RiseOutlined /> },
    { title: "账实相符", value: currentReport.matchedCount, color: "#52c41a", icon: null },
    { title: "盘亏", value: currentReport.deficitCount, color: "#b83b3b", icon: <FallOutlined /> },
    { title: "信息不符", value: currentReport.mismatchCount, color: "#b36a12", icon: null },
    { title: "总计盘点", value: currentReport.totalCount, color: "#722ed1", icon: null }
  ];

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate("/inventory")} style={{ paddingLeft: 0 }}>
          返回盘点计划
        </Button>
        <h2 style={{ marginTop: 8 }}>
          <FileTextOutlined style={{ marginRight: 8 }} />
          {currentReport.planName} - 差异报告
        </h2>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={3} bordered size="small">
          <Descriptions.Item label="盘点计划">{currentReport.planName}</Descriptions.Item>
          <Descriptions.Item label="报告生成时间">
            {new Date(currentReport.generatedAt).toLocaleString("zh-CN")}
          </Descriptions.Item>
          <Descriptions.Item label="盘点状态">
            <StatusBadge value={currentPlan.status} />
          </Descriptions.Item>
          <Descriptions.Item label="盘点开始时间">
            {currentPlan.startedAt
              ? new Date(currentPlan.startedAt).toLocaleString("zh-CN")
              : "-"}
          </Descriptions.Item>
          <Descriptions.Item label="盘点完成时间">
            {currentPlan.completedAt
              ? new Date(currentPlan.completedAt).toLocaleString("zh-CN")
              : "-"}
          </Descriptions.Item>
          <Descriptions.Item label="已盘点项">
            {currentReport.checkedCount} / {currentReport.totalCount}
          </Descriptions.Item>
          <Descriptions.Item label="台账总价值">
            <span style={{ color: "#1f7a5c", fontWeight: 500 }}>
              {formatCurrency(currentReport.totalBookValue)}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="实际总价值">
            <span style={{ color: "#2f6f9f", fontWeight: 500 }}>
              {formatCurrency(currentReport.totalActualValue)}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="净差异">
            <span
              style={{
                color: currentReport.netDifferenceValue >= 0 ? "#1d39c4" : "#b83b3b",
                fontWeight: 500
              }}
            >
              {currentReport.netDifferenceValue >= 0 ? "+" : ""}
              {formatCurrency(currentReport.netDifferenceValue)}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="盘亏金额" span={1.5}>
            <span style={{ color: "#b83b3b", fontWeight: 500 }}>
              -{formatCurrency(currentReport.deficitValue)}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="盘盈金额" span={1.5}>
            <span style={{ color: "#1d39c4", fontWeight: 500 }}>
              +{formatCurrency(currentReport.surplusValue)}
            </span>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        {statCards.map((card) => (
          <Col span={4} key={card.title}>
            <Card size="small">
              <div style={{ color: "#888", fontSize: 13 }}>
                {card.icon} {card.title}
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: card.color, marginTop: 4 }}>
                {card.value}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <div className="toolbar">
        <span style={{ color: "#888", marginRight: 8 }}>差异筛选：</span>
        <Select value={diffFilter} onChange={(value) => setDiffFilter(value)} style={{ width: 150 }}>
          <Option value="all">全部</Option>
          <Option value="None">账实相符</Option>
          <Option value="Deficit">盘亏</Option>
          <Option value="Mismatch">信息不符</Option>
          <Option value="Surplus">盘盈</Option>
        </Select>
        <Space>
          <Button
            type="primary"
            ghost
            onClick={() => {
              window.print();
            }}
          >
            打印报告
          </Button>
          <Button
            onClick={() => {
              const csv = [
                ["类型", "设备名称", "设备编号", "台账位置", "台账状态", "实际位置", "实际状态", "差异类型", "价值", "备注"].join(","),
                ...displayItems.map((item) => [
                  item.isSurplus ? "盘盈" : "台账",
                  item.isSurplus ? item.actualName : item.expectedName,
                  item.isSurplus ? item.actualEquipmentNo : item.expectedEquipmentNo,
                  item.expectedLocation,
                  item.expectedStatus,
                  item.actualLocation || "",
                  item.actualStatus || "",
                  item.differenceType || "",
                  item.isSurplus ? item.actualPurchasePrice ?? 0 : item.expectedPurchasePrice,
                  (item.remark || "").replace(/,/g, "，")
                ].join(","))
              ].join("\n");
              const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `${currentReport.planName}-盘点差异.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            导出CSV
          </Button>
        </Space>
      </div>

      <Table
        dataSource={displayItems}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 20 }}
      />

      <style>{`
        @media print {
          nav, .toolbar, .ant-pagination { display: none !important; }
          main { padding: 0 !important; }
        }
      `}</style>
    </section>
  );
}
