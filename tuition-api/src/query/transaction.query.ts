export const INSERT_TRANSACTION = `
  mutation InsertTransaction($object: transactions_insert_input!) {
    insert_transactions_one(object: $object) {
      id
      student_id
      amount
      method
      status
      ref_no
      paid_at
      created_at
    }
  }
`;

export const INSERT_TRANSACTION_ALLOCATION = `
  mutation InsertTransactionAllocation($object: transaction_allocations_insert_input!) {
    insert_transaction_allocations_one(object: $object) {
      id
      transaction_id
      fee_record_id
      amount
    }
  }
`;

export const GET_TRANSACTIONS_BY_STUDENT = `
  query GetTransactionsByStudent($studentId: uuid!, $limit: Int!, $offset: Int!) {
    transactions(
      where: { student_id: { _eq: $studentId } }
      limit: $limit
      offset: $offset
      order_by: { created_at: desc }
    ) {
      id
      amount
      method
      status
      ref_no
      paid_at
      note
      created_at
      transaction_allocations {
        id
        amount
        fee_record {
          id
          fee_plan { id name }
        }
      }
    }
    transactions_aggregate(where: { student_id: { _eq: $studentId } }) {
      aggregate { count sum { amount } }
    }
  }
`;

export const GET_TRANSACTION_BY_ID = `
  query GetTransactionById($id: uuid!) {
    transactions_by_pk(id: $id) {
      id
      student_id
      amount
      method
      status
      ref_no
      paid_at
      note
      created_at
      student { id full_name email }
      transaction_allocations {
        id
        amount
        fee_record {
          id
          amount
          fee_plan { id name class { id name } }
        }
      }
    }
  }
`;

export const UPDATE_TRANSACTION_STATUS = `
  mutation UpdateTransactionStatus($id: uuid!, $status: transaction_status!, $paidAt: timestamptz) {
    update_transactions_by_pk(
      pk_columns: { id: $id }
      _set: { status: $status, paid_at: $paidAt, updated_at: "now()" }
    ) {
      id
      status
      paid_at
    }
  }
`;

export const GET_TRANSACTIONS_SUMMARY = `
  query GetTransactionsSummary($startDate: timestamptz!, $endDate: timestamptz!) {
    transactions_aggregate(
      where: {
        status: { _eq: "completed" }
        paid_at: { _gte: $startDate, _lte: $endDate }
      }
    ) {
      aggregate { count sum { amount } }
    }
  }
`;
