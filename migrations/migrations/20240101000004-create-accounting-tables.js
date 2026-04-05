'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE invoice_status AS ENUM ('draft', 'issued', 'paid', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // income_records
    await queryInterface.createTable('income_records', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      source: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'tuition, enrollment_fee, material, other',
      },
      source_ref_id: {
        type: Sequelize.UUID,
        allowNull: true,
        comment: 'transaction_id or other source entity id',
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      accounting_period: {
        type: Sequelize.STRING(7),
        allowNull: false,
        comment: 'YYYY-MM format',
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

    await queryInterface.addIndex('income_records', ['accounting_period']);
    await queryInterface.addIndex('income_records', ['date']);
    await queryInterface.addIndex('income_records', ['source']);

    // expense_records
    await queryInterface.createTable('expense_records', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'salary, rent, utilities, materials, marketing, other',
      },
      amount: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      accounting_period: {
        type: Sequelize.STRING(7),
        allowNull: false,
        comment: 'YYYY-MM format',
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      receipt_url: {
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

    await queryInterface.addIndex('expense_records', ['accounting_period']);
    await queryInterface.addIndex('expense_records', ['date']);
    await queryInterface.addIndex('expense_records', ['category']);

    // invoices
    await queryInterface.createTable('invoices', {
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
      transaction_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'transactions', key: 'id' },
      },
      invoice_no: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      total: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('draft', 'issued', 'paid', 'cancelled'),
        allowNull: false,
        defaultValue: 'draft',
      },
      pdf_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      issued_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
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

    await queryInterface.addIndex('invoices', ['student_id']);
    await queryInterface.addIndex('invoices', ['invoice_no']);
    await queryInterface.addIndex('invoices', ['status']);

    // monthly_reports
    await queryInterface.createTable('monthly_reports', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      month: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      year: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      accounting_period: {
        type: Sequelize.STRING(7),
        allowNull: false,
        comment: 'YYYY-MM format',
      },
      total_income: {
        type: Sequelize.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0,
      },
      total_expense: {
        type: Sequelize.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0,
      },
      profit: {
        type: Sequelize.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0,
      },
      report_data: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      pdf_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      generated_at: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex('monthly_reports', ['year', 'month'], { unique: true });
    await queryInterface.addIndex('monthly_reports', ['accounting_period']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('monthly_reports');
    await queryInterface.dropTable('invoices');
    await queryInterface.dropTable('expense_records');
    await queryInterface.dropTable('income_records');
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS invoice_status;`);
  },
};
