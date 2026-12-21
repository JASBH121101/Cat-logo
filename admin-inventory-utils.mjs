const DEFAULT_PAGE_SIZE = 20;

function flattenSearchValue(value, seen = new WeakSet(), depth = 0) {
  if (value === null || value === undefined || depth > 5) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(item => flattenSearchValue(item, seen, depth + 1)).filter(Boolean).join(" ");
  }
  if (typeof value !== "object") return "";
  if (seen.has(value)) return "";
  seen.add(value);
  return Object.entries(value)
    .map(([key, item]) => key + " " + flattenSearchValue(item, seen, depth + 1))
    .filter(Boolean)
    .join(" ");
}

export function normalizeAdminSearchText(value) {
  return flattenSearchValue(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildAdminProductSearchText(product = {}, perfumeFamilyLabel = value => value) {
  const detail = product?.perfume_details || {};
  const fields = [
    product?.name,
    product?.brand,
    product?.model,
    product?.category,
    product?.subcategory,
    product?.description,
    product?.tags,
    product?.custom_tags,
    product?.specs,
    product?.product_type,
    product?.availability,
    detail.family ? perfumeFamilyLabel(detail.family) : "",
    detail.scent_family,
    detail.concentration,
    detail.volume_ml,
    detail.audience,
    detail.top_notes,
    detail.heart_notes,
    detail.base_notes
  ];
  return normalizeAdminSearchText(fields);
}

export function paginateAdminRows(rows, requestedPage = 1, pageSize = DEFAULT_PAGE_SIZE) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safePageSize = Number.isFinite(Number(pageSize)) && Number(pageSize) > 0
    ? Math.max(1, Math.floor(Number(pageSize)))
    : DEFAULT_PAGE_SIZE;
  const total = safeRows.length;
  const pageCount = Math.max(1, Math.ceil(total / safePageSize));
  const parsedPage = Number(requestedPage);
  const normalizedPage = Number.isFinite(parsedPage) ? Math.floor(parsedPage) : 1;
  const page = Math.min(pageCount, Math.max(1, normalizedPage));
  const startIndex = (page - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, total);

  return {
    items: safeRows.slice(startIndex, endIndex),
    total,
    page,
    pageSize: safePageSize,
    pageCount,
    start: total ? startIndex + 1 : 0,
    end: endIndex,
    hasPrevious: page > 1,
    hasNext: page < pageCount
  };
}
