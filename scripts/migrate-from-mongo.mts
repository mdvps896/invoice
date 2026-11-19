// One-time data copy: MongoDB -> MySQL (MongoDB is only read, never modified).
//
// Usage (PowerShell):
//   $env:MONGO_URL="mongodb+srv://user:pass@cluster/dbname"
//   npx tsx --tsconfig jsconfig.json --env-file=.env scripts/migrate-from-mongo.mts
//
// Tables that already contain rows are skipped (customers, products, spendings, settings, users);
// invoices are skipped per invoiceNumber, so re-running never duplicates data.
import { MongoClient } from "mongodb";
// The project files are CommonJS-flavoured when run outside Next, so unwrap default exports
const unwrap = (m: any) => (m && m.default && m.default.default ? m.default : m);
const dbMod: any = unwrap(await import("@/lib/db"));
const models: any = await import("@/models/index");
const helpers: any = await import("@/lib/modelHelpers");
const connectToDatabase = dbMod.default;
const { User, Customer, Product, CustomSpending, Settings, Invoice, InvoiceItem } = models.default ?? models;
const { pick } = helpers.default ?? helpers;

const MONGO_URL = process.env.MONGO_URL;
if (!MONGO_URL) {
  console.error("Set MONGO_URL first (see usage at the top of this file)");
  process.exit(1);
}

const sequelize = await connectToDatabase(); // also creates missing tables
const mongo = new MongoClient(MONGO_URL);
await mongo.connect();
const db = mongo.db();

const report = [];
const stamps = (d) => ({
  createdAt: d.createdAt || new Date(),
  updatedAt: d.updatedAt || d.createdAt || new Date(),
});
const saveOpts = { silent: true };

async function copySimple(label, collection, Model, toRow) {
  const docs = await db.collection(collection).find({}).toArray();
  if ((await Model.count()) > 0) {
    report.push(`${label}: skipped (MySQL table already has data) — Mongo ${docs.length}`);
    return new Map();
  }
  const idMap = new Map();
  for (const d of docs) {
    const row = await Model.create({ ...toRow(d), ...stamps(d) }, saveOpts);
    idMap.set(String(d._id), row.id);
  }
  report.push(`${label}: Mongo ${docs.length} -> MySQL ${await Model.count()}`);
  return idMap;
}

await copySimple("users", "users", User, (d) => pick(d, ["userId", "password"]));

const customerIds = await copySimple("customers", "customers", Customer, (d) =>
  Customer.fromApi(d)
);
await copySimple("products", "products", Product, (d) => Product.fromApi(d));
await copySimple("custom spendings", "customspendings", CustomSpending, (d) =>
  CustomSpending.fromApi(d)
);
await copySimple("settings", "settings", Settings, (d) => Settings.fromApi(d));

// If customers were skipped (already migrated) rebuild the id map by name
if (customerIds.size === 0) {
  const mongoCustomers = await db.collection("customers").find({}).toArray();
  for (const mc of mongoCustomers) {
    const row = await Customer.findOne({ where: { name: mc.name } });
    if (row) customerIds.set(String(mc._id), row.id);
  }
}
const customerByName = new Map(
  (await Customer.findAll({ attributes: ["id", "name"] })).map((c) => [c.name, c.id])
);

// ---- invoices + items ----
const invoices = await db.collection("invoices").find({}).toArray();
let migrated = 0;
let skipped = 0;
for (const d of invoices) {
  if (await Invoice.findOne({ where: { invoiceNumber: d.invoiceNumber } })) {
    skipped++;
    continue;
  }
  const customerId =
    (d.customer && customerIds.get(String(d.customer))) ||
    customerByName.get(d.customerName) ||
    null;

  await sequelize.transaction(async (transaction) => {
    const inv = await Invoice.create(
      {
        ...pick(d, [
          "invoiceNumber", "customerName", "customerEmail", "customerCountry",
          "customerPhoneCode", "customerPhone", "customerAddress", "date", "dueDate",
          "currency", "billingType", "subtotal", "taxRate", "taxAmount", "total",
          "profit", "loss", "paidAmount", "remainingAmount", "status", "paymentMethod",
          "includeQrCode", "includeBankDetails", "includeStamp", "includeBanner", "notes",
        ]),
        customerId,
        ...stamps(d),
      },
      { transaction, ...saveOpts }
    );
    const items = (d.items || []).map((i) => ({
      ...pick(i, [
        "description", "sacNumber", "quantity", "rate", "discount", "amount",
        "paymentDate", "paymentMethod", "isPaid",
      ]),
      invoiceId: inv.id,
    }));
    await InvoiceItem.bulkCreate(items, { transaction });
  });
  migrated++;
}
report.push(
  `invoices: Mongo ${invoices.length} -> migrated ${migrated}, already present ${skipped}, MySQL total ${await Invoice.count()}`
);
report.push(`invoice items in MySQL: ${await InvoiceItem.count()}`);

console.log("\n=== Migration report ===");
report.forEach((l) => console.log(l));

await mongo.close();
await sequelize.close();
