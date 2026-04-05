export const GET_EXPENSE_RECORDS = `
  query GetExpenseRecords($limit: Int!, $offset: Int!, $where: expense_records_bool_exp) {
    expense_records(limit: $limit, offset: $offset, where: $where, order_by: { date: desc }) {
      id
      category
      amount
      date
      accounting_period
      note
      receipt_url
      created_at
    }
    expense_records_aggregate(where: $where) {
      aggregate { count sum { amount } }
    }
  }
`;

export const INSERT_EXPENSE_RECORD = `
  mutation InsertExpenseRecord($object: expense_records_insert_input!) {
    insert_expense_records_one(object: $object) {
      id
      category
      amount
      date
      accounting_period
      created_at
    }
  }
`;

export const GET_EXPENSE_BY_PERIOD = `
  query GetExpenseByPeriod($period: String!) {
    expense_records(where: { accounting_period: { _eq: $period } }) {
      id category amount date note receipt_url
    }
    expense_records_aggregate(where: { accounting_period: { _eq: $period } }) {
      aggregate { sum { amount } count }
    }
  }
`;
