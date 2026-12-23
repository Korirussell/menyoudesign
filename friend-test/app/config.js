const LIVE = "https://shztjiprabaprzioqhrt.supabase.co/functions/v1/api";
export const KITCHEN = location.hostname === "localhost" ? location.origin + "/functions/v1/api" : LIVE;
