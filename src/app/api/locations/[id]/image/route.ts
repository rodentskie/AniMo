import type { NextRequest } from "next/server";
import { can } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { getViewUrl } from "@/lib/r2";
import { getCurrentUser } from "@/lib/session";

// Shorter than the presigned URL's 5 minutes, so a cached redirect never points to an expired URL.
const CACHE_CONTROL = "private, max-age=240";

export async function GET(_request: NextRequest, { params }: RouteContext<"/api/locations/[id]/image">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!can(user, "location:Read")) return new Response("Forbidden", { status: 403 });

  const { id } = await params;
  const location = await prisma.location.findUnique({ where: { id }, select: { imageKey: true } });
  if (!location?.imageKey) return new Response("Not found", { status: 404 });

  return new Response(null, {
    status: 302,
    headers: { Location: await getViewUrl(location.imageKey), "Cache-Control": CACHE_CONTROL },
  });
}
