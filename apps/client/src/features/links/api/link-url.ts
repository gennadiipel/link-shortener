export function linkUrl(baseUrl: string, code?: string) {
  const links = `${baseUrl.replace(/\/+$/, "")}/links`;
  return code === undefined ? links : `${links}/${encodeURIComponent(code)}`;
}
