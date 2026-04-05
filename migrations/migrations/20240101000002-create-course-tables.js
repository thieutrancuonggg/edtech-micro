'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Enum types
    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE course_status AS ENUM ('draft', 'active', 'archived');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE class_status AS ENUM ('upcoming', 'ongoing', 'completed', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE enrollment_status AS ENUM ('pending', 'active', 'completed', 'dropped', 'suspended');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      DO $$ BEGIN
        CREATE TYPE attendance_status AS ENUM ('present', 'absent', 'late', 'excused');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // courses
    await queryInterface.createTable('courses', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      teacher_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      price: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0,
      },
      subject: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      level: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      thumbnail_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('draft', 'active', 'archived'),
        allowNull: false,
        defaultValue: 'draft',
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
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex('courses', ['teacher_id']);
    await queryInterface.addIndex('courses', ['status']);

    // classes
    await queryInterface.createTable('classes', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      schedule: {
        type: Sequelize.JSONB,
        allowNull: true,
        comment: 'Array of {dayOfWeek, startTime, endTime, room}',
      },
      start_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      max_students: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 30,
      },
      room: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('upcoming', 'ongoing', 'completed', 'cancelled'),
        allowNull: false,
        defaultValue: 'upcoming',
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

    await queryInterface.addIndex('classes', ['course_id']);
    await queryInterface.addIndex('classes', ['status']);
    await queryInterface.addIndex('classes', ['start_date', 'end_date']);

    // enrollments
    await queryInterface.createTable('enrollments', {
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
      class_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'classes', key: 'id' },
        onDelete: 'CASCADE',
      },
      status: {
        type: Sequelize.ENUM('pending', 'active', 'completed', 'dropped', 'suspended'),
        allowNull: false,
        defaultValue: 'pending',
      },
      enrolled_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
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

    await queryInterface.addIndex('enrollments', ['student_id']);
    await queryInterface.addIndex('enrollments', ['class_id']);
    await queryInterface.addIndex('enrollments', ['student_id', 'class_id'], { unique: true });

    // attendances
    await queryInterface.createTable('attendances', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      enrollment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'enrollments', key: 'id' },
        onDelete: 'CASCADE',
      },
      class_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('present', 'absent', 'late', 'excused'),
        allowNull: false,
        defaultValue: 'absent',
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      recorded_by: {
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

    await queryInterface.addIndex('attendances', ['enrollment_id']);
    await queryInterface.addIndex('attendances', ['enrollment_id', 'class_date'], { unique: true });

    // grades
    await queryInterface.createTable('grades', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      enrollment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'enrollments', key: 'id' },
        onDelete: 'CASCADE',
      },
      grade_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'midterm, final, assignment, quiz, etc.',
      },
      score: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false,
      },
      max_score: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 10,
      },
      weight: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: 'Weight percentage for final grade calculation',
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      recorded_by: {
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

    await queryInterface.addIndex('grades', ['enrollment_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('grades');
    await queryInterface.dropTable('attendances');
    await queryInterface.dropTable('enrollments');
    await queryInterface.dropTable('classes');
    await queryInterface.dropTable('courses');
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS attendance_status;`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS enrollment_status;`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS class_status;`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS course_status;`);
  },
};
