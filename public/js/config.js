// @ts-nocheck
const SUPABASE_URL = "https://fqukjfadeejcnoiieiod.supabase.co";
const SUPABASE_KEY = "sb_publishable_umZXHSwqs26TMH5ieXZ7Zw_ALtzFO_X";

window.TSC_PDF_BUCKET = "study-materials";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
window.supabaseClient = db;
window.db = db;

function escapeHtml(text) {
    if (!text) return "";
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function getFilePublicUrl(filePath) {
    const clean = String(filePath || "").trim();
    if (!clean) return "";
    if (/^https?:\/\//i.test(clean)) return clean;

    const bucket = window.TSC_PDF_BUCKET || "study-materials";
    const prefix = bucket + "/";
    const normalizedPath = clean.startsWith(prefix) ? clean.slice(prefix.length) : clean;

    const { data } = db.storage.from(bucket).getPublicUrl(normalizedPath);
    return data && data.publicUrl ? data.publicUrl : "";
}