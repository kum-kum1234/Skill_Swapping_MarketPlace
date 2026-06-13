const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');
const { body } = require('express-validator');
const auth = require('../middleware/auth');

// Get all certificates for a user
router.get('/', auth, certificateController.getUserCertificates);

// Get a single certificate by ID
router.get('/:certificateId', auth, certificateController.getCertificateById);

// Generate a certificate for course completion
router.post(
  '/course/:courseId',
  auth,
  certificateController.generateCourseCertificate
);

// Generate a certificate for skill swap completion
router.post(
  '/swap/:requestId',
  auth,
  certificateController.generateSwapCertificate
);

// Download certificate as PDF
router.get('/:certificateId/download', auth, certificateController.downloadCertificate);

// Delete a certificate
router.delete('/:certificateId', auth, certificateController.deleteCertificate);

module.exports = router;
