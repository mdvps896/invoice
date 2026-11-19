import { DataTypes } from "sequelize";
import { sequelize } from "@/lib/db";
import { withId, money, pick } from "@/lib/modelHelpers";

const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    businessId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: { notEmpty: { msg: "Product name is required" } },
      set(v) { this.setDataValue("name", typeof v === "string" ? v.trim() : v); },
    },
    description: DataTypes.TEXT,
    rate: money("rate", { validate: { min: { args: [0], msg: "Rate must be >= 0" } } }),
    currency: {
      type: DataTypes.ENUM("INR", "USD", "EUR", "GBP"),
      allowNull: false,
      defaultValue: "INR",
    },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  { tableName: "products", indexes: [{ fields: ["businessId"] }] }
);

Product.fromApi = (body = {}) =>
  pick(body, ["name", "description", "rate", "currency", "isActive"]);

Product.prototype.toJSON = function () {
  return withId(this.get({ plain: true }));
};

export default Product;
