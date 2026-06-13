const { Module, Course } = require('../models');
const { validationResult } = require('express-validator');

// Get all modules for a course
exports.getCourseModules = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const modules = await Module.findAll({
      where: { courseId },
      order: [['order', 'ASC']],
    });

    res.json(modules);
  } catch (error) {
    console.error('Error fetching modules:', error);
    res.status(500).json({ message: 'Error fetching modules' });
  }
};

// Get a single module with details
exports.getModuleById = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const userId = req.user.id;

    const module = await Module.findByPk(moduleId, {
      include: [
        {
          model: Course,
          as: 'course',
        },
      ],
    });

    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }

    res.json(module);
  } catch (error) {
    console.error('Error fetching module:', error);
    res.status(500).json({ message: 'Error fetching module' });
  }
};

// Create a new module (tutor only)
exports.createModule = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId, title, description, order, duration, videoUrl, resources, isPublished } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can create modules' });
    }

    const module = await Module.create({
      courseId,
      title,
      description,
      order: order || 0,
      duration,
      videoUrl,
      resources: resources || [],
      isPublished: isPublished || false,
      isLocked: true,
    });

    res.status(201).json(module);
  } catch (error) {
    console.error('Error creating module:', error);
    res.status(500).json({ message: 'Error creating module' });
  }
};

// Update a module (tutor only)
exports.updateModule = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { moduleId } = req.params;
    const userId = req.user.id;

    const module = await Module.findByPk(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }

    const course = await Course.findByPk(module.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can update modules' });
    }

    const { title, description, order, duration, videoUrl, resources, isPublished, isLocked } = req.body;

    await module.update({
      title: title || module.title,
      description: description !== undefined ? description : module.description,
      order: order !== undefined ? order : module.order,
      duration: duration !== undefined ? duration : module.duration,
      videoUrl: videoUrl !== undefined ? videoUrl : module.videoUrl,
      resources: resources !== undefined ? resources : module.resources,
      isPublished: isPublished !== undefined ? isPublished : module.isPublished,
      isLocked: isLocked !== undefined ? isLocked : module.isLocked,
    });

    res.json(module);
  } catch (error) {
    console.error('Error updating module:', error);
    res.status(500).json({ message: 'Error updating module' });
  }
};

// Delete a module (tutor only)
exports.deleteModule = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const userId = req.user.id;

    const module = await Module.findByPk(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }

    const course = await Course.findByPk(module.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can delete modules' });
    }

    await module.destroy();

    res.json({ message: 'Module deleted successfully' });
  } catch (error) {
    console.error('Error deleting module:', error);
    res.status(500).json({ message: 'Error deleting module' });
  }
};

// Reorder modules (tutor only)
exports.reorderModules = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { moduleOrders } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can reorder modules' });
    }

    // Update order for each module
    for (const { moduleId, order } of moduleOrders) {
      await Module.update({ order }, { where: { id: moduleId, courseId } });
    }

    const modules = await Module.findAll({
      where: { courseId },
      order: [['order', 'ASC']],
    });

    res.json(modules);
  } catch (error) {
    console.error('Error reordering modules:', error);
    res.status(500).json({ message: 'Error reordering modules' });
  }
};
