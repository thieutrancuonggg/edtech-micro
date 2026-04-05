'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE notification_channel AS ENUM ('email', 'sms', 'push', 'in_app');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'failed', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // notification_templates
    await queryInterface.createTable('notification_templates', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      type: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
        comment: 'user.registered, enrollment.confirmed, payment.received, fee.overdue, etc.',
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      body_html: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      body_text: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      channel: {
        type: Sequelize.ENUM('email', 'sms', 'push', 'in_app'),
        allowNull: false,
        defaultValue: 'email',
      },
      variables: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'List of variable names used in template, e.g. ["name", "amount"]',
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

    // notification_logs
    await queryInterface.createTable('notification_logs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
      },
      template_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'notification_templates', key: 'id' },
      },
      type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      channel: {
        type: Sequelize.ENUM('email', 'sms', 'push', 'in_app'),
        allowNull: false,
        defaultValue: 'email',
      },
      recipient_email: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('pending', 'sent', 'failed', 'cancelled'),
        allowNull: false,
        defaultValue: 'pending',
      },
      payload: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      error_message: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      retry_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      sent_at: {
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

    await queryInterface.addIndex('notification_logs', ['user_id']);
    await queryInterface.addIndex('notification_logs', ['type']);
    await queryInterface.addIndex('notification_logs', ['status']);
    await queryInterface.addIndex('notification_logs', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('notification_logs');
    await queryInterface.dropTable('notification_templates');
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS notification_status;`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS notification_channel;`);
  },
};
