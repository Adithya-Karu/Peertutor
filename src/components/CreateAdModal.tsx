import { useState } from 'react';
import { X, Plus } from 'lucide-react';

interface CreateAdModalProps {
  onClose: () => void;
  onSubmit: (adData: {
    title: string;
    description: string;
    subjects: string[];
    hourlyRate: number;
  }) => Promise<void>;
  existingAd?: any;
}

const COMMON_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'History',
  'Computer Science',
  'Programming',
  'Spanish',
  'French',
  'Music',
  'Art'
];

function CreateAdModal({ onClose, onSubmit, existingAd }: CreateAdModalProps) {
  const [formData, setFormData] = useState({
    title: existingAd?.title || '',
    description: existingAd?.description || '',
    subjects: existingAd?.subjects || [],
    hourlyRate: existingAd?.hourlyRate || ''
  });
  const [customSubject, setCustomSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubjectToggle = (subject: string) => {
    const lowerSubject = subject.toLowerCase();
    if (formData.subjects.includes(lowerSubject)) {
      setFormData({
        ...formData,
        subjects: formData.subjects.filter((s: string) => s !== lowerSubject)
      });
    } else {
      setFormData({
        ...formData,
        subjects: [...formData.subjects, lowerSubject]
      });
    }
  };

  const handleAddCustomSubject = () => {
    if (customSubject.trim() && !formData.subjects.includes(customSubject.toLowerCase())) {
      setFormData({
        ...formData,
        subjects: [...formData.subjects, customSubject.toLowerCase()]
      });
      setCustomSubject('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.description || formData.subjects.length === 0 || !formData.hourlyRate) {
      setError('Please fill in all required fields');
      return;
    }

    if (Number(formData.hourlyRate) <= 0) {
      setError('Hourly rate must be greater than 0');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onSubmit({
        title: formData.title,
        description: formData.description,
        subjects: formData.subjects,
        hourlyRate: Number(formData.hourlyRate)
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ad');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">
            {existingAd ? 'Edit' : 'Create'} Tutoring Ad
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-semibold text-gray-700 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Experienced Math Tutor for High School Students"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={5}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe your tutoring services, experience, teaching style, etc."
              required
            />
          </div>

          {/* Subjects */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Subjects <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              {COMMON_SUBJECTS.map(subject => (
                <button
                  key={subject}
                  type="button"
                  onClick={() => handleSubjectToggle(subject)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    formData.subjects.includes(subject.toLowerCase())
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {subject}
                </button>
              ))}
            </div>

            {/* Custom subject input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomSubject())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add custom subject"
              />
              <button
                type="button"
                onClick={handleAddCustomSubject}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center gap-1"
              >
                <Plus size={18} />
                Add
              </button>
            </div>

            {/* Selected subjects display */}
            {formData.subjects.length > 0 && (
              <div className="mt-3">
                <p className="text-sm text-gray-600 mb-2">Selected subjects:</p>
                <div className="flex flex-wrap gap-2">
                  {formData.subjects.map((subject: string) => (
                    <span
                      key={subject}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                    >
                      {subject}
                      <button
                        type="button"
                        onClick={() => handleSubjectToggle(subject)}
                        className="hover:text-blue-600"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Hourly Rate */}
          <div>
            <label htmlFor="hourlyRate" className="block text-sm font-semibold text-gray-700 mb-2">
              Hourly Rate (LKR) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="hourlyRate"
              name="hourlyRate"
              value={formData.hourlyRate}
              onChange={handleChange}
              min="0"
              step="50"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="500"
              required
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-colors disabled:bg-blue-300"
            >
              {loading ? 'Saving...' : existingAd ? 'Update Ad' : 'Create Ad'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateAdModal;
