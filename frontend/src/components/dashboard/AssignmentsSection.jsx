import React, { useState, useEffect } from 'react';
import { assignmentService } from '../../services/assignmentService';

const AssignmentsSection = ({ courseId, isTutor }) => {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [showGradingModal, setShowGradingModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructions: '',
    dueDate: '',
    maxPoints: 100,
    submissionType: 'file',
    isPublished: false,
  });

  const [submissionData, setSubmissionData] = useState({
    submissionText: '',
    submissionUrl: '',
    submissionLink: '',
  });

  const [gradingData, setGradingData] = useState({
    grade: '',
    feedback: '',
  });

  useEffect(() => {
    if (courseId) {
      loadAssignments();
      if (isTutor) {
        loadSubmissions();
      } else {
        loadUserSubmissions();
      }
    }
  }, [courseId, isTutor]);

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const data = await assignmentService.getCourseAssignments(courseId);
      setAssignments(data);
      setError(null);
    } catch (err) {
      setError('Failed to load assignments');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissions = async () => {
    try {
      const allSubmissions = [];
      for (const assignment of assignments) {
        const data = await assignmentService.getAssignmentSubmissions(assignment.id);
        allSubmissions.push(...data);
      }
      setSubmissions(allSubmissions);
    } catch (err) {
      console.error('Failed to load submissions:', err);
    }
  };

  const loadUserSubmissions = async () => {
    try {
      const data = await assignmentService.getUserSubmissions(courseId);
      setSubmissions(data);
    } catch (err) {
      console.error('Failed to load user submissions:', err);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      await assignmentService.createAssignment({
        ...formData,
        courseId,
      });
      setShowCreateModal(false);
      setFormData({
        title: '',
        description: '',
        instructions: '',
        dueDate: '',
        maxPoints: 100,
        submissionType: 'file',
        isPublished: false,
      });
      loadAssignments();
    } catch (err) {
      setError('Failed to create assignment');
      console.error(err);
    }
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    try {
      await assignmentService.submitAssignment(selectedAssignment.id, submissionData);
      setShowSubmissionModal(false);
      setSubmissionData({
        submissionText: '',
        submissionUrl: '',
        submissionLink: '',
      });
      loadUserSubmissions();
      loadAssignments();
    } catch (err) {
      setError('Failed to submit assignment');
      console.error(err);
    }
  };

  const handleGradeSubmission = async (e) => {
    e.preventDefault();
    try {
      await assignmentService.gradeSubmission(selectedAssignment.id, gradingData);
      setShowGradingModal(false);
      setGradingData({
        grade: '',
        feedback: '',
      });
      loadSubmissions();
    } catch (err) {
      setError('Failed to grade submission');
      console.error(err);
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await assignmentService.deleteAssignment(assignmentId);
      loadAssignments();
    } catch (err) {
      setError('Failed to delete assignment');
      console.error(err);
    }
  };

  const openSubmissionModal = (assignment) => {
    setSelectedAssignment(assignment);
    setShowSubmissionModal(true);
  };

  const openGradingModal = (submission) => {
    setSelectedAssignment(submission);
    setGradingData({
      grade: submission.grade || '',
      feedback: submission.feedback || '',
    });
    setShowGradingModal(true);
  };

  if (loading) {
    return <div className="p-6 text-center">Loading assignments...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Assignments</h2>
        {isTutor && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Create Assignment
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Assignments List */}
      <div className="space-y-4">
        {assignments.length === 0 ? (
          <p className="text-gray-500">No assignments available.</p>
        ) : (
          assignments.map((assignment) => {
            const userSubmission = submissions.find(s => s.assignmentId === assignment.id);
            return (
              <div key={assignment.id} className="bg-white rounded-lg shadow p-4 border">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">{assignment.title}</h3>
                    {assignment.description && (
                      <p className="text-gray-600 mt-1">{assignment.description}</p>
                    )}
                    {assignment.dueDate && (
                      <p className="text-sm text-gray-500 mt-2">
                        Due: {new Date(assignment.dueDate).toLocaleDateString()}
                      </p>
                    )}
                    <p className="text-sm text-gray-500">
                      Max Points: {assignment.maxPoints}
                    </p>
                    {assignment.instructions && (
                      <div className="mt-2 p-3 bg-gray-50 rounded text-sm">
                        <strong>Instructions:</strong>
                        <p>{assignment.instructions}</p>
                      </div>
                    )}
                  </div>
                  <div className="ml-4">
                    {isTutor ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDeleteAssignment(assignment.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <div>
                        {userSubmission ? (
                          <div className="text-sm">
                            {userSubmission.status === 'graded' ? (
                              <span className="text-green-600">
                                Graded: {userSubmission.grade}/{assignment.maxPoints}
                              </span>
                            ) : (
                              <span className="text-yellow-600">Submitted - Pending Review</span>
                            )}
                            {userSubmission.feedback && (
                              <p className="text-gray-600 mt-1">Feedback: {userSubmission.feedback}</p>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => openSubmissionModal(assignment)}
                            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                          >
                            Submit
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tutor: Submissions List */}
      {isTutor && submissions.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xl font-bold mb-4">Submissions</h3>
          <div className="space-y-4">
            {submissions.map((submission) => (
              <div key={submission.id} className="bg-white rounded-lg shadow p-4 border">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-semibold">{submission.user?.name || 'Unknown User'}</p>
                    <p className="text-sm text-gray-600">{submission.user?.email}</p>
                    {submission.submissionText && (
                      <p className="mt-2 text-sm">{submission.submissionText}</p>
                    )}
                    {submission.submissionUrl && (
                      <a
                        href={submission.submissionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm"
                      >
                        View File
                      </a>
                    )}
                    {submission.submissionLink && (
                      <a
                        href={submission.submissionLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm ml-2"
                      >
                        View Link
                      </a>
                    )}
                    <p className="text-sm text-gray-500 mt-2">
                      Submitted: {new Date(submission.submittedAt).toLocaleString()}
                    </p>
                    {submission.grade && (
                      <p className="text-sm mt-2">
                        Grade: <span className="font-semibold">{submission.grade}</span>
                      </p>
                    )}
                    {submission.feedback && (
                      <p className="text-sm text-gray-600 mt-1">
                        Feedback: {submission.feedback}
                      </p>
                    )}
                  </div>
                  <div className="ml-4">
                    {!submission.grade && (
                      <button
                        onClick={() => openGradingModal(submission)}
                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        Grade
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Create Assignment</h3>
            <form onSubmit={handleCreateAssignment}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                    rows="3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Instructions</label>
                  <textarea
                    value={formData.instructions}
                    onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                    rows="3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Due Date</label>
                  <input
                    type="datetime-local"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Max Points</label>
                  <input
                    type="number"
                    value={formData.maxPoints}
                    onChange={(e) => setFormData({ ...formData, maxPoints: parseInt(e.target.value) })}
                    className="w-full border rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Submission Type</label>
                  <select
                    value={formData.submissionType}
                    onChange={(e) => setFormData({ ...formData, submissionType: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option value="file">File Upload</option>
                    <option value="text">Text</option>
                    <option value="link">Link</option>
                  </select>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                    className="mr-2"
                  />
                  <label className="text-sm">Publish immediately</label>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Assignment Modal */}
      {showSubmissionModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4">Submit Assignment: {selectedAssignment.title}</h3>
            <form onSubmit={handleSubmitAssignment}>
              <div className="space-y-4">
                {selectedAssignment.submissionType === 'text' && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Submission Text</label>
                    <textarea
                      required
                      value={submissionData.submissionText}
                      onChange={(e) => setSubmissionData({ ...submissionData, submissionText: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2"
                      rows="5"
                    />
                  </div>
                )}
                {selectedAssignment.submissionType === 'file' && (
                  <div>
                    <label className="block text-sm font-medium mb-1">File URL</label>
                    <input
                      type="url"
                      required
                      value={submissionData.submissionUrl}
                      onChange={(e) => setSubmissionData({ ...submissionData, submissionUrl: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2"
                      placeholder="https://..."
                    />
                  </div>
                )}
                {selectedAssignment.submissionType === 'link' && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Link</label>
                    <input
                      type="url"
                      required
                      value={submissionData.submissionLink}
                      onChange={(e) => setSubmissionData({ ...submissionData, submissionLink: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2"
                      placeholder="https://..."
                    />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowSubmissionModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grading Modal */}
      {showGradingModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4">Grade Submission</h3>
            <form onSubmit={handleGradeSubmission}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Grade (0-100)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={gradingData.grade}
                    onChange={(e) => setGradingData({ ...gradingData, grade: parseInt(e.target.value) })}
                    className="w-full border rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Feedback</label>
                  <textarea
                    value={gradingData.feedback}
                    onChange={(e) => setGradingData({ ...gradingData, feedback: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                    rows="4"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowGradingModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Submit Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignmentsSection;
