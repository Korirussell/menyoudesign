export function ago(at) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(at)) / 60000));
  if (mins < 1) return "now";
  if (mins < 60) return mins + "m ago";
  const hours = Math.round(mins / 60);
  return hours < 24 ? hours + "h ago" : Math.round(hours / 24) + "d ago";
}
