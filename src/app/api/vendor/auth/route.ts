import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createVendorSessionToken,
  VENDOR_COOKIE_NAME,
  VENDOR_SESSION_MAX_AGE_SECONDS,
} from "@/lib/vendorAuth";

export async function POST(req: NextRequest) {
  const expectedPin = process.env.VENDOR_PIN;
  if (!expectedPin) {
    return NextResponse.json(
      { error: "Vendor PIN is not configured on the server." },
      { status: 500 }
    );
  }

  let body: { pin?: string };
  try {
    body = (await req.json()) as { pin?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const submitted = (body.pin ?? "").trim();
  const submittedBuf = Buffer.from(submitted, "utf8");
  const expectedBuf = Buffer.from(expectedPin.trim(), "utf8");

  const isMatch =
    submittedBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(submittedBuf, expectedBuf);

  if (!isMatch) {
    return NextResponse.json(
      { error: "Incorrect PIN. Please try again." },
      { status: 401 }
    );
  }

  const token = createVendorSessionToken();
  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(VENDOR_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: VENDOR_SESSION_MAX_AGE_SECONDS,
    path: "/",
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(VENDOR_COOKIE_NAME);
  return res;
}
