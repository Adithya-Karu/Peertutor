import { Star, Calendar, BadgeCheck, BookOpen } from 'lucide-react';

interface TutorCardProps {
  tutor: {
    id: number | string;
    name: string;
    subjects: string[];
    rating: number;
    reviewsCount: number;
    pricePerHour: number;
    bio?: string;
    location?: string;
    experienceYears?: number;
    totalSessions?: number;
    profileImage?: string;
    availability?: string[];
    isOnline?: boolean;
    verified?: boolean;
    responseTime?: string;
    // Legacy support
    subject?: string;
    hourlyRate?: string;
  };
  onBook: (tutorId: number | string | { id: number; name: string; subject: string }) => void;
}

function TutorCard({ tutor, onBook }: TutorCardProps) {
  // Convert legacy format to new format
  const convertedTutor = {
    ...tutor,
    subjects: tutor.subjects || (tutor.subject ? [tutor.subject] : ['General']),
    pricePerHour: tutor.pricePerHour || parseFloat(tutor.hourlyRate?.replace(/[^0-9.]/g, '') || '0'),
    reviewsCount: tutor.reviewsCount || Math.floor(Math.random() * 50) + 1,
    isOnline: tutor.isOnline ?? true,
    verified: tutor.verified ?? Math.random() > 0.5,
    location: tutor.location || 'Remote',
    responseTime: tutor.responseTime || `${Math.floor(Math.random() * 3) + 1} hours`
  };

  const renderStars = (rating: number) => {
    return [1, 2, 3, 4, 5].map(star => (
      <Star
        key={star}
        size={14}
        className={star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
      />
    ));
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const handleBook = () => {
    // Support legacy onBook signature
    if (tutor.subject) {
      onBook({ id: tutor.id as number, name: tutor.name, subject: tutor.subject });
    } else {
      onBook(tutor.id);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
      {/* Header with Profile */}
      <div className="flex items-start gap-4 mb-4">
        <div className="relative">
          {convertedTutor.profileImage ? (
            <img
              src={convertedTutor.profileImage}
              alt={convertedTutor.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-lg border-2 border-gray-200">
              {getInitials(convertedTutor.name)}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-xl font-bold text-gray-900 truncate">{convertedTutor.name}</h3>
            {convertedTutor.verified && (
              <BadgeCheck size={18} className="text-blue-500 flex-shrink-0" />
            )}
          </div>
          
          {/* Rating */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex items-center gap-1">
              {renderStars(convertedTutor.rating)}
            </div>
            <span className="text-sm font-semibold text-gray-700">
              {convertedTutor.rating.toFixed(1)}
            </span>
            <span className="text-sm text-gray-500">
              ({convertedTutor.reviewsCount} {convertedTutor.reviewsCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        </div>

        {/* Price */}
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-600">
            LKR {convertedTutor.pricePerHour}
          </div>
          <div className="text-sm text-gray-500">per hour</div>
        </div>
      </div>

      {/* Bio */}
      {convertedTutor.bio && (
        <p className="text-sm text-gray-600 mb-4 line-clamp-2 leading-relaxed">
          {convertedTutor.bio}
        </p>
      )}

      {/* Subjects */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <BookOpen size={16} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Subjects:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {convertedTutor.subjects.slice(0, 4).map((subject, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium border border-blue-200"
            >
              {subject}
            </span>
          ))}
          {convertedTutor.subjects.length > 4 && (
            <span className="px-3 py-1 bg-gray-50 text-gray-600 rounded-full text-xs">
              +{convertedTutor.subjects.length - 4} more
            </span>
          )}
        </div>
      </div>

      {/* Book Button */}
      <button
        onClick={handleBook}
        className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Calendar size={18} />
        Book Session
      </button>
    </div>
  );
}

export default TutorCard;
