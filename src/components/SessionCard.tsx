import { Calendar, Clock, User, BookOpen, Star, MessageSquare, Check, X, MessageCircle, Video } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SessionCardProps {
  session: {
    id: number | string;
    date: string;
    time: string;
    with: string;
    subject: string;
    status: string;
    duration?: number;
    notes?: string;
    review?: {
      rating: number;
      comment: string;
    };
  };
  onRate?: (sessionId: number | string) => void;
  onAccept?: (sessionId: number | string) => void;
  onReject?: (sessionId: number | string) => void;
  onComplete?: (sessionId: number | string) => void;
  userRole?: 'student' | 'tutor';
}

function SessionCard({ session, onRate, onAccept, onReject, onComplete, userRole }: SessionCardProps) {
  const navigate = useNavigate();
  const isCompleted = session.status === 'completed';
  const isUpcoming = session.status === 'upcoming';
  const isCancelled = session.status === 'cancelled';
  const isPending = session.status === 'pending';
  const isRejected = session.status === 'rejected';

  // Check if session can be manually completed
  const canComplete = () => {
    if (!isUpcoming) return false;
    
    const now = new Date();
    const sessionDateTime = new Date(`${session.date}T${session.time}`);
    const sessionDuration = session.duration || 60;
    const sessionEndTime = new Date(sessionDateTime.getTime() + (sessionDuration * 60000));
    const autoCompleteDelay = 15 * 60 * 1000; // 15 minutes
    
    // Can complete if session has started and hasn't been auto-completed yet
    return now >= sessionDateTime && now <= new Date(sessionEndTime.getTime() + autoCompleteDelay);
  };

  const getStatusColor = () => {
    if (isCompleted) return 'bg-green-100 text-green-700 border-green-200';
    if (isCancelled || isRejected) return 'bg-red-100 text-red-700 border-red-200';
    if (isPending) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    return 'bg-blue-100 text-blue-700 border-blue-200';
  };

  const getStatusText = () => {
    if (isCompleted) return 'Completed';
    if (isCancelled) return 'Cancelled';
    if (isRejected) return 'Rejected';
    if (isPending) return userRole === 'tutor' ? 'Pending Approval' : 'Pending';
    return 'Upcoming';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className={`bg-white border rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow ${getStatusColor().split(' ')[2]}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen size={18} className="text-gray-600" />
            <h3 className="text-lg font-bold text-gray-800">{session.subject}</h3>
          </div>
          
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>

        {/* Session Rating Display */}
        {isCompleted && session.review && (
          <div className="flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded-full">
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-semibold text-yellow-700">{session.review.rating}</span>
          </div>
        )}
      </div>

      <div className="space-y-3 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-2">
          <User size={16} className="text-gray-500" />
          <span>
            <span className="font-medium">With:</span> {session.with}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Calendar size={16} className="text-gray-500" />
          <span>
            <span className="font-medium">Date:</span> {formatDate(session.date)}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-gray-500" />
          <span>
            <span className="font-medium">Time:</span> {formatTime(session.time)}
            {session.duration && ` (${session.duration} min)`}
          </span>
        </div>

        {session.notes && (
          <div className="flex items-start gap-2">
            <MessageSquare size={16} className="text-gray-500 mt-0.5" />
            <div>
              <span className="font-medium">Notes:</span>
              <p className="text-gray-600 mt-1 text-xs bg-gray-50 p-2 rounded italic">
                "{session.notes}"
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Review Display */}
      {isCompleted && session.review && session.review.comment && (
        <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(star => (
                <Star
                  key={star}
                  size={14}
                  className={star <= session.review!.rating 
                    ? 'fill-yellow-400 text-yellow-400' 
                    : 'text-gray-300'
                  }
                />
              ))}
            </div>
            <span className="text-xs text-green-700 font-medium">Your Review</span>
          </div>
          <p className="text-xs text-green-800 italic">"{session.review.comment}"</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        {/* Tutor accept/reject pending sessions */}
        {isPending && userRole === 'tutor' && onAccept && onReject && (
          <>
            <button
              onClick={() => onAccept(session.id)}
              className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Check size={16} />
              Accept
            </button>
            <button
              onClick={() => onReject(session.id)}
              className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
            >
              <X size={16} />
              Reject
            </button>
          </>
        )}

        {/* Student waiting for approval */}
        {isPending && userRole === 'student' && (
          <div className="flex-1 text-center">
            <p className="text-xs text-yellow-600 font-medium">⏳ Waiting for tutor to accept</p>
          </div>
        )}

        {/* Rate completed sessions */}
        {isCompleted && onRate && !session.review && userRole === 'student' && (
          <button
            onClick={() => onRate(session.id)}
            className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Star size={16} />
            Rate & Review
          </button>
        )}

        {/* Chat and Video */}
        {isUpcoming && !canComplete() && (
          <>
            <button
              onClick={() => navigate(`/chat/${session.id}`)}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
            >
              <MessageCircle size={16} />
              Chat
            </button>
            <button
              onClick={() => navigate(`/video/${session.id}`)}
              className="flex-1 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Video size={16} />
              Video Call
            </button>
          </>
        )}

        {/* Complete button for sessions that can be completed */}
        {isUpcoming && canComplete() && onComplete && (
          <>
            <button
              onClick={() => navigate(`/chat/${session.id}`)}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
            >
              <MessageCircle size={16} />
              Chat
            </button>
            <button
              onClick={() => onComplete(session.id)}
              className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Check size={16} />
              Mark Complete
            </button>
          </>
        )}

        {/* Chat only for completed sessions */}
        {isCompleted && session.review && (
          <button
            onClick={() => navigate(`/chat/${session.id}`)}
            className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
          >
            <MessageCircle size={16} />
            View Chat
          </button>
        )}

        {isCancelled && (
          <div className="flex-1 text-center">
            <p className="text-xs text-red-500 font-medium">This session was cancelled</p>
          </div>
        )}

        {isRejected && (
          <div className="flex-1 text-center">
            <p className="text-xs text-red-500 font-medium">Tutor declined this request</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default SessionCard;
