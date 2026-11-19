import { DataTypes } from "sequelize";
import bcrypt from "bcryptjs";
import { sequelize } from "@/lib/db";
import { withId } from "@/lib/modelHelpers";

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(255), allowNull: false },
  },
  {
    tableName: "users",
    hooks: {
      // Never store plain text: hash whenever the password is set/changed
      beforeSave: async (user) => {
        if (user.changed("password") && !isHash(user.password)) {
          user.password = await bcrypt.hash(user.password, 12);
        }
      },
    },
  }
);

const isHash = (v) => typeof v === "string" && /^\$2[aby]\$\d{2}\$.{53}$/.test(v);

// Compare a plain password with the stored bcrypt hash
User.prototype.verifyPassword = function (plain) {
  return isHash(this.password) ? bcrypt.compare(plain, this.password) : Promise.resolve(false);
};

User.prototype.toJSON = function () {
  const { password, ...rest } = this.get({ plain: true });
  return withId(rest);
};

export default User;
