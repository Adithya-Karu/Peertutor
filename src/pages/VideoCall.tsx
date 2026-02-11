import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Video } from 'lucide-react';
import { isLoggedIn, getUser } from '../utils/auth';
import { db } from '../config/firebase';
import { doc, getDoc } from 'firebase/firestore';

interface SessionInfo {
  sessionId: string;
  studentName: string;
  tutorName: string;
  subject: string;
  date: string;
  time: string;
}

function VideoCall() {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const currentUser = getUser();

  useEffect(() => {
    if (!isLoggedIn() || !currentUser) {
      navigate('/login');
      return;
    }

    if (!sessionId) {
      navigate('/my-sessions');
      return;
    }

    loadSessionInfo();
  }, [sessionId, navigate]);

  const loadSessionInfo = async () => {
    try {
      const sessionDoc = await getDoc(doc(db, 'sessions', sessionId!));
      
      if (sessionDoc.exists()) {
        const sessionData = sessionDoc.data();
        setSessionInfo({
          sessionId: sessionId!,
          studentName: sessionData.studentName,
          tutorName: sessionData.tutorName,
          subject: sessionData.subject,
          date: sessionData.date,
          time: sessionData.time
        });
      } else {
        alert('Session not found');
        navigate('/my-sessions');
      }
    } catch (err) {
      console.error('Error loading session info:', err);
      alert('Failed to load session');
      navigate('/my-sessions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Video className="animate-pulse mx-auto mb-4 text-blue-400" size={48} />
          <p className="text-white text-lg">Preparing video call...</p>
        </div>
      </div>
    );
  }

  // Generate unique room name using session ID
  const roomName = `PeerTutor-${sessionId}`;

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col">
      {/* Compact Header */}
      <div className="bg-gradient-to-r from-blue-900 to-purple-900 shadow-lg px-4 py-2.5 flex items-center gap-3 z-10">
        <button
          onClick={() => navigate('/my-sessions')}
          className="p-1.5 hover:bg-white/10 rounded-lg transition-all text-white flex items-center gap-2 font-medium"
        >
          <ArrowLeft size={20} />
          <span className="text-sm">Back</span>
        </button>
        {/* Session info display */}
        <div className="flex-1 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <Video size={18} className="text-blue-300" />
              {sessionInfo?.subject || 'Video Call'}
            </h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-300">
              {sessionInfo?.studentName} • {sessionInfo?.tutorName}
            </p>
            <p className="text-xs text-blue-300">
              {sessionInfo?.date} at {sessionInfo?.time}
            </p>
          </div>
        </div>
      </div>

      {/* Jitsi Meet Embed - Full Screen */}
      <div className="flex-1 relative">
        <iframe
          src={`https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false`}
          allow="camera; microphone; fullscreen; display-capture; autoplay"
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block'
          }}
          title="Video Call"
        />
      </div>
    </div>
  );
}

export default VideoCall;
