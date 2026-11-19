// app/api/auth/login/route.js
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { isLocked, recordFail, clearFails } from "@/lib/rateLimit";

export async function POST(req) {
  try {
    console.log("Login API: Starting database connection...");
    
    // Connect to database with better error handling
    await connectToDatabase();
    console.log("Login API: Database connected successfully");

    const { userId, password } = await req.json();
    const isMobile = req.headers.get("x-client") === "mobile";

    // Only plain strings are accepted (blocks object / operator injection)
    if (typeof userId !== "string" || typeof password !== "string" || userId.length > 100 || password.length > 200) {
      return NextResponse.json({ message: "Invalid credentials" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
    const limitKey = `${ip}|${userId.toLowerCase()}`;
    const wait = isLocked(limitKey);
    if (wait) {
      return NextResponse.json(
        { message: `Too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute(s).` },
        { status: 429 }
      );
    }

    // Validate input
    if (!userId || !password) {
      console.log("Login API: Missing userId or password");
      return NextResponse.json(
        { message: "User ID and password are required" },
        { status: 400 }
      );
    }

    // Find user
    const user = await User.findOne({ userId });
    if (!user) {
      recordFail(limitKey);
      return NextResponse.json({ message: "Invalid User ID or password" }, { status: 401 });
    }

    // Verify password
    if (!(await user.verifyPassword(password))) {
      recordFail(limitKey);
      return NextResponse.json(
        { message: "Invalid User ID or password" },
        { status: 401 }
      );
    }

    // Check if JWT_SECRET is set
    if (!process.env.JWT_SECRET) {
      console.error("Login API: JWT_SECRET is not set");
      return NextResponse.json(
        { message: "Server configuration error" },
        { status: 500 }
      );
    }

    clearFails(limitKey);
    // Create JWT token
    const token = jwt.sign(
      { 
        userId: user.userId,
        id: String(user.id) 
      }, 
      process.env.JWT_SECRET, 
      { algorithm: "HS256", expiresIn: isMobile ? "30d" : "1h" }
    );

    // Create response
    const response = NextResponse.json(
      { 
        message: "Login Successful", 
        success: true,
        ...(isMobile ? { token } : {}),
        user: {
          userId: user.userId,
          name: user.name,
          email: user.email
        }
      },
      { status: 200 }
    );

    // Set cookie
    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // Use HTTPS in production
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 // 1 hour
    });

    return response;

  } catch (error) {
    console.error("Login API: Error -", error);
    
    // Provide more specific error messages
    if (error.name === 'SequelizeConnectionError' || error.name === 'SequelizeConnectionRefusedError' || error.name === 'SequelizeHostNotFoundError' || error.name === 'SequelizeConnectionTimedOutError') {
      return NextResponse.json(
        { message: "Database connection failed. Please try again." },
        { status: 503 }
      );
    }
    
    if (error.message && error.message.includes("DB_")) {
      return NextResponse.json(
        { message: "Database configuration error" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}