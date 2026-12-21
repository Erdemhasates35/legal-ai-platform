import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const saveRoute = read("src/app/api/drafting/save/route.ts");
const fileRoute = read("src/app/api/files/[id]/route.ts");

assert.ok(saveRoute.includes("getCurrentProfile"), "Draft save must use the authenticated profile.");
assert.ok(saveRoute.includes("profile.is_approved"), "Draft save must enforce approval.");
assert.ok(saveRoute.includes('from("legal-files")'), "Drafts must use the existing private storage bucket.");
assert.ok(saveRoute.includes("upsert: false"), "Saving a draft must never overwrite an existing file.");
assert.ok(saveRoute.includes("profile.id + \"/drafts/\""), "Storage paths must be derived from the authenticated user id.");
assert.ok(saveRoute.includes("100_000"), "Draft payload size must be bounded.");
assert.ok(saveRoute.includes("storage.remove([storagePath])"), "Storage upload must be rolled back if metadata insertion fails.");
assert.ok(fileRoute.includes("file.user_id !== user.id"), "Draft downloads must enforce file ownership.");
assert.ok(fileRoute.includes("createSignedUrl(file.storage_path, 60)"), "Draft downloads must use short-lived signed URLs.");

console.log("drafting storage and ownership checks: PASS");
