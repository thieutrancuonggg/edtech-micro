export const GET_INCOME_RECORDS = `
  query GetIncomeRecords($limit: Int!, $offset: Int!, $where: income_records_bool_exp) {
    income_records(limit: $limit, offset: $offset, where: $where, order_by: { date: desc }) {
      id
      source
      source_ref_id
      amount
      category
      date
      accounting_period
      note
      created_at
    }
    income_records_aggregate(where: $where) {
      aggregate { count sum { amount } }
    }
  }
`;

export const INSERT_INCOME_RECORD = `
  mutation InsertIncomeRecord($object: income_records_insert_input!) {
    insert_income_records_one(object: $object) {
      id
      source
      amount
      category
      date
      accounting_period
      created_at
    }
  }
`;

export const GET_INCOME_BY_PERIOD = `
  query GetIncomeByPeriod($period: String!) {
    income_records(where: { accounting_period: { _eq: $period } }) {
      id source amount category date note
    }
    income_records_aggregate(where: { accounting_period: { _eq: $period } }) {
      aggregate { sum { amount } count }
    }
  }
`;

export const GET_INCOME_MONTHLY_TREND = `
  query GetIncomeMonthlyTrend($year: String!) {
    income_records_aggregate(
      where: { accounting_period: { _like: $year } }
    ) {
      nodes { accounting_period amount }
      aggregate { sum { amount } }
    }
  }
`;
