import { DataTypes } from "sequelize";
import { sequelize } from "@/lib/db";
import { withId, pick } from "@/lib/modelHelpers";

const Customer = sequelize.define(
  "Customer",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    businessId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: { notEmpty: { msg: "Customer name is required" } },
      set(v) { this.setDataValue("name", typeof v === "string" ? v.trim() : v); },
    },
    email: {
      type: DataTypes.STRING(255),
      set(v) { this.setDataValue("email", typeof v === "string" ? v.trim().toLowerCase() : v); },
    },
    phone: {
      type: DataTypes.STRING(50),
      set(v) { this.setDataValue("phone", typeof v === "string" ? v.trim() : v); },
    },
    street: DataTypes.STRING(255),
    city: DataTypes.STRING(100),
    state: DataTypes.STRING(100),
    country: { type: DataTypes.STRING(100), defaultValue: "India" },
    pincode: DataTypes.STRING(20),
    gstin: {
      type: DataTypes.STRING(50),
      set(v) { this.setDataValue("gstin", typeof v === "string" ? v.trim().toUpperCase() : v); },
    },
  },
  { tableName: "customers", indexes: [{ fields: ["businessId"] }] }
);

// Convert API body ({ address: {...} }) to table columns
Customer.fromApi = (body = {}) => {
  const data = pick(body, ["name", "email", "phone", "gstin"]);
  Object.assign(data, pick(body.address || {}, ["street", "city", "state", "country", "pincode"]));
  return data;
};

// Keep the nested `address` shape for the frontend
Customer.prototype.toJSON = function () {
  const { street, city, state, country, pincode, ...rest } = this.get({ plain: true });
  return withId({ ...rest, address: { street, city, state, country, pincode } });
};

export default Customer;
