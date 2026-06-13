import React, { useState, useEffect } from 'react';
import { certificateService } from '../../services/certificateService';

const CertificatesSection = () => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateType, setGenerateType] = useState('course');
  const [sourceId, setSourceId] = useState('');

  useEffect(() => {
    loadCertificates();
  }, []);

  const loadCertificates = async () => {
    try {
      setLoading(true);
      const data = await certificateService.getUserCertificates();
      setCertificates(data);
      setError(null);
    } catch (err) {
      setError('Failed to load certificates');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCertificate = async (e) => {
    e.preventDefault();
    try {
      if (generateType === 'course') {
        await certificateService.generateCourseCertificate(sourceId);
      } else {
        await certificateService.generateSwapCertificate(sourceId);
      }
      setShowGenerateModal(false);
      setSourceId('');
      loadCertificates();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate certificate');
      console.error(err);
    }
  };

  const handleDownloadCertificate = async (certificateId) => {
    try {
      await certificateService.downloadCertificate(certificateId);
    } catch (err) {
      setError('Failed to download certificate');
      console.error(err);
    }
  };

  const handleDeleteCertificate = async (certificateId) => {
    if (!window.confirm('Are you sure you want to delete this certificate?')) return;
    try {
      await certificateService.deleteCertificate(certificateId);
      loadCertificates();
    } catch (err) {
      setError('Failed to delete certificate');
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Loading certificates...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">My Certificates</h2>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Generate Certificate
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Certificates List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {certificates.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500 text-lg">No certificates yet</p>
            <p className="text-gray-400 mt-2">Complete courses or skill swaps to earn certificates</p>
          </div>
        ) : (
          certificates.map((certificate) => (
            <div key={certificate.id} className="bg-white rounded-lg shadow-lg overflow-hidden border">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-80">Certificate of Completion</p>
                    <h3 className="text-xl font-bold mt-1">{certificate.skillName}</h3>
                  </div>
                  <div className="text-4xl">🎓</div>
                </div>
              </div>
              <div className="p-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Type:</span>
                    <span className="font-medium capitalize">{certificate.sourceType}</span>
                  </div>
                  {certificate.learningLevel && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Level:</span>
                      <span className="font-medium">{certificate.learningLevel}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Issued:</span>
                    <span className="font-medium">
                      {new Date(certificate.issuedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">ID:</span>
                    <span className="font-medium text-xs">{certificate.id.slice(0, 8)}...</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handleDownloadCertificate(certificate.id)}
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-sm"
                  >
                    Download PDF
                  </button>
                  <button
                    onClick={() => handleDeleteCertificate(certificate.id)}
                    className="px-4 py-2 border border-red-600 text-red-600 rounded hover:bg-red-50 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Generate Certificate Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">Generate Certificate</h3>
            <form onSubmit={handleGenerateCertificate}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Certificate Type</label>
                  <select
                    value={generateType}
                    onChange={(e) => setGenerateType(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option value="course">Course Completion</option>
                    <option value="swap">Skill Swap Completion</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {generateType === 'course' ? 'Course ID' : 'Request ID'}
                  </label>
                  <input
                    type="text"
                    required
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder={generateType === 'course' ? 'Enter course ID' : 'Enter request ID'}
                  />
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm">
                  <p className="font-medium text-yellow-800">Requirements:</p>
                  <ul className="mt-1 text-yellow-700 list-disc list-inside">
                    {generateType === 'course' ? (
                      <>
                        <li>Complete all assignments</li>
                        <li>All assignments must be graded</li>
                        <li>Pass all quizzes</li>
                      </>
                    ) : (
                      <>
                        <li>Swap request must be completed</li>
                        <li>Both parties must have finished the session</li>
                      </>
                    )}
                  </ul>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CertificatesSection;
