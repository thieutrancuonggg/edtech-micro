'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE fee_status AS ENUM ('pending', 'partial', 'paid', 'overdue', 'waived');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE payment_method AS ENUM ('cash', 'bank_transfer', 'qr_code', 'card', 'other');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE transaction_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // fee_plans
    await queryInterface.createTable('fee_plans', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      class_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'classes', key: 'id' },
        onDelete: 'CASCADE',
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      period: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'monthly, quarterly, semester, one-time',
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('fee_plans', ['class_id']);

    // fee_records
    await queryInterface.createTable('fee_records', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      student_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      fee_plan_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'fee_plans', key: 'id' },
      },
      enrollment_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'enrollments', key: 'id' },
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      paid_amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('pending', 'partial', 'paid', 'overdue', 'waived'),
        allowNull: false,
        defaultValue: 'pending',
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('fee_records', ['student_id']);
    await queryInterface.addIndex('fee_records', ['fee_plan_id']);
    await queryInterface.addIndex('fee_records', ['status']);
    await queryInterface.addIndex('fee_records', ['due_date']);

    // transactions
    await queryInterface.createTable('transactions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      student_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      method: {
        type: Sequelize.ENUM('cash', 'bank_transfer', 'qr_code', 'card', 'other'),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('pending', 'completed', 'failed', 'refunded'),
        allowNull: false,
        defaultValue: 'pending',
      },
      ref_no: {
        type: Sequelize.STRING(100),
        allowNull: true,
        unique: true,
        comment: 'Bank reference number or QR transaction ID',
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('transactions', ['student_id']);
    await queryInterface.addIndex('transactions', ['status']);
    await queryInterface.addIndex('transactions', ['paid_at']);

    // transaction_allocations
    await queryInterface.createTable('transaction_allocations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      transaction_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'transactions', key: 'id' },
        onDelete: 'CASCADE',
      },
      fee_record_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'fee_records', key: 'id' },
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('transaction_allocations', ['transaction_id']);
    await queryInterface.addIndex('transaction_allocations', ['fee_record_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('transaction_allocations');
    await queryInterface.dropTable('transactions');
    await queryInterface.dropTable('fee_records');
    await queryInterface.dropTable('fee_plans');
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS transaction_status;`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS payment_method;`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS fee_status;`);
  },
};
