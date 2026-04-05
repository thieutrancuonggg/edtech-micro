export const GET_INVOICES = `
  query GetInvoices($limit: Int!, $offset: Int!, $where: invoices_bool_exp) {
    invoices(limit: $limit, offset: $offset, where: $where, order_by: { created_at: desc }) {
      id
      invoice_no
      total
      status
      pdf_url
      issued_at
      due_date
      created_at
      student { id full_name email phone }
      transaction { id amount method paid_at }
    }
    invoices_aggregate(where: $where) {
      aggregate { count sum { total } }
    }
  }
`;

export const GET_INVOICE_BY_ID = `
  query GetInvoiceById($id: uuid!) {
    invoices_by_pk(id: $id) {
      id
      invoice_no
      total
      status
      pdf_url
      issued_at
      due_date
      note
      created_at
      student { id full_name email phone avatar_url }
      transaction {
        id amount method paid_at ref_no
        transaction_allocations {
          amount
          fee_record {
            id amount
            fee_plan { id name period class { id name course { id name } } }
          }
        }
      }
    }
  }
`;

export const INSERT_INVOICE = `
  mutation InsertInvoice($object: invoices_insert_input!) {
    insert_invoices_one(object: $object) {
      id
      invoice_no
      total
      status
      issued_at
      created_at
    }
  }
`;

export const UPDATE_INVOICE_PDF = `
  mutation UpdateInvoicePdf($id: uuid!, $pdfUrl: String!) {
    update_invoices_by_pk(
      pk_columns: { id: $id }
      _set: { pdf_url: $pdfUrl, updated_at: "now()" }
    ) {
      id
      pdf_url
    }
  }
`;

export const UPDATE_INVOICE_STATUS = `
  mutation UpdateInvoiceStatus($id: uuid!, $status: invoice_status!) {
    update_invoices_by_pk(
      pk_columns: { id: $id }
      _set: { status: $status, updated_at: "now()" }
    ) {
      id status
    }
  }
`;
