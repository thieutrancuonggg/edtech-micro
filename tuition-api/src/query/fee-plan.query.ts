export const GET_FEE_PLANS_BY_CLASS = `
  query GetFeePlansByClass($classId: uuid!) {
    fee_plans(where: { class_id: { _eq: $classId } }, order_by: { created_at: asc }) {
      id
      name
      amount
      due_date
      period
      description
      created_at
      class {
        id
        name
        course { id name }
      }
    }
  }
`;

export const GET_FEE_PLAN_BY_ID = `
  query GetFeePlanById($id: uuid!) {
    fee_plans_by_pk(id: $id) {
      id
      class_id
      name
      amount
      due_date
      period
      description
      class {
        id
        name
        course { id name }
      }
    }
  }
`;

export const INSERT_FEE_PLAN = `
  mutation InsertFeePlan($object: fee_plans_insert_input!) {
    insert_fee_plans_one(object: $object) {
      id
      class_id
      name
      amount
      due_date
      period
      created_at
    }
  }
`;

export const UPDATE_FEE_PLAN = `
  mutation UpdateFeePlan($id: uuid!, $set: fee_plans_set_input!) {
    update_fee_plans_by_pk(pk_columns: { id: $id }, _set: $set) {
      id
      name
      amount
      updated_at
    }
  }
`;
