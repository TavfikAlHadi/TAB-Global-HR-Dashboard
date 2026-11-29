// Upsert one SOP from content/sops/<slug>.md without reseeding (seed wipes every table).
// Run: npx tsx --env-file=.env.local scripts/upsert-sop.mts <slug>
import { createClient } from "@supabase/supabase-js";
import matter from "gray-matter";
import { readFileSync } from "node:fs";
const slug = process.argv[2];
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data, content } = matter(readFileSync(`content/sops/${slug}.md`, "utf8"));
const { data: owner, error: oe } = await db.from("employees").select("id").eq("full_name", data.owner).single();
if (oe) throw oe;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v));
const { error } = await db.from("sops").upsert({
  slug, title: data.title, department_id: data.department, brand_id: data.brand === "all" ? null : data.brand,
  owner_id: owner.id, last_updated: iso(data.last_updated), tags: data.tags ?? [], sharepoint_url: data.sharepoint_url ?? null, body_md: content.trim(),
}, { onConflict: "slug" });
if (error) throw error;
const { count } = await db.from("sops").select("*", { count: "exact", head: true });
console.log("upserted", slug, "| total sops:", count);
