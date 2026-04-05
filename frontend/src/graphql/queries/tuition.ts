import { gql } from '@apollo/client';

export const GET_MY_FEE_RECORDS = gql`
  query GetMyFeeRecords($studentId: uuid!, $limit: Int!, $offset: Int!) {
    fee_records(
      where: { student_id: { _eq: $studentId } }
      limit: $limit
      offset: $offset
      order_by: { due_date: asc }
    ) {
      id
      amount
      paid_amount
      due_date
      status
      fee_plan {
        id
        name
        period
        class { id name course { id name } }
      }
    }
    fee_records_aggregate(where: { student_id: { _eq: $studentId } }) {
      aggregate { count }
    }
  }
`;

export const GET_MY_TRANSACTIONS = gql`
  query GetMyTransactions($studentId: uuid!, $limit: Int!, $offset: Int!) {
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
      created_at
      fee_record {
        id
        fee_plan { id name }
      }
    }
    transactions_aggregate(where: { student_id: { _eq: $studentId } }) {
      aggregate { count sum { amount } }
    }
  }
`;
