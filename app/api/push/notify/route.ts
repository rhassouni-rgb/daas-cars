import { NextResponse } from "next/server";
import { createClient } from "next-sanity";
import * as webpush from "web-push";
import { apiVersion, dataset, projectId } from "@/sanity/env";

const client = createClient({
  projectId,
  dataset,
  apiVersion,
  token: process.env.SANITY_API_WRITE_TOKEN,
  useCdn: false,
});

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("x-webhook-secret");
    if (authHeader !== process.env.SANITY_WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    webpush.setVapidDetails(
      "mailto:contact@daascars.dz",
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!
    );

    const body = await req.json();
    const docType = body?._type;
    const itemTitle = body?.title || body?.name || "عرض جديد في المعرض";

    const notificationPayload = JSON.stringify({
      title: docType === "story" ? "ستوري جديدة (24 ساعة) 🔥" : "سيارة جديدة وصلت للمعرض 🚗",
      body: itemTitle,
      url: "/",
      badge: 1,
    });

    const subscriptions = await client.fetch(
      `*[_type == "pushSubscription"]{ _id, endpoint, keys }`
    );

    const results = await Promise.allSettled(
      subscriptions.map(async (sub: { _id: string; endpoint: string; keys: webpush.PushSubscription["keys"] }) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            notificationPayload
          );
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await client.delete(sub._id);
          }
        }
      })
    );

    return NextResponse.json({ sent: results.length });
  } catch (error) {
    console.error("Notify error:", error);
    return NextResponse.json({ error: "Failed to notify" }, { status: 500 });
  }
}