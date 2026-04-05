export const GET_TEMPLATE_BY_TYPE = `
  query GetTemplateByType($type: String!) {
    notification_templates(
      where: { type: { _eq: $type }, is_active: { _eq: true } }
      limit: 1
    ) {
      id
      type
      subject
      body_html
      body_text
      channel
      variables
    }
  }
`;

export const INSERT_NOTIFICATION_LOG = `
  mutation InsertNotificationLog($object: notification_logs_insert_input!) {
    insert_notification_logs_one(object: $object) {
      id
      type
      status
      created_at
    }
  }
`;

export const UPDATE_NOTIFICATION_LOG = `
  mutation UpdateNotificationLog($id: uuid!, $status: notification_status!, $sentAt: timestamptz, $errorMessage: String) {
    update_notification_logs_by_pk(
      pk_columns: { id: $id }
      _set: {
        status: $status
        sent_at: $sentAt
        error_message: $errorMessage
        updated_at: "now()"
      }
    ) {
      id status
    }
  }
`;

export const GET_NOTIFICATION_LOGS = `
  query GetNotificationLogs($limit: Int!, $offset: Int!, $where: notification_logs_bool_exp) {
    notification_logs(
      limit: $limit
      offset: $offset
      where: $where
      order_by: { created_at: desc }
    ) {
      id type title status channel sent_at created_at
      user { id full_name email }
    }
    notification_logs_aggregate(where: $where) {
      aggregate { count }
    }
  }
`;

export const GET_OVERDUE_FEE_RECORDS = `
  query GetOverdueFeeRecordsForNotification($today: date!) {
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
      fee_plan {
        id
        name
        class { id name course { id name } }
      }
    }
  }
`;
