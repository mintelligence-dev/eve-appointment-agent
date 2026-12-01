// Service Account ของ Google ที่ใช้ร่วมกันระหว่าง Calendar (จองคิว) และ Sheets (อ่านข้อมูลร้าน)
//
// settings.google (see settings.ts), one of:
//   clientEmail + privateKey = client_email and private_key from the JSON key file
//   serviceAccountKey        = the whole JSON key on one line (older form)
// scope: calendar.events (อ่าน/สร้าง/แก้ event) + spreadsheets.readonly (อ่าน Sheet อย่างเดียว)

import { auth } from "@googleapis/calendar";

import { appointmentSettings } from "./settings.js";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/spreadsheets.readonly",
];

export class GoogleNotConfiguredError extends Error {
  constructor(missing: string[]) {
    super(`Google is not configured: set ${missing.join(", ")}`);
    this.name = "GoogleNotConfiguredError";
  }
}

type ServiceAccountClient = InstanceType<typeof auth.JWT>;

let cached: ServiceAccountClient | undefined;

// private key ใน env มักมาเป็น \n แบบตัวอักษร (เช่นใน .env.local หรือ copy จาก JSON)
// หรือถูกครอบด้วยเครื่องหมายคำพูดตอนวางในหน้า Vercel แปลงให้เป็น PEM หลายบรรทัด
function normalizePrivateKey(raw: string): string {
  return raw
    .trim()
    .replace(/^(["'])([\s\S]*)\1$/, "$2")
    .replace(/\\n/g, "\n");
}

function readCredentials(): { email: string; key: string } {
  const google = appointmentSettings().google ?? {};
  const email = google.clientEmail?.trim();
  const privateKey = google.privateKey?.trim();
  if (email || privateKey) {
    if (!email) throw new GoogleNotConfiguredError(["google.clientEmail"]);
    if (!privateKey) throw new GoogleNotConfiguredError(["google.privateKey"]);
    const key = normalizePrivateKey(privateKey);
    if (!key.includes("PRIVATE KEY")) {
      throw new Error("google.privateKey ต้องเป็นค่า private_key ทั้งหมด ตั้งแต่ -----BEGIN PRIVATE KEY-----");
    }
    return { email, key };
  }

  const rawKey = google.serviceAccountKey?.trim();
  if (!rawKey) throw new GoogleNotConfiguredError(["google.clientEmail", "google.privateKey"]);

  let json: { client_email?: string; private_key?: string };
  try {
    json = JSON.parse(rawKey);
  } catch {
    throw new Error("google.serviceAccountKey ไม่ใช่ JSON ที่ถูกต้อง");
  }
  if (!json.client_email || !json.private_key) {
    throw new Error("google.serviceAccountKey ไม่มี client_email หรือ private_key");
  }
  return { email: json.client_email, key: json.private_key };
}

export function getServiceAccount(): ServiceAccountClient {
  if (cached) return cached;
  const { email, key } = readCredentials();
  cached = new auth.JWT({ email, key, scopes: SCOPES });
  return cached;
}
