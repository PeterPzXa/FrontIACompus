// js/app.js

document.addEventListener("DOMContentLoaded", () => {
  const tableBody = document.querySelector("#ordersTable tbody");
  const refreshBtn = document.getElementById("refreshBtn");
  const emptyState = document.getElementById("emptyState");

  const orderDetailModalEl = document.getElementById("orderDetailModal");
  const orderHeaderEl = document.getElementById("orderHeader");
  const orderItemsEl = document.getElementById("orderItems");
  let orderDetailModal = null;

  if (orderDetailModalEl) {
    orderDetailModal = new bootstrap.Modal(orderDetailModalEl);
  }

  // =========================
  // Cargar lista de pedidos
  // =========================
  async function loadOrders() {
    if (!tableBody) return;

    // Estado de "cargando" en botón
    const originalBtnText = refreshBtn ? refreshBtn.innerHTML : "";
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Cargando...';
    }

    tableBody.innerHTML = "";
    if (emptyState) emptyState.classList.add("d-none");

    try {
      const orders = await fetchOrders();

      if (!orders.length) {
        if (emptyState) emptyState.classList.remove("d-none");
        return;
      }

      for (const order of orders) {
        const tr = document.createElement("tr");

        const fullName = order.full_name || "Sin nombre";
        const username = order.telegram_username
          ? `@${order.telegram_username}`
          : "";
        const userText = username
          ? `${fullName} (${username})`
          : fullName;

        const total = formatCurrencyMXN(order.estimated_total);
        const budgetBadge = renderBudgetBadge(order.budget_level);
        const createdAt = formatDateTime(order.created_at);

        tr.innerHTML = `
          <td class="fw-semibold">#${order.order_id}</td>
          <td>
            <div class="d-flex flex-column">
              <span>${userText}</span>
              <small class="text-muted">TG ID: ${order.telegram_user_id}</small>
            </div>
          </td>
          <td>
            <span class="badge bg-info-subtle text-info-emphasis">
              <i class="fa-solid fa-boxes-stacked me-1"></i>
              ${order.items_count || 0}
            </span>
          </td>
          <td>${total}</td>
          <td>${budgetBadge}</td>
          <td>${createdAt}</td>
          <td class="text-center">
            <button class="btn btn-sm btn-outline-primary view-detail-btn">
              <i class="fa-solid fa-eye me-1"></i> Ver detalle
            </button>
          </td>
        `;

        const btn = tr.querySelector(".view-detail-btn");
        if (btn) {
          btn.addEventListener("click", () => {
            openOrderDetail(order.order_id);
          });
        }

        tableBody.appendChild(tr);
      }
    } catch (error) {
      console.error("Error al cargar pedidos:", error);
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center text-danger py-3">
            <i class="fa-solid fa-triangle-exclamation me-2"></i>
            Error al cargar los pedidos. Revisa la consola o la API.
          </td>
        </tr>
      `;
    } finally {
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = originalBtnText;
      }
    }
  }

  // =========================
  // Abrir detalle de pedido
  // =========================
  async function openOrderDetail(orderId) {
    if (!orderDetailModal) return;

    // Estado inicial del modal (mientras se carga)
    orderHeaderEl.innerHTML = `
      <div class="d-flex align-items-center justify-content-between">
        <div>
          <h5 class="mb-1">
            Cargando pedido #${orderId}...
          </h5>
          <p class="text-muted mb-0">Obteniendo información desde la API.</p>
        </div>
        <div class="spinner-border text-light" role="status">
          <span class="visually-hidden">Cargando...</span>
        </div>
      </div>
    `;
    orderItemsEl.innerHTML = "";

    orderDetailModal.show();

    try {
      const data = await fetchOrderDetail(orderId);
      const header = data.order;
      const items = data.items || [];

      if (!header) {
        orderHeaderEl.innerHTML = `
          <div class="alert alert-danger mb-0">
            <i class="fa-solid fa-triangle-exclamation me-1"></i>
            No se encontró la información del pedido.
          </div>
        `;
        return;
      }

      // ===== Encabezado =====
      const total = formatCurrencyMXN(header.estimated_total);
      const budgetBadge = renderBudgetBadge(header.budget_level);
      const createdAt = formatDateTime(header.order_created_at);
      const status = header.status || "pending";
      const fullName = header.full_name || "Sin nombre";
      const username = header.telegram_username
        ? `@${header.telegram_username}`
        : "";

      const statusBadge = (() => {
        const st = (status || "").toLowerCase();
        if (st === "pending") {
          return '<span class="badge bg-warning-subtle text-warning-emphasis">Pendiente</span>';
        } else if (st === "processed") {
          return '<span class="badge bg-success-subtle text-success-emphasis">Procesado</span>';
        } else if (st === "canceled") {
          return '<span class="badge bg-danger-subtle text-danger-emphasis">Cancelado</span>';
        }
        return `<span class="badge bg-secondary-subtle text-secondary-emphasis">${status}</span>`;
      })();

      orderHeaderEl.innerHTML = `
        <div class="row g-3 align-items-center">
          <div class="col-md-8">
            <h5 class="mb-1">
              Pedido #${header.order_id} ${statusBadge}
            </h5>
            <p class="mb-1">
              <i class="fa-solid fa-user me-1"></i>
              <strong>${fullName}</strong>
              ${username ? `<span class="text-muted">(${username})</span>` : ""}
            </p>
            <p class="mb-0 text-muted">
              <i class="fa-solid fa-calendar-days me-1"></i>
              Creado: ${createdAt}
            </p>
          </div>
          <div class="col-md-4 text-md-end">
            <p class="mb-1">
              <span class="text-muted">Presupuesto: </span>
              ${budgetBadge}
            </p>
            <p class="mb-0">
              <span class="text-muted">Total estimado: </span>
              <span class="item-price">${total}</span>
            </p>
          </div>
        </div>
      `;

      // ===== Items =====
      if (!items.length) {
        orderItemsEl.innerHTML = `
          <div class="col-12">
            <div class="alert alert-secondary mb-0">
              <i class="fa-regular fa-folder-open me-1"></i>
              Este pedido no tiene componentes registrados.
            </div>
          </div>
        `;
        return;
      }

      orderItemsEl.innerHTML = "";
      items.forEach((item) => {
        const col = document.createElement("div");
        col.className = "col-12 col-md-6";

        const price = formatCurrencyMXN(item.estimated_price);
        const category = item.category || "N/D";
        const notes = item.notes || "";
        const createdItem = formatDateTime(item.item_created_at);
        const amazonUrl = item.amazon_url || null;

        col.innerHTML = `
          <div class="item-card h-100">
            <div class="d-flex flex-column h-100 justify-content-between">
              <div>
                <div class="d-flex justify-content-between align-items-start mb-1">
                  <div>
                    <div class="item-title">${item.name}</div>
                    <div class="item-meta">
                      <i class="fa-solid fa-tag me-1"></i>${category}
                    </div>
                  </div>
                  <div class="text-end">
                    <div class="item-price">${price}</div>
                    <small class="text-muted">Creado: ${createdItem}</small>
                  </div>
                </div>
                ${
                  notes
                    ? `<p class="mt-2 mb-1 small text-muted">
                        <i class="fa-regular fa-comment-dots me-1"></i>${notes}
                      </p>`
                    : ""
                }
              </div>
              <div class="mt-2 d-flex justify-content-between align-items-center">
                ${
                  amazonUrl
                    ? `<a href="${amazonUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-light">
                        <i class="fa-brands fa-amazon me-1"></i> Ver en Amazon
                      </a>`
                    : `<span class="text-muted small">Sin enlace de compra</span>`
                }
              </div>
            </div>
          </div>
        `;

        orderItemsEl.appendChild(col);
      });
    } catch (error) {
      console.error("Error al cargar detalle del pedido:", error);
      orderHeaderEl.innerHTML = `
        <div class="alert alert-danger mb-0">
          <i class="fa-solid fa-triangle-exclamation me-1"></i>
          Error al cargar el detalle del pedido. Revisa la consola o la API.
        </div>
      `;
      orderItemsEl.innerHTML = "";
    }
  }

  // =========================
  // Eventos
  // =========================
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      loadOrders();
    });
  }

  // Cargar al iniciar
  loadOrders();
});
