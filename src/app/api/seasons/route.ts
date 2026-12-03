import { NextResponse } from "next/server";
import { getSeasonSnapshot } from "@/lib/seasons-server";


export async function GET() {
  const snapshot = await getSeasonSnapshot();
  const activeSeasons = snapshot.seasons.filter((season) => season.active);
  return NextResponse.json(
    {
      now: snapshot.now,
      seasons: activeSeasons,
      active: snapshot.active,
      upcoming: snapshot.upcoming,
      promoCode: snapshot.promoCode,
      discountPercent: snapshot.discountPercent,
      promos: snapshot.promos,
    },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
