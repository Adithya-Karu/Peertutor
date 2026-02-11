import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Send, ArrowLeft, MessageCircle } from 'lucide-react';
import { isLoggedIn, getUser } from '../utils/auth';
import { db } from '../config/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, setDoc, getDoc } from 'firebase/firestore';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: any;
}

interface ChatInfo {
  sessionId: string;
  studentName: string;
  tutorName: string;
  subject: string;
}

function Chat() {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatInfo, setChatInfo] = useState<ChatInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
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

    loadChatInfo();
    setupMessageListener();
  }, [sessionId, navigate]);

  const loadChatInfo = async () => {
    try {
      // Get session details
      const sessionDoc = await getDoc(doc(db, 'sessions', sessionId!));
      
      if (sessionDoc.exists()) {
        const sessionData = sessionDoc.data();
        setChatInfo({
          sessionId: sessionId!,
          studentName: sessionData.studentName,
          tutorName: sessionData.tutorName,
          subject: sessionData.subject
        });
      }
    } catch (err) {
      console.error('Error loading chat info:', err);
    } finally {
      setLoading(false);
    }
  };

  const setupMessageListener = () => {
    if (!sessionId) return;

    const messagesRef = collection(db, 'chats', sessionId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot: any) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc: any) => {
        msgs.push({ id: doc.id, ...doc.data() } as Message);
      });
      setMessages(msgs);
    });

    return () => unsubscribe();
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !sessionId || !currentUser) return;

    try {
      // Ensure chat document exists
      const chatRef = doc(db, 'chats', sessionId);
      await setDoc(chatRef, {
        sessionId: sessionId,
        participants: [currentUser.id],
        lastMessage: newMessage.trim(),
        lastMessageTime: serverTimestamp()
      }, { merge: true });

      // Add message to subcollection
      const messagesRef = collection(db, 'chats', sessionId, 'messages');
      await addDoc(messagesRef, {
        senderId: currentUser.id,
        senderName: currentUser.name,
        text: newMessage.trim(),
        timestamp: serverTimestamp()
      });

      setNewMessage('');
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg px-4 py-3 flex items-center gap-3 z-10">
        <button
          onClick={() => navigate('/my-sessions')}
          className="p-1.5 hover:bg-white/10 rounded-lg transition-all text-white"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-white">
            {chatInfo?.subject || 'Chat'}
          </h1>
          <p className="text-sm text-blue-100">
            {currentUser?.userType === 'student' || currentUser?.userType === 'both'
              ? `${chatInfo?.tutorName || 'Tutor'}`
              : `${chatInfo?.studentName || 'Student'}`}
          </p>
        </div>
        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
          <MessageCircle className="text-white" size={20} />
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center mt-16">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="text-blue-600" size={36} />
            </div>
            <p className="text-gray-500 text-lg">No messages yet</p>
            <p className="text-gray-400 text-sm mt-1">Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.senderId === currentUser?.id;
            return (
              <div
                key={message.id}
                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} animate-fade-in`}
              >
                <div
                  className={`max-w-xs md:max-w-md px-4 py-3 rounded-2xl shadow-sm ${
                    isOwnMessage
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  {!isOwnMessage && (
                    <p className="text-xs font-semibold mb-1.5 text-blue-600">
                      {message.senderName}
                    </p>
                  )}
                  <p className="break-words leading-relaxed">{message.text}</p>
                  {message.timestamp && (
                    <p
                      className={`text-xs mt-1.5 ${
                        isOwnMessage ? 'text-blue-100' : 'text-gray-500'
                      }`}
                    >
                      {new Date(message.timestamp.toDate()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 px-4 py-4 shadow-lg">
        <form onSubmit={handleSendMessage} className="flex gap-3">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-full hover:from-blue-700 hover:to-purple-700 transition-all disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-md hover:shadow-lg"
          >
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default Chat;
