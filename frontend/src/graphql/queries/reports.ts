import { gql } from '@apollo/client';

export const GET_MONTHLY_REPORTS = gql`
  query GetMonthlyReports($limit: Int!, $offset: Int!) {
    monthly_reports(limit: $limit, offset: $offset, order_by: { year: desc, month: desc }) {
      id
      month
      year
      accounting_period
      total_income
      total_expense
      profit
      generated_at
    }
    monthly_reports_aggregate {
      aggregate { count }
    }
  }
`;

export const GET_INCOME_SUMMARY = gql`
  query GetIncomeSummary($period: String!) {
    income_records_aggregate(where: { accounting_period: { _eq: $period } }) {
      aggregate { sum { amount } count }
      nodes { category amount date }
    }
  }
`;

export const GET_EXPENSE_SUMMARY = gql`
  query GetExpenseSummary($period: String!) {
    expense_records_aggregate(where: { accounting_period: { _eq: $period } }) {
      aggregate { sum { amount } count }
      nodes { category amount date }
    }
  }
`;
