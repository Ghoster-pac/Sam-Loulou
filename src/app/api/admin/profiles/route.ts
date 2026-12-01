import { adminEmailList, requireAdmin } from "@/lib/admin-server";


type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: string;
  created_at: string;
};

const ROLES = new Set(["admin", "customer"]);

function normalizeEmail(value: string | null | undefined): string {
  return (value || "").trim().toLowerCase();
}

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  const { data, error } = await guard.admin
    .from("profiles")
    .select("id,email,full_name,phone,role,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return Response.json({ error: "Impossible de charger les comptes." }, { status: 500 });
  }

  const profiles = (data || []) as ProfileRow[];
  return Response.json({
    profiles: profiles.map((profile) => ({
      id: profile.id,
      email: profile.email,
      name: profile.full_name || profile.email?.split("@")[0] || "Cliente",
      phone: profile.phone,
      role: profile.role,
      createdAt: profile.created_at,
      official: adminEmailList().includes(normalizeEmail(profile.email)),
    })),
  });
}

export async function PATCH(request: Request) {
  const guard = await requireAdmin(request);
  if (!guard.ok) {
    return Response.json({ error: guard.error }, { status: guard.status });
  }

  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : "";
  const role = typeof body.role === "string" ? body.role : "";

  if (!id || !ROLES.has(role)) {
    return Response.json({ error: "Compte ou rôle invalide." }, { status: 400 });
  }

  const { data: target, error: targetError } = await guard.admin
    .from("profiles")
    .select("id,email,role")
    .eq("id", id)
    .maybeSingle();

  if (targetError || !target) {
    return Response.json({ error: "Compte introuvable." }, { status: 404 });
  }

  const email = normalizeEmail(target.email);
  const official = adminEmailList().includes(email);

  if (role !== "admin" && target.role === "admin") {
    if (official) {
      return Response.json(
        { error: "Ce compte est un administrateur officiel : son rôle ne peut pas être retiré." },
        { status: 400 }
      );
    }

    const { data: admins } = await guard.admin
      .from("profiles")
      .select("id,email")
      .eq("role", "admin");

    const remaining = new Set(
      (admins || [])
        .filter((profile) => profile.id !== id)
        .map((profile) => normalizeEmail(profile.email))
        .filter(Boolean)
    );
    adminEmailList().forEach((adminEmail) => remaining.add(adminEmail));

    if (remaining.size === 0) {
      return Response.json(
        { error: "Impossible de retirer le dernier administrateur." },
        { status: 400 }
      );
    }
  }

  const { error } = await guard.admin.from("profiles").update({ role }).eq("id", id);
  if (error) {
    return Response.json({ error: "Mise à jour du rôle impossible." }, { status: 500 });
  }

  return Response.json({ ok: true, id, role });
}
