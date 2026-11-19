import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { readImage, MIME_BY_EXT, SAFE_NAME } from "@/lib/imageStorage";

// GET - serve a locally stored image (logo, stamp, QR code). Requires a logged-in user.
export async function GET(request, { params }) {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer /, "");
  const token = request.cookies.get("token")?.value || bearer;
  try {
    jwt.verify(token || "", process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { name } = await params;
  if (!SAFE_NAME.test(name)) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const data = await readImage(name);
  if (!data) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const ext = name.split(".").pop();
  return new Response(data, {
    headers: {
      "Content-Type": MIME_BY_EXT[ext],
      // File names are unique (random), so the content never changes
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
