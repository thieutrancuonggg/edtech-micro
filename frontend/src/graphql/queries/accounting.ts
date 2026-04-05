import { gql } from '@apollo/client';

export const GET_INCOME_RECORDS = gql`
  query GetIncomeRecords($limit: Int!, $offset: Int!, $where: income_records_bool_exp) {
    income_records(limit: $limit, offset: $offset, where: $where, order_by: { date: desc }) {
      id amount category description date reference_id reference_type created_at
    }
    income_records_aggregate(where: $where) {
      aggregate { count sum { amount } }
    }
  }
`;

export const GET_EXPENSE_RECORDS = gql`
  query GetExpenseRecords($limit: Int!, $offset: Int!, $where: expense_records_bool_exp) {
    expense_records(limit: $limit, offset: $offset, where: $where, order_by: { date: desc }) {
      id amount category description date approved_by created_at
    }
    expense_records_aggregate(where: $where) {
      aggregate { count sum { amount } }
    }
  }
`;

export const GET_INVOICES = gql`
  query GetInvoices($limit: Int!, $offset: Int!, $where: invoices_bool_exp) {
    invoices(limit: $limit, offset: $offset, where: $where, order_by: { issued_at: desc }) {
      id invoice_no total status pdf_url issued_at
      student { id full_name email }
    }
    invoices_aggregate(where: $where) {
      aggregate { count sum { total } }
    }
  }
`;

export const GET_ALL_FEE_RECORDS = gql`
  query GetAllFeeRecords($limit: Int!, $offset: Int!, $where: fee_records_bool_exp) {
    fee_records(limit: $limit, offset: $offset, where: $where, order_by: { due_date: asc }) {
      id amount paid_amount due_date status
      student { id full_name email }
      fee_plan {
        id name period
        class { id name course { id name } }
      }
    }
    fee_records_aggregate(where: $where) {
      aggregate { count sum { amount paid_amount } }
    }
  }
`;
