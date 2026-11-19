import { DataTypes } from "sequelize";
import { sequelize } from "@/lib/db";
import Customer from "@/models/Customer";
import { withId, money, pick, CURRENCIES, PAYMENT_METHODS } from "@/lib/modelHelpers";

// ---------------------------------------------------------------------------
// Invoice line items (separate table, was an embedded array in MongoDB)
// ---------------------------------------------------------------------------
export const InvoiceItem = sequelize.define(
  "InvoiceItem",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    invoiceId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    description: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: { notEmpty: { msg: "Item description is required" } },
      set(v) { this.setDataValue("description", typeof v === "string" ? v.trim() : v); },
    },
    sacNumber: { type: DataTypes.STRING(50), defaultValue: "" },
    quantity: money("quantity", {
      validate: { min: { args: [1], msg: "Quantity must be at least 1" } },
    }),
    rate: money("rate", { validate: { min: { args: [0], msg: "Rate must be >= 0" } } }),
    discount: money("discount", { validate: { min: { args: [0], msg: "Discount must be >= 0" } } }),
    amount: money("amount"),
    paymentDate: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    paymentMethod: {
      type: DataTypes.STRING(20),
      defaultValue: "",
      validate: { isIn: { args: [[...PAYMENT_METHODS, ""]], msg: "Invalid item payment method" } },
    },
    isPaid: { type: DataTypes.BOOLEAN, defaultValue: false },
  },
  { tableName: "invoice_items", timestamps: false }
);

InvoiceItem.prototype.toJSON = function () {
  const { invoiceId, ...rest } = this.get({ plain: true });
  return withId(rest);
};

// ---------------------------------------------------------------------------
// Invoice
// ---------------------------------------------------------------------------
const Invoice = sequelize.define(
  "Invoice",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    businessId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    invoiceNumber: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: { notEmpty: { msg: "Invoice number is required" } },
    },
    customerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
    customerName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: { notEmpty: { msg: "Customer name is required" } },
    },
    customerEmail: { type: DataTypes.STRING(255), defaultValue: "" },
    customerCountry: { type: DataTypes.STRING(100), defaultValue: "India" },
    customerPhoneCode: { type: DataTypes.STRING(10), defaultValue: "+91" },
    customerPhone: { type: DataTypes.STRING(50), defaultValue: "" },
    customerAddress: { type: DataTypes.TEXT },
    date: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    dueDate: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    currency: { type: DataTypes.ENUM(...CURRENCIES), allowNull: false, defaultValue: "INR" },
    billingType: {
      type: DataTypes.ENUM("gst", "non-gst"),
      allowNull: false,
      defaultValue: "non-gst",
    },
    subtotal: money("subtotal", { validate: { min: 0 } }),
    taxRate: money("taxRate", {
      defaultValue: 18,
      validate: { min: 0, max: 100 },
    }),
    taxAmount: money("taxAmount", { validate: { min: 0 } }),
    total: money("total", { validate: { min: 0 } }),
    profit: money("profit", { validate: { min: 0 } }),
    loss: money("loss", { validate: { min: 0 } }),
    paidAmount: money("paidAmount", { validate: { min: 0 } }),
    remainingAmount: money("remainingAmount", { validate: { min: 0 } }),
    status: {
      type: DataTypes.ENUM("pending", "paid", "partially_paid"),
      defaultValue: "pending",
    },
    paymentMethod: { type: DataTypes.ENUM(...PAYMENT_METHODS), defaultValue: "cash" },
    includeQrCode: { type: DataTypes.BOOLEAN, defaultValue: true },
    includeBankDetails: { type: DataTypes.BOOLEAN, defaultValue: true },
    includeStamp: { type: DataTypes.BOOLEAN, defaultValue: true },
    includeBanner: { type: DataTypes.BOOLEAN, defaultValue: true },
    notes: { type: DataTypes.TEXT },
  },
  {
    tableName: "invoices",
    indexes: [
      { name: "uq_invoice_business_number", unique: true, fields: ["businessId", "invoiceNumber"] },
      { name: "idx_invoices_status", fields: ["status"] },
      { name: "idx_invoices_date", fields: ["date"] },
      { name: "idx_invoices_created", fields: ["createdAt"] },
      { name: "idx_invoices_customer_name", fields: ["customerName"] },
    ],
  }
);

// Associations
Invoice.hasMany(InvoiceItem, {
  as: "items",
  foreignKey: "invoiceId",
  onDelete: "CASCADE",
  hooks: true,
});
InvoiceItem.belongsTo(Invoice, { foreignKey: "invoiceId" });
Invoice.belongsTo(Customer, {
  as: "customer",
  foreignKey: "customerId",
  onDelete: "SET NULL",
});

const ITEM_FIELDS = [
  "description", "sacNumber", "quantity", "rate", "discount", "amount",
  "paymentDate", "paymentMethod", "isPaid",
];

/** Normalise an incoming item (keeps old pre-save behaviour: amount + isPaid derived). */
export const buildItem = (item) => {
  const data = pick(item, ITEM_FIELDS);
  data.sacNumber = item.sacNumber || "";
  data.discount = parseFloat(item.discount) || 0;
  data.quantity = parseFloat(item.quantity);
  data.rate = parseFloat(item.rate);
  data.amount = data.quantity * data.rate - data.discount;
  data.paymentDate = item.paymentDate || null;
  data.paymentMethod = item.paymentMethod || "";
  data.isPaid = !!(data.paymentDate && data.paymentMethod);
  return data;
};

/** Include definition used whenever an invoice is returned to the client. */
export const invoiceIncludes = (customerAttributes) => [
  { model: InvoiceItem, as: "items" },
  { model: Customer, as: "customer", ...(customerAttributes ? { attributes: customerAttributes } : {}) },
];

// Keep the Mongo-like shape: `_id`, populated `customer`, `items[]`
Invoice.prototype.toJSON = function () {
  const { customerId, items, customer, ...rest } = this.get({ plain: true });
  const out = { ...rest };
  if (this.items) out.items = this.items.map((i) => i.toJSON());
  if (this.customer) out.customer = this.customer.toJSON();
  else if (customerId !== undefined) out.customer = customerId ? String(customerId) : null;
  return withId(out);
};

export default Invoice;
