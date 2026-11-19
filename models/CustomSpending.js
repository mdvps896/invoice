import { DataTypes } from "sequelize";
import { sequelize } from "@/lib/db";
import { withId, money, pick, CURRENCIES, PAYMENT_METHODS } from "@/lib/modelHelpers";

const CustomSpending = sequelize.define(
  "CustomSpending",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    businessId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    description: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: { notEmpty: { msg: "Description is required" } },
      set(v) { this.setDataValue("description", typeof v === "string" ? v.trim() : v); },
    },
    amount: money("amount", { validate: { min: { args: [0], msg: "Amount must be >= 0" } } }),
    currency: { type: DataTypes.ENUM(...CURRENCIES), allowNull: false, defaultValue: "INR" },
    date: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    paymentMethod: { type: DataTypes.ENUM(...PAYMENT_METHODS), defaultValue: "cash" },
    notes: { type: DataTypes.TEXT },
    vendor: { type: DataTypes.STRING(255), defaultValue: "" },
    isRecurring: { type: DataTypes.BOOLEAN, defaultValue: false },
    recurrencePeriod: {
      type: DataTypes.ENUM("daily", "weekly", "monthly", "quarterly", "yearly", ""),
      defaultValue: "",
    },
  },
  { tableName: "custom_spendings", indexes: [{ fields: ["businessId"] }] }
);

CustomSpending.fromApi = (body = {}) =>
  pick(body, [
    "description", "amount", "currency", "date", "paymentMethod",
    "notes", "vendor", "isRecurring", "recurrencePeriod",
  ]);

CustomSpending.prototype.toJSON = function () {
  const v = this.get({ plain: true });
  return withId({ ...v, notes: v.notes ?? "" });
};

export default CustomSpending;
