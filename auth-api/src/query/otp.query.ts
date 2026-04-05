export const INSERT_OTP = `
  mutation InsertOtp($object: user_otp_insert_input!) {
    insert_user_otp_one(object: $object) {
      id
      user_id
      type
      expires_at
      created_at
    }
  }
`;

export const GET_VALID_OTP = `
  query GetValidOtp($userId: uuid!, $type: otp_type!) {
    user_otp(
      where: {
        user_id: { _eq: $userId }
        type: { _eq: $type }
        used_at: { _is_null: true }
        expires_at: { _gt: "now()" }
      }
      order_by: { created_at: desc }
      limit: 1
    ) {
      id
      otp_code
      expires_at
    }
  }
`;

export const MARK_OTP_USED = `
  mutation MarkOtpUsed($id: uuid!) {
    update_user_otp_by_pk(
      pk_columns: { id: $id }
      _set: { used_at: "now()" }
    ) {
      id
    }
  }
`;

export const INVALIDATE_USER_OTPS = `
  mutation InvalidateUserOtps($userId: uuid!, $type: otp_type!) {
    update_user_otp(
      where: {
        user_id: { _eq: $userId }
        type: { _eq: $type }
        used_at: { _is_null: true }
      }
      _set: { used_at: "now()" }
    ) {
      affected_rows
    }
  }
`;
