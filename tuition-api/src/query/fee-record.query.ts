export const GET_FEE_RECORDS_BY_STUDENT = `
  query GetFeeRecordsByStudent($studentId: uuid!, $limit: Int!, $offset: Int!) {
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
      note
      created_at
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

export const GET_FEE_RECORDS_BY_CLASS = `
  query GetFeeRecordsByClass($classId: uuid!, $status: fee_status, $limit: Int!, $offset: Int!) {
    fee_records(
      where: {
        fee_plan: { class_id: { _eq: $classId } }
        status: { _eq: $status }
      }
      limit: $limit
      offset: $offset
    ) {
      id
      amount
      paid_amount
      due_date
      status
      student {
        id
        full_name
        email
        phone
      }
      fee_plan { id name }
    }
    fee_records_aggregate(
      where: {
        fee_plan: { class_id: { _eq: $classId } }
        status: { _eq: $status }
      }
    ) {
      aggregate { count sum { amount paid_amount } }
    }
  }
`;

export const GET_FEE_RECORD_BY_ID = `
  query GetFeeRecordById($id: uuid!) {
    fee_records_by_pk(id: $id) {
      id
      student_id
      fee_plan_id
      enrollment_id
      amount
      paid_amount
      due_date
      status
      note
      student { id full_name email phone }
      fee_plan { id name amount period class { id name } }
    }
  }
`;

export const GET_OVERDUE_FEE_RECORDS = `
  query GetOverdueFeeRecords($today: date!) {
    fee_records(
      where: {
        status: { _in: ["pending", "partial"] }
        due_date: { _lt: $today }
      }
    ) {
      id
      amount
      paid_amount
      due_date
      student_id
      student { id full_name email phone }
      fee_plan { id name class { id name course { id name } } }
    }
  }
`;

export const INSERT_FEE_RECORD = `
  mutation InsertFeeRecord($object: fee_records_insert_input!) {
    insert_fee_records_one(object: $object) {
      id
      student_id
      fee_plan_id
      amount
      paid_amount
      due_date
      status
      created_at
    }
  }
`;

export const UPDATE_FEE_RECORD_STATUS = `
  mutation UpdateFeeRecordStatus(
    $id: uuid!
    $paidAmount: numeric!
    $status: fee_status!
  ) {
    update_fee_records_by_pk(
      pk_columns: { id: $id }
      _set: { paid_amount: $paidAmount, status: $status, updated_at: "now()" }
    ) {
      id
      paid_amount
      status
    }
  }
`;

export const SUM_ALLOCATIONS_FOR_FEE_RECORD = `
  query SumAllocationsForFeeRecord($feeRecordId: uuid!) {
    transaction_allocations_aggregate(
      where: {
        fee_record_id: { _eq: $feeRecordId }
        transaction: { status: { _eq: "completed" } }
      }
    ) {
      aggregate { sum { amount } }
    }
  }
`;
