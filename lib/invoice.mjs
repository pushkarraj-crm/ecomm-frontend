// Customer tax invoice for one shipment; only when the API says it can be issued.
export function invoiceLink(shipment) {
  const id = String(shipment?.id ?? '');
  if (shipment?.invoice_available !== true || !/^[1-9]\d*$/.test(id)) return null;
  return {
    path: `/orders/customer/shipments/${id}/invoice/`,
    name: `invoice-D2C-SO-${id}.pdf`,
  };
}
