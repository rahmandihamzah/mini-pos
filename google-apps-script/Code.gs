/**
 * IN TANI — Google Apps Script Backend untuk Kasir Mini (Multi-Device)
 *
 * Cara pakai:
 * 1. Buat Google Sheets baru (misal: "Database Kasir IN TANI").
 * 2. Klik menu: Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus isi default, tempel seluruh kode ini, lalu simpan (Ctrl+S).
 * 4. Klik "Terapkan" (Deploy) -> "Deployment baru" (New deployment).
 * 5. Pilih jenis: "Aplikasi web" (Web app).
 *    - Jalankan sebagai: Saya (Me)
 *    - Yang memiliki akses: Siapa saja (Anyone)
 * 6. Klik Terapkan, izinkan akses, lalu salin URL Web App (.../exec).
 * 7. Tempel URL tersebut di halaman Pengaturan aplikasi Kasir IN TANI.
 */

const SHEETS = {
  PRODUCTS: 'Produk',
  TRANSACTIONS: 'Transaksi',
  DETAILS: 'Detail_Transaksi',
  SETTINGS: 'Pengaturan_Toko',
};

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const products = getOrCreateSheet(ss, SHEETS.PRODUCTS, [
    'id', 'name', 'category', 'unit', 'costPrice', 'sellPrice', 'stock', 'minStock', 'updatedAt',
  ]);
  const transactions = getOrCreateSheet(ss, SHEETS.TRANSACTIONS, [
    'id', 'createdAt', 'subtotal', 'discountType', 'discountValue', 'discountAmount',
    'total', 'totalCost', 'profit', 'paymentMethod', 'amountPaid', 'changeAmount', 'note', 'itemsJson',
  ]);
  const details = getOrCreateSheet(ss, SHEETS.DETAILS, [
    'transactionId', 'createdAt', 'productId', 'productName', 'unit', 'quantity', 'costPrice', 'sellPrice', 'subtotal', 'profit',
  ]);
  const settings = getOrCreateSheet(ss, SHEETS.SETTINGS, ['key', 'value']);
  return { ss, products, transactions, details, settings };
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function readProducts(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    rows.push({
      id: String(r[0]),
      name: String(r[1]),
      category: String(r[2] || 'Lainnya'),
      unit: String(r[3] || 'Pcs'),
      costPrice: Number(r[4]) || 0,
      sellPrice: Number(r[5]) || 0,
      stock: Number(r[6]) || 0,
      minStock: Number(r[7]) || 5,
      updatedAt: String(r[8] || new Date().toISOString()),
    });
  }
  return rows;
}

function readTransactions(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    let items = [];
    try {
      items = JSON.parse(String(r[13] || '[]'));
    } catch (e) {
      items = [];
    }
    rows.push({
      id: String(r[0]),
      createdAt: String(r[1]),
      subtotal: Number(r[2]) || 0,
      discountType: String(r[3] || 'nominal'),
      discountValue: Number(r[4]) || 0,
      discountAmount: Number(r[5]) || 0,
      total: Number(r[6]) || 0,
      totalCost: Number(r[7]) || 0,
      profit: Number(r[8]) || 0,
      paymentMethod: String(r[9] || 'Tunai'),
      amountPaid: Number(r[10]) || 0,
      changeAmount: Number(r[11]) || 0,
      note: r[12] ? String(r[12]) : undefined,
      items: items,
    });
  }
  return rows;
}

function readSettings(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return null;
  const obj = {};
  for (let i = 1; i < values.length; i++) {
    const key = String(values[i][0] || '');
    const val = values[i][1];
    if (!key) continue;
    if (key === 'reportPinEnabled') {
      obj[key] = val === true || String(val).toLowerCase() === 'true';
    } else {
      obj[key] = String(val ?? '');
    }
  }
  return Object.keys(obj).length > 0 ? obj : null;
}

function doGet(e) {
  try {
    const { products, transactions, settings } = ensureSheets();
    return jsonOutput({
      ok: true,
      data: {
        products: readProducts(products),
        transactions: readTransactions(transactions),
        settings: readSettings(settings),
      },
    });
  } catch (err) {
    return jsonOutput({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const payload = body.payload;
    const { products, transactions, details, settings } = ensureSheets();

    if (action === 'createTransaction') {
      transactions.appendRow([
        payload.id,
        payload.createdAt,
        payload.subtotal,
        payload.discountType,
        payload.discountValue,
        payload.discountAmount,
        payload.total,
        payload.totalCost,
        payload.profit,
        payload.paymentMethod,
        payload.amountPaid,
        payload.changeAmount,
        payload.note || '',
        JSON.stringify(payload.items || []),
      ]);

      // Write readable detail rows for Excel/Sheets inspection
      const items = payload.items || [];
      items.forEach(function(item) {
        const sub = item.sellPrice * item.quantity;
        const prof = (item.sellPrice - item.costPrice) * item.quantity;
        details.appendRow([
          payload.id,
          payload.createdAt,
          item.productId,
          item.productName,
          item.unit,
          item.quantity,
          item.costPrice,
          item.sellPrice,
          sub,
          prof,
        ]);
      });

      // Deduct product stock atomically
      const prodValues = products.getDataRange().getValues();
      for (let i = 1; i < prodValues.length; i++) {
        const prodId = String(prodValues[i][0]);
        const bought = items.find(function(it) { return it.productId === prodId; });
        if (bought) {
          const currentStock = Number(prodValues[i][6]) || 0;
          const nextStock = Math.max(0, currentStock - (Number(bought.quantity) || 0));
          products.getRange(i + 1, 7).setValue(nextStock);
          products.getRange(i + 1, 9).setValue(payload.createdAt);
        }
      }

      return jsonOutput({ ok: true, data: { id: payload.id } });
    }

    if (action === 'upsertProduct') {
      upsertSingleProduct(products, payload);
      return jsonOutput({ ok: true, data: { id: payload.id } });
    }

    if (action === 'bulkUpsertProducts') {
      const list = (payload && payload.products) || [];
      list.forEach(function(p) {
        upsertSingleProduct(products, p);
      });
      return jsonOutput({ ok: true, data: { count: list.length } });
    }

    if (action === 'deleteProduct') {
      const targetId = String(payload.id);
      const values = products.getDataRange().getValues();
      for (let i = values.length - 1; i >= 1; i--) {
        if (String(values[i][0]) === targetId) {
          products.deleteRow(i + 1);
          break;
        }
      }
      return jsonOutput({ ok: true });
    }

    if (action === 'saveSettings') {
      settings.clearContents();
      settings.appendRow(['key', 'value']);
      settings.getRange(1, 1, 1, 2).setFontWeight('bold');
      const keys = ['storeName', 'address', 'phone', 'receiptFooter', 'reportPinEnabled', 'reportPin'];
      keys.forEach(function(k) {
        if (payload[k] !== undefined) {
          settings.appendRow([k, payload[k]]);
        }
      });
      return jsonOutput({ ok: true });
    }

    return jsonOutput({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonOutput({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function upsertSingleProduct(sheet, p) {
  const values = sheet.getDataRange().getValues();
  const rowData = [
    p.id,
    p.name,
    p.category,
    p.unit,
    p.costPrice,
    p.sellPrice,
    p.stock,
    p.minStock,
    p.updatedAt || new Date().toISOString(),
  ];

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(p.id)) {
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      return;
    }
  }
  sheet.appendRow(rowData);
}
