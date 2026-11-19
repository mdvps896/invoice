import { DataTypes } from "sequelize";

// DECIMAL columns come back from MySQL as strings; always expose them as numbers
export const money = (field, options = {}) => ({
  type: DataTypes.DECIMAL(15, 2),
  allowNull: false,
  defaultValue: 0,
  get() {
    const v = this.getDataValue(field);
    return v === null || v === undefined ? v : Number(v);
  },
  ...options,
});

// Add the Mongo-style `_id` (string) the frontend relies on
export const withId = (obj) =>
  obj && obj.id !== undefined ? { ...obj, _id: String(obj.id) } : obj;

// Copy only whitelisted keys that are present in the source
export const pick = (src = {}, keys) => {
  const out = {};
  for (const k of keys) if (src[k] !== undefined) out[k] = src[k];
  return out;
};

export const CURRENCIES = [
  "INR", "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY", "SGD",
  "AED", "SAR", "QAR", "KRW", "THB", "MYR", "IDR", "PHP", "VND", "BDT",
  "PKR", "LKR", "NPR", "MMK", "BRL", "RUB", "ZAR",
];

export const PAYMENT_METHODS = ["cash", "upi", "bank_transfer", "card", "cheque", "other"];

// Format Sequelize validation errors like the old API did
export const validationMessages = (error) =>
  (error.errors || []).map((e) => e.message);
