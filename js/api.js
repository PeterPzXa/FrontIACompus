// js/api.js

// Función genérica para hacer fetch con manejo básico de errores
async function apiGet(url) {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} – ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (err) {
    console.error("Error llamando a la API:", err);
    throw err;
  }
}

/**
 * Obtiene la lista de pedidos desde:
 * GET http://100.29.238.210:5550/api/orders
 *
 * La API devuelve:
 *  {
 *    "statusExec": true,
 *    "msg": "OK",
 *    "data": [ ... filas de vw_orders_summary ... ]
 *  }
 */
async function fetchOrders() {
  const result = await apiGet(ORDERS_ENDPOINT);

  if (!result || result.statusExec !== true) {
    throw new Error(result?.msg || "No se pudieron obtener los pedidos.");
  }

  // result.data = array de pedidos (vw_orders_summary)
  return result.data || [];
}

/**
 * Obtiene el detalle de un pedido:
 * GET http://100.29.238.210:5550/api/orders/{order_id}
 *
 * La API devuelve:
 *  {
 *    "statusExec": true,
 *    "msg": "OK",
 *    "data": {
 *       "order": { ... },
 *       "items": [ ... ]
 *    }
 *  }
 */
async function fetchOrderDetail(orderId) {
  if (!orderId) {
    throw new Error("orderId es requerido para obtener el detalle.");
  }

  const url = ORDER_DETAIL_ENDPOINT(orderId);
  const result = await apiGet(url);

  if (!result || result.statusExec !== true) {
    throw new Error(result?.msg || "No se pudo obtener el detalle del pedido.");
  }

  return result.data || { order: null, items: [] };
}
