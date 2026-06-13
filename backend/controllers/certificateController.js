const { Certificate, User, Course, CourseEnrollment, QuizAttempt, AssignmentSubmission } = require('../models');
const { validationResult } = require('express-validator');
const PDFDocument = require('pdfkit');
const path = require('path');

// Get all certificates for a user
exports.getUserCertificates = async (req, res) => {
  try {
    const userId = req.user.id;

    const certificates = await Certificate.findAll({
      where: { userId },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['issuedAt', 'DESC']],
    });

    res.json(certificates);
  } catch (error) {
    console.error('Error fetching certificates:', error);
    res.status(500).json({ message: 'Error fetching certificates' });
  }
};

// Get a single certificate by ID
exports.getCertificateById = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const userId = req.user.id;

    const certificate = await Certificate.findByPk(certificateId, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
    });

    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    if (certificate.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    res.json(certificate);
  } catch (error) {
    console.error('Error fetching certificate:', error);
    res.status(500).json({ message: 'Error fetching certificate' });
  }
};

// Generate a certificate for course completion
exports.generateCourseCertificate = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId } = req.params;
    const userId = req.user.id;

    // Check if user is enrolled in the course
    const enrollment = await CourseEnrollment.findOne({
      where: { courseId, userId },
    });

    if (!enrollment) {
      return res.status(403).json({ message: 'User not enrolled in this course' });
    }

    // Check if course is completed (all assignments graded and quizzes passed)
    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check all assignments are graded
    const assignments = await require('../models').Assignment.findAll({
      where: { courseId },
    });

    const assignmentSubmissions = await AssignmentSubmission.findAll({
      where: { courseId, userId },
    });

    if (assignmentSubmissions.length < assignments.length) {
      return res.status(400).json({ message: 'Complete all assignments before generating certificate' });
    }

    // Check if all submissions are graded
    const ungradedSubmissions = assignmentSubmissions.filter(s => !s.grade);
    if (ungradedSubmissions.length > 0) {
      return res.status(400).json({ message: 'Wait for all assignments to be graded' });
    }

    // Check all quizzes are passed
    const quizzes = await require('../models').Quiz.findAll({
      where: { courseId },
    });

    for (const quiz of quizzes) {
      const attempts = await QuizAttempt.findAll({
        where: { quizId: quiz.id, userId },
      });

      const passedAttempts = attempts.filter(a => a.passed);
      if (passedAttempts.length === 0) {
        return res.status(400).json({ message: 'Pass all quizzes before generating certificate' });
      }
    }

    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({
      where: { userId, sourceType: 'paid', sourceId: courseId },
    });

    if (existingCertificate) {
      return res.status(400).json({ message: 'Certificate already generated for this course' });
    }

    // Generate certificate
    const certificate = await Certificate.create({
      userId,
      skillName: course.title,
      sourceType: 'paid',
      sourceId: courseId,
      learningLevel: course.level,
    });

    res.status(201).json(certificate);
  } catch (error) {
    console.error('Error generating certificate:', error);
    res.status(500).json({ message: 'Error generating certificate' });
  }
};

// Generate a certificate for skill swap completion
exports.generateSwapCertificate = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { requestId } = req.params;
    const userId = req.user.id;

    const Request = require('../models').Request;
    const request = await Request.findByPk(requestId);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.senderId !== userId && request.receiverId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (request.status !== 'completed') {
      return res.status(400).json({ message: 'Request must be completed to generate certificate' });
    }

    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({
      where: { userId, sourceType: 'swap', sourceId: requestId },
    });

    if (existingCertificate) {
      return res.status(400).json({ message: 'Certificate already generated for this swap' });
    }

    const Skill = require('../models').Skill;
    const skill = await Skill.findByPk(request.skillId);

    const certificate = await Certificate.create({
      userId,
      skillName: skill ? skill.name : 'Skill Swap',
      sourceType: 'swap',
      sourceId: requestId,
      learningLevel: skill ? skill.level : 'Beginner',
    });

    res.status(201).json(certificate);
  } catch (error) {
    console.error('Error generating swap certificate:', error);
    res.status(500).json({ message: 'Error generating swap certificate' });
  }
};

// Download certificate as PDF
exports.downloadCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const userId = req.user.id;

    const certificate = await Certificate.findByPk(certificateId, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
    });

    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    if (certificate.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Generate PDF
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="certificate-${certificate.id}.pdf"`);
      res.send(pdfData);
    });

    // Certificate design
    doc.fontSize(20).font('Helvetica-Bold').text('Certificate of Completion', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).font('Helvetica').text('This is to certify that', { align: 'center' });
    doc.moveDown();
    doc.fontSize(24).font('Helvetica-Bold').text(certificate.user.name, { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).font('Helvetica').text('has successfully completed', { align: 'center' });
    doc.moveDown();
    doc.fontSize(20).font('Helvetica-Bold').text(certificate.skillName, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).font('Helvetica').text(`Level: ${certificate.learningLevel || 'N/A'}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).font('Helvetica').text(`Issued on: ${new Date(certificate.issuedAt).toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).font('Helvetica').text(`Certificate ID: ${certificate.id}`, { align: 'center' });

    doc.end();
  } catch (error) {
    console.error('Error downloading certificate:', error);
    res.status(500).json({ message: 'Error downloading certificate' });
  }
};

// Delete a certificate
exports.deleteCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;
    const userId = req.user.id;

    const certificate = await Certificate.findByPk(certificateId);

    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    if (certificate.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await certificate.destroy();

    res.json({ message: 'Certificate deleted successfully' });
  } catch (error) {
    console.error('Error deleting certificate:', error);
    res.status(500).json({ message: 'Error deleting certificate' });
  }
};
