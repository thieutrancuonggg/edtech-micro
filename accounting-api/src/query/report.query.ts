export const GET_MONTHLY_REPORTS = `
  query GetMonthlyReports($limit: Int!, $offset: Int!) {
    monthly_reports(limit: $limit, offset: $offset, order_by: { year: desc, month: desc }) {
      id month year accounting_period total_income total_expense profit pdf_url generated_at
    }
    monthly_reports_aggregate {
      aggregate { count }
    }
  }
`;

export const GET_MONTHLY_REPORT_BY_PERIOD = `
  query GetMonthlyReportByPeriod($period: String!) {
    monthly_reports(where: { accounting_period: { _eq: $period } }) {
      id month year accounting_period total_income total_expense profit report_data pdf_url generated_at
    }
  }
`;

export const UPSERT_MONTHLY_REPORT = `
  mutation UpsertMonthlyReport($object: monthly_reports_insert_input!) {
    insert_monthly_reports_one(
      object: $object
      on_conflict: {
        constraint: monthly_reports_year_month_key
        update_columns: [total_income, total_expense, profit, report_data, pdf_url, generated_at, updated_at]
      }
    ) {
      id month year total_income total_expense profit
    }
  }
`;

export const GET_INCOME_AGGREGATE_BY_PERIOD = `
  query GetIncomeAggregateByPeriod($period: String!) {
    income_records_aggregate(where: { accounting_period: { _eq: $period } }) {
      aggregate { sum { amount } count }
      nodes { category amount }
    }
  }
`;

export const GET_EXPENSE_AGGREGATE_BY_PERIOD = `
  query GetExpenseAggregateByPeriod($period: String!) {
    expense_records_aggregate(where: { accounting_period: { _eq: $period } }) {
      aggregate { sum { amount } count }
      nodes { category amount }
    }
  }
`;
