import React, { useState } from "react";
import styles from "./AddDataSources.module.css";
import {
  Database,
  FileText,
  Settings,
  Plug,
  CheckCircle2,
  Circle,
  Shield,
  Users,
  CreditCard,
  Building,
} from "lucide-react";

const AddDataSources = () => {
  const [modelList] = useState([
  {
    id: 1,
    name: "QuickBooks Online",
    category: "Accounting",
    status: "not_connected",
    isPopular: true,
    description: "Complete accounting solution with general ledger, P&L, balance sheet, AR/AP, and cash flow data.",
    features: ["General Ledger", "P&L Reports", "Balance Sheet"],
    additionalFeatures: 2,
    icon: <Database size={20} />,
  },
  {
    id: 2,
    name: "QuickBooks Desktop",
    category: "Accounting",
    status: "not_connected",
    isPopular: false,
    description: "Desktop accounting software for comprehensive financial management.",
    features: ["General Ledger", "P&L Reports", "Balance Sheet"],
    additionalFeatures: 1,
    icon: <Database size={20} />,
  },
  {
    id: 3,
    name: "Xero",
    category: "Accounting",
    status: "not_connected",
    isPopular: true,
    description: "Cloud-based accounting platform with real-time financial data.",
    features: ["Real-time Sync", "Bank Reconciliation", "Multi-currency"],
    additionalFeatures: 1,
    icon: <Database size={20} />,
  },
  {
    id: 4,
    name: "Sage Intacct",
    category: "Accounting",
    status: "not_connected",
    isPopular: false,
    description: "Enterprise-grade financial management and accounting software.",
    features: ["Advanced Reporting", "Multi-entity", "Revenue Recognition"],
    additionalFeatures: 1,
    icon: <Database size={20} />,
  },
  {
    id: 5,
    name: "NetSuite (Oracle)",
    category: "Accounting",
    status: "pending",
    isPopular: false,
    description: "Comprehensive ERP solution with integrated financial management.",
    features: ["ERP Integration", "CRM", "E-commerce"],
    additionalFeatures: 1,
    icon: <Database size={20} />,
  },
  
  // Banking
  {
    id: 6,
    name: "Chase Business Banking",
    category: "Banking",
    status: "not_connected",
    isPopular: true,
    description: "Real-time cash balances, reconciliations, and transaction tracking.",
    features: ["Real-time Balances", "Transaction History", "Wire Transfers"],
    additionalFeatures: 1,
    icon: <Building size={20} />,
  },
  {
    id: 7,
    name: "Bank of America",
    category: "Banking",
    status: "not_connected",
    isPopular: false,
    description: "Corporate banking with comprehensive cash management tools.",
    features: ["Cash Management", "Online Banking", "Mobile Deposits"],
    additionalFeatures: 1,
    icon: <Building size={20} />,
  },
  {
    id: 8,
    name: "Wells Fargo",
    category: "Banking",
    status: "not_connected",
    isPopular: false,
    description: "Business banking with advanced treasury management.",
    features: ["Treasury Management", "Business Banking", "Investment Services"],
    additionalFeatures: 1,
    icon: <Building size={20} />,
  },
  
  // Payment Processing
  {
    id: 9,
    name: "Stripe",
    category: "Payments",
    status: "not_connected",
    isPopular: true,
    description: "Payment processing with detailed transaction and revenue analytics.",
    features: ["Payment Processing", "Subscription Billing", "Revenue Analytics"],
    additionalFeatures: 1,
    icon: <CreditCard size={20} />,
  },
  {
    id: 10,
    name: "PayPal Business",
    category: "Payments",
    status: "not_connected",
    isPopular: false,
    description: "Online payment platform with comprehensive transaction data.",
    features: ["Online Payments", "International Transactions", "Dispute Management"],
    additionalFeatures: 1,
    icon: <CreditCard size={20} />,
  },
  {
    id: 11,
    name: "Square",
    category: "Payments",
    status: "not_connected",
    isPopular: false,
    description: "Point-of-sale and payment processing with detailed sales analytics.",
    features: ["POS System", "Payment Processing", "Inventory Management"],
    additionalFeatures: 1,
    icon: <CreditCard size={20} />,
  },
  
  // HR & Payroll
  {
    id: 12,
    name: "TriNet",
    category: "HR",
    status: "not_connected",
    isPopular: true,
    description: "Agility's HR partner providing payroll, benefits, and compliance data.",
    features: ["Payroll Processing", "Benefits Administration", "HR Compliance"],
    additionalFeatures: 1,
    icon: <Users size={20} />,
  },
  {
    id: 13,
    name: "ADP",
    category: "HR",
    status: "not_connected",
    isPopular: false,
    description: "Comprehensive payroll and human capital management platform.",
    features: ["Payroll Management", "Tax Compliance", "Benefits"],
    additionalFeatures: 1,
    icon: <Users size={20} />,
  },
  {
    id: 14,
    name: "Gusto",
    category: "HR",
    status: "not_connected",
    isPopular: false,
    description: "Modern payroll and HR platform for small to medium businesses.",
    features: ["Payroll Automation", "Benefits", "Time Tracking"],
    additionalFeatures: 1,
    icon: <Users size={20} />,
  },
  {
    id: 15,
    name: "BambooHR",
    category: "HR",
    status: "not_connected",
    isPopular: false,
    description: "HR information system with employee data and analytics.",
    features: ["Employee Database", "Performance Management", "Reporting"],
    additionalFeatures: 1,
    icon: <Users size={20} />,
  },
  
  // Tax & Compliance
  {
    id: 16,
    name: "Avalara",
    category: "Tax",
    status: "not_connected",
    isPopular: true,
    description: "Sales tax automation and nexus monitoring across jurisdictions.",
    features: ["Sales Tax Automation", "Nexus Monitoring", "Compliance Reporting"],
    additionalFeatures: 1,
    icon: <Shield size={20} />,
  },
  {
    id: 17,
    name: "TaxJar",
    category: "Tax",
    status: "not_connected",
    isPopular: false,
    description: "Sales tax compliance and reporting for e-commerce businesses.",
    features: ["E-commerce Tax", "AutoFile", "Nexus Alerts"],
    additionalFeatures: 1,
    icon: <Shield size={20} />,
  },
  {
    id: 18,
    name: "IRS e-Filing Systems",
    category: "Tax",
    status: "pending",
    isPopular: false,
    description: "Direct integration with IRS systems for tax filing and compliance.",
    features: ["Federal Tax Filing", "1099 Processing", "R&D Credits"],
    additionalFeatures: 1,
    icon: <Shield size={20} />,
  },
]
  );

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Add Data Sources</h1>
      <p className={styles.subtitle}>
        Connect and manage different platforms to import your business data
      </p>

      <div className={styles.grid}>
        {modelList.map((item) => (
          <div key={item.id} className={styles.card}>
            <div className="flex gap-2 items-center mb-2">
            {/* Icon */}
            <div className={styles.iconBox}>{item.icon}</div>

            {/* Title + Category */}
            <h3 className={styles.cardTitle}>{item.name}</h3>
            </div>
            <p className={styles.cardCategory}>{item.description}</p>

            {/* Status */}
            <div className={styles.statusRow}>
              {item.status === "connected" ? (
                <>
                  <CheckCircle2 size={16} className={styles.statusConnected} />
                  <span className={styles.statusConnectedText}>Connected</span>
                </>
              ) : (
                <>
                  <Circle size={16} className={styles.statusPending} />
                  <span className={styles.statusPendingText}>
                    Not Connected
                  </span>
                </>
              )}
            </div>

            {/* Feature Tags */}
            <div className={styles.features}>
              {item.features.map((feature, idx) => (
                <span key={idx} className={styles.featureTag}>
                  {feature}
                </span>
              ))}
            </div>

            {/* Gray Connect Button */}
            <button className={styles.disabledBtn}>
              <Plug size={16} />
              Connect
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AddDataSources;
