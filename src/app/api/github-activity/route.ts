import { NextRequest, NextResponse } from "next/server";
import { getGithubActivity } from "@/lib/github";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = process.env.GITHUB_TOKEN;
  const fallbackUsername = process.env.GITHUB_USERNAME;
  const fallbackOrg = process.env.GITHUB_ORG ?? "Wendor-in";

  if (!token || !fallbackUsername) {
    return NextResponse.json(
      {
        error:
          "Missing GITHUB_TOKEN or GITHUB_USERNAME in environment variables.",
      },
      { status: 400 },
    );
  }

  try {
    const userParam = request.nextUrl.searchParams.get("user")?.trim();
    const orgParam = request.nextUrl.searchParams.get("org")?.trim();
    const startParam = request.nextUrl.searchParams.get("start")?.trim();
    const endParam = request.nextUrl.searchParams.get("end")?.trim();
    const username =
      userParam && userParam.length > 0 ? userParam : fallbackUsername;
    const org = orgParam && orgParam.length > 0 ? orgParam : fallbackOrg;
    const data = await getGithubActivity(
      username,
      token,
      org,
      startParam || undefined,
      endParam || undefined,
    );
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
