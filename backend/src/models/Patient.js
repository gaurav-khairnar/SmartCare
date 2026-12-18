const mongoose = require('mongoose');
const { createModel } = require('../config/localDb');

const patientSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    medicalHistory: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = createModel('Patient', patientSchema);
