import React, { useState, useEffect } from 'react';
import { quizService } from '../../services/quizService';

const QuizzesSection = ({ courseId, isTutor }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [currentAttempt, setCurrentAttempt] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentAnswers, setCurrentAnswers] = useState([]);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    questions: [],
    timeLimit: 30,
    passingScore: 60,
    maxAttempts: 3,
    isPublished: false,
  });

  const [questionForm, setQuestionForm] = useState({
    questionText: '',
    options: ['', '', '', ''],
    correctAnswer: 0,
  });

  useEffect(() => {
    if (courseId) {
      loadQuizzes();
      if (!isTutor) {
        loadUserAttempts();
      }
    }
  }, [courseId, isTutor]);

  useEffect(() => {
    let timer;
    if (timeLeft > 0 && showQuizModal) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && showQuizModal) {
      handleSubmitQuiz();
    }
    return () => clearInterval(timer);
  }, [timeLeft, showQuizModal]);

  const loadQuizzes = async () => {
    try {
      setLoading(true);
      const data = await quizService.getCourseQuizzes(courseId);
      setQuizzes(data);
      setError(null);
    } catch (err) {
      setError('Failed to load quizzes');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadUserAttempts = async () => {
    try {
      const allAttempts = [];
      for (const quiz of quizzes) {
        const data = await quizService.getUserQuizAttempts(quiz.id);
        allAttempts.push(...data);
      }
      setAttempts(allAttempts);
    } catch (err) {
      console.error('Failed to load attempts:', err);
    }
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    try {
      await quizService.createQuiz({
        ...formData,
        courseId,
      });
      setShowCreateModal(false);
      setFormData({
        title: '',
        description: '',
        questions: [],
        timeLimit: 30,
        passingScore: 60,
        maxAttempts: 3,
        isPublished: false,
      });
      loadQuizzes();
    } catch (err) {
      setError('Failed to create quiz');
      console.error(err);
    }
  };

  const handleAddQuestion = () => {
    if (!questionForm.questionText.trim()) return;
    const newQuestion = {
      questionText: questionForm.questionText,
      options: questionForm.options,
      correctAnswer: questionForm.correctAnswer,
    };
    setFormData({
      ...formData,
      questions: [...formData.questions, newQuestion],
    });
    setQuestionForm({
      questionText: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
    });
  };

  const handleRemoveQuestion = (index) => {
    setFormData({
      ...formData,
      questions: formData.questions.filter((_, i) => i !== index),
    });
  };

  const handleStartQuiz = async (quiz) => {
    try {
      const attempt = await quizService.startQuizAttempt(quiz.id);
      setCurrentAttempt(attempt);
      setSelectedQuiz(quiz);
      setCurrentAnswers(new Array(quiz.questions.length).fill(null));
      setTimeLeft(quiz.timeLimit * 60);
      setShowQuizModal(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start quiz');
      console.error(err);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!currentAttempt || !selectedQuiz) return;
    try {
      const timeTaken = (selectedQuiz.timeLimit * 60) - timeLeft;
      const result = await quizService.submitQuizAttempt(currentAttempt.id, currentAnswers, timeTaken);
      setCurrentAttempt(null);
      setSelectedQuiz(null);
      setShowQuizModal(false);
      setShowResultsModal(true);
      loadUserAttempts();
    } catch (err) {
      setError('Failed to submit quiz');
      console.error(err);
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    try {
      await quizService.deleteQuiz(quizId);
      loadQuizzes();
    } catch (err) {
      setError('Failed to delete quiz');
      console.error(err);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getQuizAttempts = (quizId) => {
    return attempts.filter(a => a.quizId === quizId);
  };

  const getBestAttempt = (quizId) => {
    const quizAttempts = getQuizAttempts(quizId);
    if (quizAttempts.length === 0) return null;
    return quizAttempts.reduce((best, current) => 
      (current.score > best.score ? current : best)
    );
  };

  if (loading) {
    return <div className="p-6 text-center">Loading quizzes...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Quizzes</h2>
        {isTutor && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Create Quiz
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Quizzes List */}
      <div className="space-y-4">
        {quizzes.length === 0 ? (
          <p className="text-gray-500">No quizzes available.</p>
        ) : (
          quizzes.map((quiz) => {
            const quizAttempts = getQuizAttempts(quiz.id);
            const bestAttempt = getBestAttempt(quiz.id);
            const remainingAttempts = quiz.maxAttempts - quizAttempts.length;

            return (
              <div key={quiz.id} className="bg-white rounded-lg shadow p-4 border">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">{quiz.title}</h3>
                    {quiz.description && (
                      <p className="text-gray-600 mt-1">{quiz.description}</p>
                    )}
                    <div className="mt-2 text-sm text-gray-500 space-y-1">
                      <p>Questions: {quiz.questions.length}</p>
                      <p>Time Limit: {quiz.timeLimit} minutes</p>
                      <p>Passing Score: {quiz.passingScore}%</p>
                      <p>Max Attempts: {quiz.maxAttempts}</p>
                    </div>
                    {bestAttempt && (
                      <div className="mt-3 p-3 bg-gray-50 rounded text-sm">
                        <p className="font-semibold">Best Attempt:</p>
                        <p>Score: {bestAttempt.score}/{quiz.questions.length} ({bestAttempt.percentage}%)</p>
                        <p className={bestAttempt.passed ? 'text-green-600' : 'text-red-600'}>
                          {bestAttempt.passed ? 'Passed' : 'Not Passed'}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="ml-4">
                    {isTutor ? (
                      <button
                        onClick={() => handleDeleteQuiz(quiz.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    ) : (
                      <div>
                        {remainingAttempts > 0 ? (
                          <button
                            onClick={() => handleStartQuiz(quiz)}
                            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                          >
                            Start Quiz
                          </button>
                        ) : (
                          <span className="text-gray-500">No attempts remaining</span>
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

      {/* Create Quiz Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Create Quiz</h3>
            <form onSubmit={handleCreateQuiz}>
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
                    rows="2"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Time Limit (min)</label>
                    <input
                      type="number"
                      value={formData.timeLimit}
                      onChange={(e) => setFormData({ ...formData, timeLimit: parseInt(e.target.value) })}
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Passing Score (%)</label>
                    <input
                      type="number"
                      value={formData.passingScore}
                      onChange={(e) => setFormData({ ...formData, passingScore: parseInt(e.target.value) })}
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Max Attempts</label>
                    <input
                      type="number"
                      value={formData.maxAttempts}
                      onChange={(e) => setFormData({ ...formData, maxAttempts: parseInt(e.target.value) })}
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                </div>

                {/* Questions Section */}
                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-3">Questions ({formData.questions.length})</h4>
                  
                  {formData.questions.map((q, index) => (
                    <div key={index} className="bg-gray-50 p-3 rounded mb-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-medium">Q{index + 1}: {q.questionText}</p>
                          <div className="text-sm text-gray-600 mt-1">
                            {q.options.map((opt, i) => (
                              <span key={i} className={i === q.correctAnswer ? 'text-green-600 font-semibold' : ''}>
                                {i === q.correctAnswer ? '✓' : ''} {opt}
                              </span>
                            )).join(' | ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(index)}
                          className="text-red-600 hover:text-red-800 ml-2"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Add Question Form */}
                  <div className="bg-blue-50 p-4 rounded mt-3">
                    <h5 className="font-medium mb-2">Add Question</h5>
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Question text"
                        value={questionForm.questionText}
                        onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                        className="w-full border rounded-lg px-3 py-2"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {questionForm.options.map((opt, i) => (
                          <input
                            key={i}
                            type="text"
                            placeholder={`Option ${i + 1}`}
                            value={opt}
                            onChange={(e) => {
                              const newOptions = [...questionForm.options];
                              newOptions[i] = e.target.value;
                              setQuestionForm({ ...questionForm, options: newOptions });
                            }}
                            className="border rounded-lg px-3 py-2"
                          />
                        ))}
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Correct Answer</label>
                        <select
                          value={questionForm.correctAnswer}
                          onChange={(e) => setQuestionForm({ ...questionForm, correctAnswer: parseInt(e.target.value) })}
                          className="w-full border rounded-lg px-3 py-2"
                        >
                          {questionForm.options.map((_, i) => (
                            <option key={i} value={i}>Option {i + 1}</option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddQuestion}
                        className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        Add Question
                      </button>
                    </div>
                  </div>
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
                  disabled={formData.questions.length === 0}
                >
                  Create Quiz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quiz Taking Modal */}
      {showQuizModal && selectedQuiz && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">{selectedQuiz.title}</h3>
              <div className="text-lg font-semibold text-blue-600">
                Time: {formatTime(timeLeft)}
              </div>
            </div>
            
            <div className="space-y-6">
              {selectedQuiz.questions.map((question, index) => (
                <div key={index} className="border-b pb-4">
                  <p className="font-semibold mb-3">
                    {index + 1}. {question.questionText}
                  </p>
                  <div className="space-y-2">
                    {question.options.map((option, i) => (
                      <label key={i} className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                        <input
                          type="radio"
                          name={`question-${index}`}
                          value={i}
                          checked={currentAnswers[index] === i}
                          onChange={(e) => {
                            const newAnswers = [...currentAnswers];
                            newAnswers[index] = parseInt(e.target.value);
                            setCurrentAnswers(newAnswers);
                          }}
                          className="mr-3"
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowQuizModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitQuiz}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Submit Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {showResultsModal && currentAttempt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4">Quiz Results</h3>
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-4xl font-bold">{currentAttempt.score}/{selectedQuiz?.questions.length}</p>
                <p className="text-xl text-gray-600">{currentAttempt.percentage}%</p>
              </div>
              <div className={`p-4 rounded text-center ${currentAttempt.passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                <p className="text-lg font-semibold">
                  {currentAttempt.passed ? '🎉 Passed!' : '❌ Not Passed'}
                </p>
              </div>
              <div className="text-sm text-gray-600">
                <p>Time Taken: {Math.floor(currentAttempt.timeTaken / 60)}m {currentAttempt.timeTaken % 60}s</p>
                <p>Attempt: {currentAttempt.attemptNumber}</p>
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <button
                onClick={() => {
                  setShowResultsModal(false);
                  setCurrentAttempt(null);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizzesSection;
