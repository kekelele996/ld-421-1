import { useEffect, useState } from "react";
import { Button, Table, Tag, Row, Col, Card, Descriptions, Select, Space } from "antd";
import { ArrowLeftOutlined, FileTextOutlined } from "@ant-design/icons";
import { useInventoryStore } from "../stores/inventoryStore";
import { StatusBadge } from "../components/common/StatusBadge";
import type { InventoryItem } from "../types/inventory";

const { Option } = Select;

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

interface InventoryReportProps {
  planId: string;
  onBack: () => void;
}

export function InventoryReport({ planId, onBack }: InventoryReportProps) {
  const { currentReport, loadReport, currentPlan, loadPlanDetail } = useInventoryStore();
  const [diffFilter, setDiffFilter] = useState<string>("all");

  useEffect(() => {
    loadReport(planId);
    loadPlanDetail(planId);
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
      dataIndex: "expectedPurchasePrice",
      key: "expectedPurchasePrice",
      render: (value: number) => formatCurrency(value)
    },
    {
      title: "备注",
      dataIndex: "remark",
      key: "remark",
      render: (text: string | null) => text || "-"
    }
  ];

  const statCards = [
    { title: "设备总数", value: currentReport.totalCount, color: "#1f7a5c" },
    { title: "已盘点", value: currentReport.checkedCount, color: "#2f6f9f" },
    { title: "账实相符", value: currentReport.matchedCount, color: "#52c41a" },
    { title: "盘亏", value: currentReport.deficitCount, color: "#b83b3b" },
    { title: "信息不符", value: currentReport.mismatchCount, color: "#b36a12" },
    { title: "盘盈", value: currentReport.surplusCount, color: "#722ed1" }
  ];

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <Button type="link" icon={<ArrowLeftOutlined />} onClick={onBack} style={{ paddingLeft: 0 }}>
          返回盘点计划
        </Button>
        <h2 style={{ marginTop: 8 }}>
          <FileTextOutlined style={{ marginRight: 8 }} />
          {currentReport.planName} - 差异报告
        </h2>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={2} bordered size="small">
          <Descriptions.Item label="盘点计划">{currentReport.planName}</Descriptions.Item>
          <Descriptions.Item label="报告生成时间">
            {new Date(currentReport.generatedAt).toLocaleString("zh-CN")}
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
          <Descriptions.Item label="设备总价值">
            <span style={{ color: "#1f7a5c", fontWeight: 500 }}>
              {formatCurrency(currentReport.totalValue)}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="盘亏金额">
            <span style={{ color: "#b83b3b", fontWeight: 500 }}>
              {formatCurrency(currentReport.differenceValue)}
            </span>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        {statCards.map((card) => (
          <Col span={4} key={card.title}>
            <Card size="small">
              <div style={{ color: "#888", fontSize: 13 }}>{card.title}</div>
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
                ["设备名称", "设备编号", "台账位置", "台账状态", "实际位置", "实际状态", "差异类型", "价值", "备注"].join(","),
                ...displayItems.map((item) => [
                  item.expectedName,
                  item.expectedEquipmentNo,
                  item.expectedLocation,
                  item.expectedStatus,
                  item.actualLocation || "",
                  item.actualStatus || "",
                  item.differenceType || "",
                  item.expectedPurchasePrice,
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
