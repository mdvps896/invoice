import { DataTypes } from "sequelize";
import { sequelize } from "@/lib/db";
import { withId } from "@/lib/modelHelpers";

// One row per business. Every other table has a `businessId` pointing here,
// which is what keeps each business's data completely separate.
const Business = sequelize.define(
  "Business",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: { notEmpty: { msg: "Business name is required" } },
      set(v) { this.setDataValue("name", typeof v === "string" ? v.trim() : v); },
    },
  },
  { tableName: "businesses" }
);

Business.prototype.toJSON = function () {
  return withId(this.get({ plain: true }));
};

export default Business;
