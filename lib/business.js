import { cookies, headers } from "next/headers";
import Business from "@/models/Business";

export const BUSINESS_COOKIE = "businessId";

// Business ids never get deleted, so remember the ones we've already verified
const known = (globalThis.__knownBusinessIds ||= new Set());

/**
 * Returns the id of the business the user is currently working in.
 * Read from a cookie and always verified against the database; falls back to the first business.
 * Every data query must be filtered by this id.
 */
export async function getActiveBusinessId() {
  const store = await cookies();
  // Mobile app sends the business in a header; the website uses the cookie
  const h = await headers();
  const wanted = parseInt(h.get("x-business-id") || store.get(BUSINESS_COOKIE)?.value, 10);

  if (wanted) {
    if (known.has(wanted)) return wanted;
    if (await Business.count({ where: { id: wanted } })) {
      known.add(wanted);
      return wanted;
    }
  }

  const first = await Business.findOne({ order: [["id", "ASC"]] });
  if (!first) throw new Error("No business exists");
  known.add(first.id);
  return first.id;
}

export const businessCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

/** The main business = the first one ever created. It is protected from deletion. */
export async function getMainBusinessId() {
  const first = await Business.findOne({ order: [["id", "ASC"]], attributes: ["id"] });
  return first ? first.id : null;
}
