import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assignPatientByEmail,
  assertPatientAssignedToDoctor,
  listAssignedPatients,
  unassignPatient,
} from '../services/doctorService.js';
import {
  generateDailyReport,
  generateGlucoseTrends,
  generateMonthToDateReport,
  generateMonthlyReport,
} from '../services/reportService.js';

export const getAssignedPatients = asyncHandler(async (req, res) => {
  const patients = await listAssignedPatients(req.user.id);

  res.status(200).json({
    success: true,
    data: { patients },
  });
});

export const assignPatient = asyncHandler(async (req, res) => {
  const patient = await assignPatientByEmail(
    req.user.id,
    req.body.patientEmail
  );

  res.status(201).json({
    success: true,
    message: 'Patient assigned successfully.',
    data: { patient },
  });
});

export const removePatientAssignment = asyncHandler(async (req, res) => {
  await unassignPatient(req.user.id, req.params.patientId);

  res.status(200).json({
    success: true,
    message: 'Patient removed from your list.',
  });
});

export const getPatientDailyReport = asyncHandler(async (req, res) => {
  const patient = await assertPatientAssignedToDoctor(
    req.user.id,
    req.params.patientId
  );
  const report = await generateDailyReport(patient.id, req.query.date);

  res.status(200).json({
    success: true,
    data: {
      patient: { id: patient.id, name: patient.name, email: patient.email },
      ...report,
    },
  });
});

export const getPatientMonthToDateReport = asyncHandler(async (req, res) => {
  const patient = await assertPatientAssignedToDoctor(
    req.user.id,
    req.params.patientId
  );
  const report = await generateMonthToDateReport(patient.id, req.query.date);

  res.status(200).json({
    success: true,
    data: {
      patient: { id: patient.id, name: patient.name, email: patient.email },
      ...report,
    },
  });
});

export const getPatientMonthlyReport = asyncHandler(async (req, res) => {
  const patient = await assertPatientAssignedToDoctor(
    req.user.id,
    req.params.patientId
  );
  const report = await generateMonthlyReport(patient.id, req.query.date);

  res.status(200).json({
    success: true,
    data: {
      patient: { id: patient.id, name: patient.name, email: patient.email },
      ...report,
    },
  });
});

export const getPatientTrends = asyncHandler(async (req, res) => {
  const patient = await assertPatientAssignedToDoctor(
    req.user.id,
    req.params.patientId
  );
  const trends = await generateGlucoseTrends(patient.id, {
    type: req.query.type,
    date: req.query.date,
  });

  res.status(200).json({
    success: true,
    data: {
      patient: { id: patient.id, name: patient.name, email: patient.email },
      ...trends,
    },
  });
});
