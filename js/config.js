// js/config.js

// =========================
// CONFIGURACIÓN GLOBAL API
// =========================

// Base de la API (sin la parte /api/orders)
const API_BASE_URL = "http://100.29.238.210:5550";

// Endpoints
const ORDERS_ENDPOINT = `${API_BASE_URL}/api/orders`;        // GET lista, POST crea (ya lo usas en n8n)
const ORDER_DETAIL_ENDPOINT = (orderId) => `${API_BASE_URL}/api/orders/${orderId}`;

// =========================
// HELPERS GENERALES
// =========================

// Formatear cantidades en MXN
function formatCurrencyMXN(value) {
  if (value === null || value === undefined || isNaN(value)) return "-";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 0,
  }).format(value);
}

// Formatear fecha (asumiendo que viene en formato DATETIME MySQL o ISO)
function formatDateTime(value) {
  if (!value) return "-";
  // Intentamos parsear: si ya viene tipo '2025-11-28T01:23:45', funciona directo,
  // si viene '2025-11-28 01:23:45', reemplazamos el espacio por 'T'.
  let normalized = value.replace(" ", "T");
  const date = new Date(normalized);
  if (isNaN(date.getTime())) return value; // si no se puede parsear, regresamos el original

  return date.toLocaleString("es-MX", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Badge para nivel de presupuesto
function renderBudgetBadge(level) {
  if (!level) return '<span class="badge bg-secondary-subtle text-secondary-emphasis">N/D</span>';

  const lvl = level.toLowerCase();
  if (lvl === "bajo") {
    return '<span class="badge bg-success-subtle text-success-emphasis">Bajo</span>';
  } else if (lvl === "medio") {
    return '<span class="badge bg-warning-subtle text-warning-emphasis">Medio</span>';
  } else if (lvl === "alto") {
    return '<span class="badge bg-danger-subtle text-danger-emphasis">Alto</span>';
  }

  return `<span class="badge bg-secondary-subtle text-secondary-emphasis">${level}</span>`;
}
