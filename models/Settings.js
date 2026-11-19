import { DataTypes } from "sequelize";
import { sequelize } from "@/lib/db";
import { withId, pick } from "@/lib/modelHelpers";

const DEFAULT_TERMS = [
  "1. Payment is due within 15 days of invoice date.",
  "2. Late payments are subject to interest charges of 1.5% per month.",
  "3. All taxes as applicable by government regulations.",
  "4. Goods once sold will not be taken back.",
].join("\n");

const str = (len = 255, def = "") => ({ type: DataTypes.STRING(len), defaultValue: def });
const url = () => ({ type: DataTypes.TEXT, defaultValue: null });
const pid = () => ({ type: DataTypes.STRING(255), defaultValue: null });

const Settings = sequelize.define(
  "Settings",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    businessId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    companyName: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "MD Consultancy" },
    gstNumber: str(50),
    phone: str(50),
    email: str(255),
    website: str(255),

    // address
    addressStreet: str(255),
    addressCity: str(100),
    addressState: str(100),
    addressPincode: str(20),
    addressCountry: str(100, "India"),

    termsAndConditions: { type: DataTypes.TEXT, defaultValue: DEFAULT_TERMS },

    // bank details
    bankAccountName: str(255),
    bankName: str(255),
    bankAccountNumber: str(100),
    bankIfscCode: str(50),
    bankBranch: str(255),

    // Cloudinary assets
    logoUrl: url(),
    logoPublicId: pid(),
    stampUrl: url(),
    stampPublicId: pid(),
    qrCodeUrl: url(),
    qrCodePublicId: pid(),
  },
  { tableName: "settings", indexes: [{ fields: ["businessId"] }] }
);

const ADDRESS_MAP = {
  street: "addressStreet",
  city: "addressCity",
  state: "addressState",
  pincode: "addressPincode",
  country: "addressCountry",
};
const BANK_MAP = {
  accountName: "bankAccountName",
  bankName: "bankName",
  accountNumber: "bankAccountNumber",
  ifscCode: "bankIfscCode",
  branch: "bankBranch",
};
const ASSETS = ["logo", "stamp", "qrCode"];

// Convert nested API body to flat columns
Settings.fromApi = (body = {}) => {
  const data = pick(body, [
    "companyName", "gstNumber", "phone", "email", "website", "termsAndConditions",
  ]);
  for (const [k, col] of Object.entries(ADDRESS_MAP))
    if (body.address && body.address[k] !== undefined) data[col] = body.address[k];
  for (const [k, col] of Object.entries(BANK_MAP))
    if (body.bankDetails && body.bankDetails[k] !== undefined) data[col] = body.bankDetails[k];
  for (const a of ASSETS) {
    if (body[a] && typeof body[a] === "object") {
      if (body[a].url !== undefined) data[`${a}Url`] = body[a].url;
      if (body[a].public_id !== undefined) data[`${a}PublicId`] = body[a].public_id;
    }
  }
  return data;
};

// Nested shape expected by the frontend / PDF generators
Settings.prototype.toJSON = function () {
  const v = this.get({ plain: true });
  const out = {
    id: v.id,
    companyName: v.companyName,
    gstNumber: v.gstNumber,
    phone: v.phone,
    email: v.email,
    website: v.website,
    address: {},
    termsAndConditions: v.termsAndConditions,
    bankDetails: {},
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  };
  for (const [k, col] of Object.entries(ADDRESS_MAP)) out.address[k] = v[col];
  for (const [k, col] of Object.entries(BANK_MAP)) out.bankDetails[k] = v[col];
  for (const a of ASSETS) out[a] = { url: v[`${a}Url`], public_id: v[`${a}PublicId`] };
  return withId(out);
};

// Singleton settings row
Settings.getSettings = async function (businessId) {
  let settings = await this.findOne({ where: { businessId } });
  if (!settings) {
    const { default: Business } = await import("@/models/Business");
    const business = await Business.findByPk(businessId);
    settings = await this.create({ businessId, companyName: business ? business.name : undefined });
  }
  return settings;
};

export default Settings;
